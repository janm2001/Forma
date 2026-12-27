import type { PlanSettings, TrainingSettings } from "@forma/contracts";
import type { Prisma } from "../../../generated/prisma/client";

// The table holds one row, for the one athlete.
export const settingsId = 1;
const where = { id: settingsId };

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
  const row = await tx.trainingSettings.findUnique({ where });
  await tx.trainingSettings.upsert({
    where,
    create: { id: settingsId, values },
    update: {
      values: { ...values, ...Object(row?.values), ...change },
      revision: { increment: 1 },
    },
  });
}
/** Saves new race times of a plan in Settings too. The weeks in Settings stay. */
export const keepTimes = (tx: Prisma.TransactionClient, plan: PlanSettings) =>
  storeSettings(tx, fromPlan(plan), { timesS: plan.timesS });
