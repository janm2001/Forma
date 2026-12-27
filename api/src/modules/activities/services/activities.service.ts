import {
  type ActivityDetail,
  type ActivityEdit,
  type IntentRequest,
  type Library,
  type LibraryRange,
  type PaceRace,
  paceRaceSchema,
  type RaceRun,
  type RaceRuns,
  type RatingEdit,
  type RunsPage,
  type RunsQuery,
  raceDistanceM,
  workSetSchema,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { z } from "zod";
import { offset, todayInZagreb } from "../../../common/dates";
import type { Prisma } from "../../../generated/prisma/client";
import { Database } from "../../database/database";
import { bestTimes } from "../races/best-times";
import { behindBest, maybeRace, raceAt } from "../races/races";
import { effortOf } from "../runs/effort";
import { include, mainOf, segments, summarize, variationOf, variations } from "../runs/summary";

const pageSize = 50;
/** Garmin gave no run in this account more than 5 without the athlete rating it. */
const garminMost = 5;
const newest = [
  { startedAt: "desc" },
  { id: "desc" },
] satisfies Prisma.ImportedActivityOrderByWithRelationInput[];
const withReps: Prisma.ImportedActivityWhereInput = { NOT: { sets: { equals: [] } } };

const stale = () =>
  new ConflictException({
    code: "staleActivity",
    message: "This run changed since you opened it. Reload it before saving.",
  });

@Injectable()
export class ActivitiesService {
  constructor(@Inject(Database) private readonly database: Database) {}

  private find(id: string) {
    return this.database.run(async (db) => {
      const row = await db.importedActivity.findUnique({ where: { id }, include });
      if (!row)
        throw new NotFoundException({
          code: "missingActivity",
          message: "This run was not found.",
        });
      return row;
    });
  }

  /** The workouts of a period. With a variation, only the laps of its own sessions are read. */
  library(range: LibraryRange, variation?: string): Promise<Library> {
    return this.database.run(async (db) => {
      const end = todayInZagreb();
      const recent = offset(end, -89);
      let where: Prisma.ImportedActivityWhereInput = {
        ...withReps,
        ...(range === "recent" && { localDate: { gte: new Date(recent) } }),
      };
      if (variation !== undefined) {
        const keys = await db.importedActivity.findMany({
          where,
          select: { id: true, sets: true, intent: true },
        });
        const ids = keys.filter((row) => variationOf(row) === variation).map(({ id }) => id);
        where = { id: { in: ids } };
      }
      const [rows, total, account] = await Promise.all([
        db.importedActivity.findMany({ where, orderBy: newest, include }),
        db.importedActivity.count(),
        db.garminAccount.findFirst({ orderBy: { lastSuccessfulPullAt: "desc" } }),
      ]);
      const activities = rows.map(summarize).filter(({ leftOut }) => !leftOut);
      return {
        start: range === "recent" ? recent : (activities.at(-1)?.localDate ?? recent),
        end,
        lastPullAt: account?.lastSuccessfulPullAt?.toISOString() ?? null,
        total,
        variations: variations(activities),
        activities,
      };
    });
  }

  /** All imported runs, one page at a time. */
  runs({ year, after }: RunsQuery): Promise<RunsPage> {
    return this.database.run(async (db) => {
      const where: Prisma.ImportedActivityWhereInput = year
        ? { localDate: { gte: new Date(`${year}-01-01`), lte: new Date(`${year}-12-31`) } }
        : {};
      const [rows, total, years] = await Promise.all([
        db.importedActivity.findMany({
          where,
          orderBy: newest,
          include,
          // One more tells whether there is another page.
          take: pageSize + 1,
          ...(after && { cursor: { id: after }, skip: 1 }),
        }),
        db.importedActivity.count({ where }),
        db.$queryRaw<{ year: number }[]>`
          SELECT DISTINCT date_part('year', "localDate")::int AS year
          FROM "ImportedActivity" ORDER BY year DESC`,
      ]);
      const page = rows.slice(0, pageSize);
      return {
        total,
        years: years.map((row) => row.year),
        activities: page.map(summarize),
        next: rows.length > pageSize ? (page.at(-1)?.id ?? null) : null,
      };
    });
  }

  /** Runs marked as a race, and runs without reps that were almost as fast as a best time. */
  races(): Promise<RaceRuns> {
    return this.database.run(async (db) => {
      const bests = await bestTimes(db);
      const near = paceRaceSchema.options.flatMap((race: PaceRace) => {
        const best = bests[race];
        return best
          ? [
              {
                distanceM: { gte: raceDistanceM[race] * 0.985, lte: raceDistanceM[race] * 1.03 },
                timerS: { lte: best * (1 + maybeRace) },
              },
            ]
          : [];
      });
      const [marked, others] = await Promise.all([
        db.importedActivity.findMany({ where: { intent: "race" }, orderBy: newest, include }),
        db.importedActivity.findMany({
          where: { intent: null, sets: { equals: [] }, OR: near },
          orderBy: newest,
          include,
        }),
      ]);
      const toRace = (activity: RaceRun["activity"]): RaceRun => ({
        activity,
        race: raceAt(activity.distanceM),
      });
      return {
        races: marked.map(summarize).map(toRace),
        possible: others
          .filter((row) => behindBest(row, bests) !== null)
          .map(summarize)
          .map(toRace),
      };
    });
  }

  async detail(id: string): Promise<ActivityDetail> {
    const row = await this.find(id);
    return { activity: summarize(row), segments: segments(row) };
  }

  async save(id: string, { revision, notes, ...edit }: ActivityEdit): Promise<ActivityDetail> {
    const before = await this.find(id);
    const claimed = await this.database.run((db) =>
      db.importedActivity.updateMany({
        where: { id, revision },
        data: {
          ...edit,
          // Empty means removed here, so an import doesn't bring the note back.
          notes: notes || (before.notes === null ? null : ""),
          revision: { increment: 1 },
        },
      }),
    );
    if (!claimed.count) throw stale();
    return this.detail(id);
  }

  /** Keeps everything else as it is, so a workout can be rated in a list. */
  rate(id: string, { revision, rating }: RatingEdit) {
    return this.database.run(async (db) => {
      const { count } = await db.importedActivity.updateMany({
        where: { id, revision },
        data: { rating, revision: { increment: 1 } },
      });
      if (!count) throw stale();
      return { revision: revision + 1 };
    });
  }

  async setIntent({ intent, activities }: IntentRequest) {
    await this.database.run((db) =>
      db.$transaction(async (tx) => {
        const rows = await tx.importedActivity.findMany({
          where: { id: { in: activities.map(({ id }) => id) } },
          select: { id: true, sets: true, rpe: true },
        });
        for (const { id, revision } of activities) {
          const row = rows.find((item) => item.id === id);
          const sets = z.array(workSetSchema).parse(row?.sets ?? []);
          // The type decides the effort, unless the athlete already gave a hard one.
          const rpe = (row?.rpe ?? 0) > garminMost ? null : effortOf(intent, mainOf(sets));
          const claimed = await tx.importedActivity.updateMany({
            where: { id, revision },
            data: { intent, ...(rpe && { rpe }), revision: { increment: 1 } },
          });
          if (!claimed.count) throw stale();
        }
      }),
    );
    return { updated: activities.length };
  }
}
