import { daysBetween } from "../../../common/dates";
import type { Workout } from "../workouts/workout";
import { steady } from "../workouts/workout-parts";

/** A workout with its date, or a day that stays as it is. */
interface Dated {
  localDate: string;
  workout: Pick<Workout, "kind" | "text">;
}

const steadyRun = /\b1x(\d+)km\s*@\s*(\d+)%\s*(\w+)/i;
/** Past days have a fixed pace instead of a percentage. */
const longRep = /\b1x(\d+)km\s*@/i;
const demanding = { km: 17, percent: 93 };
/** What has to come before: two long steady runs, the last of them not too long ago. */
const buildUp = { runs: 2, km: 14, withinDays: 84, lastWithinDays: 28 };

/**
 * A long run close to race pace needs similar runs before it. Without them it becomes 16 km at 90%.
 * Runs before the plan are not known here, so a short plan stays careful.
 */
export function easeWithoutBuildUp<T extends Dated>(planned: T[], kept: Dated[]): T[] {
  const read = ({ kind, text }: Dated["workout"]) => {
    // The first part of a special block is no run of its own.
    const [, km, percent, pace] = kind === "block" ? [] : (steadyRun.exec(text) ?? []);
    return pace ? { km: Number(km), percent: Number(percent), pace } : null;
  };
  const runs = [...kept, ...planned].flatMap(({ localDate, workout: { kind, text } }) =>
    kind !== "block" && Number(longRep.exec(text)?.[1] ?? 0) >= buildUp.km ? [localDate] : [],
  );
  return planned.map((item) => {
    const { workout, localDate } = item;
    const run = read(workout);
    if (!run || run.km < demanding.km || run.percent < demanding.percent) return item;
    const ago = runs.map((date) => daysBetween(date, localDate)).filter((days) => days > 0);
    const before = ago.filter((days) => days <= buildUp.withinDays);
    if (before.length >= buildUp.runs && Math.min(...before) <= buildUp.lastWithinDays) return item;
    const { kind, text } = steady(16, `@90% ${run.pace}`);
    return { ...item, workout: { ...workout, kind, text } };
  });
}
