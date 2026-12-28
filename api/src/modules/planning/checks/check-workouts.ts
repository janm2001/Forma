import type { PlanCheck } from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import type { StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
import { peakDays } from "../builder/specific-work";
import { isRepeat, isReturning } from "../edits/notes";
import { readWorkout } from "../paces/paces";
import { demandOf } from "../workouts/demand";
import { mainSet } from "../workouts/vary";
import { trainingOf } from "./read-training";
import type { ReviewedPlan } from "./reviewed-plan";
import { shortDate } from "./wording";

/** Workouts that are in the plan more than once. */
export function checkRepeats({ days, context }: ReviewedPlan): PlanCheck[] {
  const checks: PlanCheck[] = [];
  const same = new Map<string, StoredDay[]>();
  for (const day of days) {
    if (isEasyDay(day.kind) || day.kind === "race" || day.kind === "tuneUp") continue;
    // A repeat of a missed workout is the first one. One that days off made shorter has its reason.
    if (isRepeat(day) || isReturning(day)) continue;
    const reps = mainSet(day.text, context.paces);
    if (reps) same.set(reps, [...(same.get(reps) ?? []), day]);
  }
  for (const repeated of same.values()) {
    const [first] = repeated;
    if (!first || repeated.length < 2) continue;
    const dates = repeated.map(({ localDate }) => shortDate.format(new Date(localDate)));
    const last = dates.pop();
    checks.push({
      message: `${first.title} is in the plan ${repeated.length === 2 ? "twice" : `${repeated.length} times`}, on ${dates.join(", ")} and ${last}.`,
    });
  }
  return checks;
}

/** The last race pace workout, or a race, has its place two weeks before the race. */
export function checkRacePace({ events, context }: ReviewedPlan): PlanCheck[] {
  const { goal } = context;
  const toGoal = ({ localDate }: { localDate: string }) => daysBetween(localDate, goal.localDate);
  const lastWork = events.some((day) => {
    const left = toGoal(day);
    if (day.kind === "race") return left > 6 && left < 18;
    return trainingOf(day, goal.race).includes("racePace") && left >= 10 && left <= 14;
  });
  return lastWork ? [] : [{ message: "There is no race pace workout 10–14 days before the race." }];
}

/** Later there is no time to recover from the biggest race pace workout. Earlier its effect is lost. */
export function checkPeak({ events, context }: ReviewedPlan): PlanCheck[] {
  const { goal, paces } = context;
  const sessions = events.flatMap((day) =>
    day.kind === "workout" && trainingOf(day, goal.race).includes("racePace")
      ? [{ day, demand: demandOf(readWorkout(day.text, paces)?.definition.steps ?? []) }]
      : [],
  );
  const most = Math.max(...sessions.map(({ demand }) => demand));
  const biggest = sessions.filter(({ demand }) => demand === most).at(-1)?.day;
  if (!biggest) return [];
  const left = daysBetween(biggest.localDate, goal.localDate);
  if (left >= 10 && left <= peakDays.most) return [];
  return [
    {
      localDate: biggest.localDate,
      message: `The biggest race pace workout is ${left} days before the race. 10–${peakDays.most} days before is better.`,
    },
  ];
}
