import { type PaceRace, paceRaceSchema, type RaceTimes, raceDistanceM } from "@forma/contracts";

/** The usual race a distance belongs to. A watch measures a little too much more often than too little. */
export function raceAt(distanceM: number | null): PaceRace | null {
  if (!distanceM) return null;
  return (
    paceRaceSchema.options.find(
      (race) => distanceM >= raceDistanceM[race] * 0.985 && distanceM <= raceDistanceM[race] * 1.03,
    ) ?? null
  );
}

interface Run {
  sport: string;
  distanceM: number | null;
  timerS: number | null;
}
/** How much slower than the best time this run was, such as 0.05. Null when it can't be a race. */
export function behindBest({ sport, distanceM, timerS }: Run, bests: RaceTimes) {
  const race = raceAt(distanceM);
  const best = race && bests[race];
  // The distance on a treadmill is only an estimate.
  if (!best || !timerS || sport === "treadmill_running") return null;
  const behind = timerS / best - 1;
  // Much faster than the best time is a mistake of the watch.
  return behind < -0.1 ? null : behind;
}
/** Up to here a run counts as a race. */
export const surelyRace = 0.05;
/** Up to here the athlete is asked. */
export const maybeRace = 0.1;
