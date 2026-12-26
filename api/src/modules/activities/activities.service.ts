import type {
  ActivityDetail,
  ActivityEdit,
  IntentRequest,
  Library,
  LibraryRange,
} from "@forma/contracts";
import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Database } from "../database/database";
import { storageFailure } from "../database/failure";
import { todayInZagreb } from "../intervals/calendar";
import { offset } from "../intervals/overview";
import { include, segments, summarize, variations } from "./summary";

const stale = () =>
  new ConflictException({
    code: "staleActivity",
    message: "This run changed since you opened it. Reload it before saving.",
  });

@Injectable()
export class ActivitiesService {
  constructor(@Inject(Database) private readonly database: Database) {}

  private async run<T>(work: (db: NonNullable<Database["client"]>) => Promise<T>) {
    try {
      if (!this.database.client) throw storageFailure();
      return await work(this.database.client);
    } catch (error) {
      throw error instanceof HttpException ? error : storageFailure(error);
    }
  }
  private find(id: string) {
    return this.run(async (db) => {
      const row = await db.importedActivity.findUnique({ where: { id }, include });
      if (!row)
        throw new NotFoundException({
          code: "missingActivity",
          message: "This run was not found.",
        });
      return row;
    });
  }

  library(range: LibraryRange): Promise<Library> {
    return this.run(async (db) => {
      const end = todayInZagreb();
      const recent = offset(end, -89);
      const [rows, account] = await Promise.all([
        db.importedActivity.findMany({
          where: range === "recent" ? { localDate: { gte: new Date(recent) } } : {},
          orderBy: { startedAt: "desc" },
          include,
        }),
        db.garminAccount.findFirst({ orderBy: { lastSuccessfulPullAt: "desc" } }),
      ]);
      const activities = rows.map(summarize);
      return {
        start: range === "recent" ? recent : (activities.at(-1)?.localDate ?? recent),
        end,
        lastPullAt: account?.lastSuccessfulPullAt?.toISOString() ?? null,
        variations: variations(activities),
        activities,
      };
    });
  }

  async detail(id: string): Promise<ActivityDetail> {
    const row = await this.find(id);
    return { activity: summarize(row), segments: segments(row) };
  }

  async save(id: string, { revision, notes, ...edit }: ActivityEdit): Promise<ActivityDetail> {
    await this.find(id);
    const claimed = await this.run((db) =>
      db.importedActivity.updateMany({
        where: { id, revision },
        data: { ...edit, notes: notes || null, revision: { increment: 1 } },
      }),
    );
    if (!claimed.count) throw stale();
    return this.detail(id);
  }

  async setIntent({ intent, activities }: IntentRequest) {
    await this.run((db) =>
      db.$transaction(async (tx) => {
        for (const { id, revision } of activities) {
          const claimed = await tx.importedActivity.updateMany({
            where: { id, revision },
            data: { intent, revision: { increment: 1 } },
          });
          if (!claimed.count) throw stale();
        }
      }),
    );
    return { updated: activities.length };
  }
}
