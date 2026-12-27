import type { PlanCheck, PlanSettings, Principle } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { checkEasyRuns } from "./check-easy-runs";
import { checkPrinciples } from "./check-principles";
import { checkRecovery } from "./check-recovery";
import { checkWeeks } from "./check-weeks";
import { checkPeak, checkRacePace, checkRepeats } from "./check-workouts";
import { reviewPlan } from "./reviewed-plan";

/** Lists where the plan misses a principle or a rule. Nothing here blocks the athlete. */
export function checkPlan(
  days: StoredDay[],
  settings: PlanSettings,
  principles: Principle[],
): PlanCheck[] {
  const plan = reviewPlan(days, settings, principles);
  return [
    checkRecovery,
    checkEasyRuns,
    checkWeeks,
    checkRepeats,
    checkRacePace,
    checkPeak,
    checkPrinciples,
  ].flatMap((check) => check(plan));
}
