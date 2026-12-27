import type { PlanCheck } from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import type { StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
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
