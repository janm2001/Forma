import {
  noCrossTraining,
  type PlanSettings,
  planSettingsSchema,
  type Settings,
  type SettingsEdit,
  type TrainingSettings,
  trainingSettingsSchema,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import type { Prisma, PrismaClient } from "../../generated/prisma/client";
import { Database } from "../database/database";
import { todayInZagreb } from "../intervals/calendar";
import { recentKm } from "./recent-km";

// The table holds one row, for the one athlete.
const id = 1;

/** What a plan and Settings have in common. */
export const fromPlan = ({
  currentWeekKm,
  highestWeekKm,
  crossTraining,
  timesS,
}: PlanSettings): TrainingSettings => ({ currentWeekKm, highestWeekKm, crossTraining, timesS });

/** Saves values and keeps everything else in the row, such as the last answer about fitness. */
export async function storeSettings(
  tx: Prisma.TransactionClient,
  values: TrainingSettings,
  change: Partial<TrainingSettings> = values,
) {
  const row = await tx.trainingSettings.findUnique({ where: { id } });
  await tx.trainingSettings.upsert({
    where: { id },
    create: { id, values },
    update: {
      values: { ...values, ...Object(row?.values), ...change },
      revision: { increment: 1 },
    },
  });
}
/** Saves new race times of a plan in Settings too. The weeks in Settings stay. */
export const keepTimes = (tx: Prisma.TransactionClient, plan: PlanSettings) =>
  storeSettings(tx, fromPlan(plan), { timesS: plan.timesS });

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
      const { fitnessAnsweredOn } = Object(row?.values);
      const { count } = revision
        ? await db.trainingSettings.updateMany({
            where: { id, revision },
            data: {
              values: { ...values, ...(fitnessAnsweredOn && { fitnessAnsweredOn }) },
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
