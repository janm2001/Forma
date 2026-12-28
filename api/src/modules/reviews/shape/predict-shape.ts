import {
  type ActivitySummary,
  type BlockShape,
  type PaceRace,
  type RaceTimes,
  raceDistanceM,
} from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import { raceAt } from "../../activities/races/races";
import { isComplete } from "../../activities/runs/summary";
import { median, tenKFromThreshold } from "../../planning/analysis/fitness";
import { currentPaces } from "../../planning/paces/paces";

const window = { raceDays: 56, workoutDays: 42 };
const leastWorkouts = { racePace: 2, threshold: 3 };
/** Shorter race pace sessions say little about the whole race. */
const leastRaceShare = 0.6;

/** The usual time for a race, from the times in Settings. */
export const usualTimeS = (race: PaceRace, timesS: RaceTimes) =>
  (currentPaces(timesS)[race] * raceDistanceM[race]) / 1000;

function racePaceTimeS(activity: ActivitySummary, race: PaceRace) {
  const work = activity.sets.find(({ main }) => main)?.work;
  // The pace of a treadmill is too uncertain, even when it was corrected.
  if (activity.intent !== race || activity.surface === "treadmill") return null;
  if (!work?.paceSPerKm || !work.distanceM || !isComplete(activity)) return null;
  if (work.distanceM < leastRaceShare * raceDistanceM[race]) return null;
  return (work.paceSPerKm * raceDistanceM[race]) / 1000;
}

/**
 * The time the training before a race points to. A race of the last eight weeks says most, then
 * race pace, then threshold. It never sees the race itself or anything after it.
 */
export function predictShape(
  runs: ActivitySummary[],
  timesS: RaceTimes,
  { race, raceOn }: { race: PaceRace; raceOn: string },
): BlockShape | null {
  const usualS = usualTimeS(race, timesS);
  const within = (days: number) =>
    runs.filter(({ localDate }) => {
      const before = daysBetween(localDate, raceOn);
      return before > 0 && before <= days;
    });
  const lastRace = within(window.raceDays)
    .flatMap(({ intent, distanceM, timerS, localDate, startedAt }) => {
      const raced = intent === "race" ? raceAt(distanceM) : null;
      return raced && timerS ? [{ raced, timerS, localDate, startedAt }] : [];
    })
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .at(-1);
  if (lastRace) {
    const { raced, timerS, localDate } = lastRace;
    return {
      timeS: Math.round((usualS * timerS) / usualTimeS(raced, timesS)),
      basis: { kind: "race", race: raced, localDate },
    };
  }
  const workouts = within(window.workoutDays);
  const racePace = workouts.flatMap((run) => racePaceTimeS(run, race) ?? []);
  if (racePace.length >= leastWorkouts.racePace)
    return {
      timeS: Math.round(median(racePace)),
      basis: { kind: "racePace", workouts: racePace.length },
    };
  const threshold = workouts.flatMap((run) => tenKFromThreshold(run) ?? []);
  if (threshold.length >= leastWorkouts.threshold)
    return {
      timeS: Math.round((usualS * median(threshold)) / usualTimeS("10k", timesS)),
      basis: { kind: "threshold", workouts: threshold.length },
    };
  return null;
}
