import type { WorkoutStep } from "@forma/contracts";
import { monday } from "../../../common/dates";
import { mainWork } from "../analysis/completed";
import type { PlanContext, StoredDay } from "../builder/plan-context";
import { counts } from "../builder/schedule";
import { strandOf } from "../builder/specific-work";
import { readWorkout } from "../paces/paces";
import { demandOf } from "../workouts/demand";
import { laterWhy, missedWhy } from "./notes";
import { withKm } from "./plan-edit";

/** A workout with a place in a progression. */
export const isStep = ({ kind, part }: StoredDay) =>
  part === 1 && counts(kind) && !["race", "block", "tuneUp"].includes(kind);

const stepsOf = ({ text }: StoredDay, { paces }: PlanContext) =>
  readWorkout(text, paces)?.definition.steps ?? [];
/** Five metres stand for a second, so timed reps can be compared too. */
const inMetres = (steps: WorkoutStep[]): WorkoutStep[] =>
  steps.map((step) =>
    step.role === "repeat" && "durationS" in step.work.duration
      ? {
          ...step,
          work: { ...step.work, duration: { distanceM: step.work.duration.durationS * 5 } },
        }
      : step,
  );
const demandOn = (day: StoredDay, context: PlanContext) =>
  demandOf(inMetres(stepsOf(day, context)));

/** Workouts of one progression, such as race pace or threshold with 1 km reps. */
function seriesOf(day: StoredDay, context: PlanContext) {
  const strand = strandOf(day, context);
  if (strand) return strand;
  const main = mainWork(stepsOf(day, context));
  if (!main) return null;
  const isHill = /hill/i.test(day.title);
  return JSON.stringify([day.kind, isHill, main.length, isHill ? null : main.paceSPerKm]);
}

/** A step can be a little longer than the one it replaces. The easy running of that week pays. */
function payWithEasy(days: StoredDay[], date: string, overM: number, context: PlanContext) {
  if (overM <= 0) return days;
  const [easy] = days
    .filter(
      (day) =>
        monday(day.localDate) === monday(date) && day.localDate !== date && day.kind === "easy",
    )
    .sort((a, b) => b.distanceM - a.distanceM);
  if (!easy) return days;
  const km = Math.round(easy.distanceM / 1000) - Math.ceil(overM / 1000);
  return days.map((day) => (day === easy ? withKm(day, km, context.paces) : day));
}

/**
 * The next workout of the same progression repeats the missed step, and every later one follows a
 * step later. The biggest step drops out. A workout that is not harder than the step before it
 * stays, so nothing in the plan gets harder.
 */
export function repeatStep(
  days: StoredDay[],
  missed: StoredDay,
  context: PlanContext,
  from: string,
): StoredDay[] {
  const series = seriesOf(missed, context);
  if (!series) return days;
  let next = days;
  let carry = missed;
  const later = days.filter(
    (day) =>
      day.localDate >= from &&
      day.localDate > missed.localDate &&
      isStep(day) &&
      seriesOf(day, context) === series,
  );
  for (const day of later) {
    if (demandOn(day, context) <= demandOn(carry, context)) continue;
    const { kind, title, text, distanceM, link, principleKeys } = carry;
    const why = carry === missed ? missedWhy(missed) : laterWhy(missed);
    const step = { ...day, kind, title, text, distanceM, link, principleKeys, why, edited: true };
    next = payWithEasy(
      next.map((item) => (item === day ? step : item)),
      day.localDate,
      distanceM - day.distanceM,
      context,
    );
    carry = day;
  }
  return next;
}
