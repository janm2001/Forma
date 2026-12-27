import { type RaceTimes, raceTimesSchema } from "@forma/contracts";
import type { PrismaClient } from "../../../generated/prisma/client";

/** The race times from Settings. Without any, no run can be recognised as a race. */
export async function bestTimes(db: PrismaClient): Promise<RaceTimes> {
  const row = await db.trainingSettings.findUnique({ where: { id: 1 } });
  return raceTimesSchema.catch({}).parse(Object(row?.values).timesS);
}
