import type { Settings } from "@forma/contracts";
import type { PrismaClient } from "../../generated/prisma/client";
import { include, summarize } from "../activities/summary";
import { offset } from "../intervals/overview";
import { monday } from "./weeks";

/** Kilometres a week from imported runs. Only whole weeks count. */
export async function recentKm(db: PrismaClient, today: string): Promise<Settings["recent"]> {
  const thisWeek = monday(today);
  const weeks = 12;
  const rows = await db.importedActivity.findMany({
    where: { localDate: { gte: new Date(offset(thisWeek, -7 * weeks)), lt: new Date(thisWeek) } },
    include,
  });
  if (!rows.length) return null;
  const totals = Array<number>(weeks).fill(0);
  // The summary has the real distance of treadmill runs.
  for (const { localDate, distanceM } of rows.map(summarize)) {
    const ago = Math.ceil((Date.parse(thisWeek) - Date.parse(localDate)) / 86400000 / 7);
    totals[ago - 1] = (totals[ago - 1] ?? 0) + (distanceM ?? 0) / 1000;
  }
  const lastFour = totals.slice(0, 4);
  return {
    averageWeekKm: Math.round(lastFour.reduce((sum, km) => sum + km, 0) / lastFour.length),
    highestWeekKm: Math.round(Math.max(...totals)),
  };
}
