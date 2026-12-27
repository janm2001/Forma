import type { PrincipleRule } from "@forma/contracts";
import type { Subject } from "./labels";

/** What a rule decides. */
export function subjectOf(rule: PrincipleRule): Subject {
  return rule.affects === "training" ? rule.training : rule.affects;
}
/** A rule that decides nothing yet. */
export function blankRule(subject: Subject): PrincipleRule {
  const all = <T>(value: () => T) => ({
    general: value(),
    supportive: value(),
    specific: value(),
  });
  switch (subject) {
    case "mileage":
      return {
        affects: subject,
        phases: all(() => ({ startPercent: null, endPercent: null })),
        raceWeekPercent: null,
      };
    case "workoutsPerWeek":
      return { affects: subject, phases: all(() => ({ least: null, most: null })) };
    case "recovery":
      return {
        affects: subject,
        easyDays: { threshold: null, steady: null, workout: null, block: null, race: null },
      };
    case "easyDays":
    case "easyRun":
    case "phaseWeeks":
      return { affects: subject, phases: all(() => null) };
    case "workouts":
      return { affects: subject, training: "racePace", phases: all(() => "") };
    default:
      return { affects: "training", training: subject, phases: all(() => null) };
  }
}
