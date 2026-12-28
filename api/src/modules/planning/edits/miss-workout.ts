import type { DayResult, Missed, Principle } from "@forma/contracts";
import { offset, todayInZagreb } from "../../../common/dates";
import { isLost } from "../analysis/completed";
import { isSickOn } from "../analysis/sickness";
import { planContext, type StoredDay } from "../builder/plan-context";
import { pacesOf } from "../paces/paces";
import { limitWeeks } from "./limit-weeks";
import { freedNote, hasRepeat } from "./notes";
import { type EditablePlan, fixedDay, freeDay, type PlanEdit } from "./plan-edit";
import { isStep, repeatStep } from "./repeat-step";

/** Later it is too late to repeat a step. */
const askForDays = 14;

/** Repeats the steps of missed workouts, the oldest first. */
function repeatAll(
  { settings, days }: EditablePlan,
  missed: StoredDay[],
  principles: Principle[],
  from: string,
) {
  const context = planContext(settings, principles);
  return missed.reduce((next, day) => repeatStep(next, day, context, from), days);
}

/** Missed workouts that a later workout still builds on. */
export function findMissed(
  plan: EditablePlan,
  results: DayResult[],
  principles: Principle[],
  today: string,
  answeredOn = "",
): { missed: Missed; days: StoredDay[] } | null {
  const lost = new Set(results.filter(isLost).map(({ localDate }) => localDate));
  const open = plan.days.filter(
    (day) =>
      isStep(day) &&
      day.localDate < today &&
      day.localDate >= offset(today, -askForDays) &&
      day.localDate > answeredOn &&
      lost.has(day.localDate) &&
      !isSickOn(plan.settings, day.localDate) &&
      !hasRepeat(plan.days, day),
  );
  const workouts: Missed["workouts"] = [];
  let days = plan.days;
  for (const day of open) {
    const next = repeatAll({ ...plan, days }, [day], principles, today);
    const at = next.findIndex((item, i) => item !== days[i] && isStep(item));
    const [before, after] = [days[at], next[at]];
    if (!before || !after) continue;
    const { localDate, title } = day;
    workouts.push({
      localDate,
      title,
      back: { localDate: after.localDate, title: after.title, replaces: before.title },
    });
    days = next;
  }
  return workouts.length ? { missed: { workouts }, days } : null;
}

/** Repeats the step of one day. A day that is not over yet becomes free. */
export function missWorkout(
  plan: EditablePlan,
  localDate: string,
  principles: Principle[],
): PlanEdit {
  const today = todayInZagreb();
  const same = plan.days.filter((day) => day.localDate === localDate);
  const [day] = same;
  if (!day) throw fixedDay("This day is not in the plan.");
  if (day.kind === "race") throw fixedDay("Change the races of the plan to leave a race out.");
  if (localDate < offset(today, -askForDays)) throw fixedDay("This day is too long ago.");
  const isOpen = localDate >= today;
  const free = isOpen
    ? plan.days.flatMap((item) =>
        item.localDate !== localDate ? [item] : item === day ? [freeDay(item, freedNote)] : [],
      )
    : plan.days;
  const isDone = hasRepeat(plan.days, day);
  const next =
    isStep(day) && !isDone ? repeatAll({ ...plan, days: free }, [day], principles, today) : free;
  if (next === plan.days)
    throw fixedDay(
      isDone ? "The plan already repeats this workout." : "No later workout builds on this one.",
    );
  // A free day makes this week shorter, and the next ones build on it.
  const limited = isOpen
    ? limitWeeks(next, localDate, plan.settings, pacesOf(plan.settings))
    : next;
  return { days: limited, dates: [...new Set(plan.days.map((item) => item.localDate))] };
}
