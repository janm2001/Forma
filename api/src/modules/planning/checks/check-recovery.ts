import type { PlanCheck } from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import { afterRace, beforeRace } from "../builder/plan-context";
import { beforeBlock, easyDaysAfter } from "../builder/schedule";
import type { ReviewedPlan } from "./reviewed-plan";
import { plural } from "./wording";

/** Too few easy days between two hard days. */
export function checkRecovery({ events, context }: ReviewedPlan): PlanCheck[] {
  const { decide, settings } = context;
  const checks: PlanCheck[] = [];
  for (const [i, next] of events.entries()) {
    const previous = events[i - 1];
    if (!previous) continue;
    const free = daysBetween(previous.localDate, next.localDate) - 1;
    const race = settings.races.find(({ localDate }) => localDate === next.localDate);
    const before = race ? beforeRace[race.priority] : next.kind === "block" ? beforeBlock : 0;
    const recovery = decide.recovery(previous.phase);
    const lastRace = settings.races.find(({ localDate }) => localDate === previous.localDate);
    const after = lastRace
      ? afterRace(lastRace, recovery, context)
      : easyDaysAfter(previous, recovery);
    if (free >= Math.max(before, after)) continue;
    checks.push({
      localDate: next.localDate,
      message:
        after > free
          ? `${plural(free, "easy day")} after ${previous.title} instead of ${after}.`
          : `${plural(free, "easy day")} before ${next.title} instead of ${before}.`,
    });
  }
  return checks;
}
