import type { BlockNumbers } from "@forma/contracts";

/** Smaller differences are normal from block to block. */
const clearShare = 0.15;

const isClear = (now: number, before: number, least: number) =>
  Math.abs(now - before) >= least &&
  Math.abs(now - before) >= clearShare * Math.max(now, before, 1);
const moreOrLess = (now: number, before: number) => (now > before ? "more" : "less");
const repLength = (metres: number) =>
  metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 50) * 50} m`;
const times = (count: number, one: string) => `${count} ${one}${count === 1 ? "" : "s"}`;

/** What clearly differs between two blocks. It never says what caused a result. */
export function blockDifferences(
  now: BlockNumbers,
  before: BlockNumbers,
  isSameRace: boolean,
): string[] {
  const differences: string[] = [];
  const [km, kmBefore] = [Math.round(now.averageWeekKm), Math.round(before.averageWeekKm)];
  if (isClear(km, kmBefore, 5))
    differences.push(
      `${Math.abs(km - kmBefore)} km a week ${moreOrLess(km, kmBefore)}: ${km} instead of ${kmBefore}.`,
    );
  const [most, mostBefore] = [Math.round(now.highestWeekKm), Math.round(before.highestWeekKm)];
  if (isClear(most, mostBefore, 8))
    differences.push(`Your highest week had ${most} km instead of ${mostBefore}.`);
  if (Math.abs(now.lightWeeks - before.lightWeeks) >= 2)
    differences.push(
      `${times(now.lightWeeks, "week")} far below your average instead of ${before.lightWeeks}.`,
    );
  const kinds = [
    ["threshold", "Threshold"],
    ["racePace", "Race pace"],
    ["faster", "Faster than race pace"],
  ] as const;
  for (const [key, name] of kinds) {
    // Faster than half marathon pace can still be slower than 10K pace.
    if (key === "faster" && !isSameRace) continue;
    const [work, workBefore] = [now[key], before[key]];
    const parts = [
      isClear(work.sessions, workBefore.sessions, 2) &&
        `${times(work.sessions, "workout")} instead of ${workBefore.sessions}`,
      work.minutesPerWeek !== null &&
        workBefore.minutesPerWeek !== null &&
        isClear(work.minutesPerWeek, workBefore.minutesPerWeek, 4) &&
        `${work.minutesPerWeek} minutes a week instead of ${workBefore.minutesPerWeek}`,
    ].filter((part) => part !== false);
    if (parts.length) differences.push(`${name}: ${parts.join(", and ")}.`);
  }
  const [rep, repBefore] = [now.thresholdRepM, before.thresholdRepM];
  if (rep && repBefore && isClear(rep, repBefore, 200))
    differences.push(
      `${rep > repBefore ? "Longer" : "Shorter"} threshold reps: usually ${repLength(rep)} instead of ${repLength(repBefore)}.`,
    );
  return differences;
}
