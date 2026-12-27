import type { ActivitySummary, BlockWeek, BlockWorkout } from "@forma/contracts";
import { daysBetween, monday, offset } from "../../../common/dates";

export interface BlockDates {
  startsOn: string;
  raceOn: string;
}

function toWorkout(activity: ActivitySummary): BlockWorkout {
  const { id, revision, localDate, name, intent, rating, notes, sets } = activity;
  const main = sets.find((set) => set.main);
  const { distanceM, timerS } = activity;
  const wholePace = distanceM && timerS ? (timerS * 1000) / distanceM : null;
  return {
    id,
    revision,
    localDate,
    label: intent === "race" ? name : (main?.label ?? name),
    intent,
    paceSPerKm: main && intent !== "race" ? main.work.paceSPerKm : wholePace,
    rating,
    notes,
  };
}
/** A run with a type or with reps, but not with a slower group. */
export const isWorkout = ({ intent, sets, leftOut }: ActivitySummary) =>
  !leftOut && (intent !== null || sets.length > 0);

/** The weeks of a block with their kilometres and workouts, from Monday to Sunday. */
export function blockWeeks({ startsOn, raceOn }: BlockDates, runs: ActivitySummary[]): BlockWeek[] {
  const first = monday(startsOn);
  const last = daysBetween(first, monday(raceOn)) / 7;
  return Array.from({ length: last + 1 }, (_, i) => {
    const start = offset(first, 7 * i);
    const inWeek = runs.filter(({ localDate }) => monday(localDate) === start);
    return {
      startsOn: start,
      toRace: last - i,
      distanceM: Math.round(inWeek.reduce((sum, { distanceM }) => sum + (distanceM ?? 0), 0)),
      workouts: inWeek.filter(isWorkout).map(toWorkout),
    };
  });
}
