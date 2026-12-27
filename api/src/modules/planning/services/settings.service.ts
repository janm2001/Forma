import {
  noCrossTraining,
  planSettingsSchema,
  type Settings,
  type SettingsEdit,
  type TrainingSettings,
  trainingSettingsSchema,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { todayInZagreb } from "../../../common/dates";
import type { PrismaClient } from "../../../generated/prisma/client";
import { Database } from "../../database/database";
import { recentKm } from "../analysis/recent-km";
import { fromPlan, settingsId as id } from "../storage/settings-row";

/** Values to start from before the first save: the current plan, or else the imported runs. */
async function suggested(
  db: PrismaClient,
  recent: Settings["recent"],
): Promise<TrainingSettings | null> {
  const plan = await db.trainingPlan.findFirst({
    where: { state: { not: "ARCHIVED" } },
    orderBy: { createdAt: "desc" },
    select: { settings: true },
  });
  if (plan) {
    return fromPlan(planSettingsSchema.parse(plan.settings));
  }
  const values = trainingSettingsSchema.safeParse({
    currentWeekKm: recent?.averageWeekKm,
    highestWeekKm: recent?.highestWeekKm,
    crossTraining: noCrossTraining,
    timesS: {},
  });
  return values.data ?? null;
}

@Injectable()
export class SettingsService {
  constructor(@Inject(Database) private readonly database: Database) {}

  read(): Promise<Settings> {
    return this.database.run(async (db) => {
      const [row, recent] = await Promise.all([
        db.trainingSettings.findUnique({ where: { id } }),
        recentKm(db, todayInZagreb()),
      ]);
      return {
        revision: row?.revision ?? 0,
        // The first settings were saved without race times.
        values: row
          ? trainingSettingsSchema.parse({
              timesS: (await suggested(db, recent))?.timesS ?? {},
              ...Object(row.values),
            })
          : await suggested(db, recent),
        recent,
      };
    });
  }

  async save({ revision, values }: SettingsEdit): Promise<Settings> {
    await this.database.run(async (db) => {
      const row = await db.trainingSettings.findUnique({ where: { id } });
      // The form doesn't know these, so they stay.
      const { fitnessAnsweredOn, gapsAnsweredOn } = Object(row?.values);
      const { count } = revision
        ? await db.trainingSettings.updateMany({
            where: { id, revision },
            data: {
              values: {
                ...values,
                ...(fitnessAnsweredOn && { fitnessAnsweredOn }),
                ...(gapsAnsweredOn && { gapsAnsweredOn }),
              },
              revision: { increment: 1 },
            },
          })
        : await db.trainingSettings.createMany({ data: { id, values }, skipDuplicates: true });
      if (!count)
        throw new ConflictException({
          code: "staleSettings",
          message: "Your settings changed since you opened this page. Reload it before saving.",
        });
    });
    return this.read();
  }
}
