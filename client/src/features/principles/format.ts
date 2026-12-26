import {
  type Phase,
  type PlanRace,
  type Principle,
  type PrincipleRule,
  type PrincipleSource,
  phaseSchema,
  type Training,
} from "@forma/contracts";

export const phases = phaseSchema.options;
export const phaseLabels: Record<Phase, string> = {
  general: "General",
  supportive: "Race supportive",
  specific: "Race specific",
};
export const raceLabels: Record<PlanRace, string> = {
  "1500m": "1500 m",
  "3k": "3K",
  "5k": "5K",
  "10k": "10K",
  half: "Half marathon",
  marathon: "Marathon",
};
export const sourceLabels: Record<PrincipleSource, string> = {
  own: "My approach",
  canova: "Renato Canova",
  davis: "John Davis",
  bakken: "Marius Bakken",
};
const trainingLabels: Record<Training, string> = {
  threshold: "Threshold",
  doubleThreshold: "Double threshold",
  hills: "Hills",
  speed: "Speed, faster than race pace",
  racePace: "Race pace",
  longFastRun: "Long fast run",
  longRun: "Easy long run",
  strides: "Strides",
};
/** Everything a principle can decide. Training types share one kind of rule. */
export type Subject = Training | Exclude<PrincipleRule["affects"], "training">;
export const subjectLabels: Record<Subject, string> = {
  ...trainingLabels,
  mileage: "Weekly mileage",
  easyDays: "Easy days between workouts",
  phaseWeeks: "Length of each phase",
  workouts: "Workouts to use",
};
export const subjectHints: Partial<Record<Subject, string>> = {
  mileage: "Percent of your highest weekly mileage, from the first to the last week of the phase.",
  easyDays: "The fewest easy days between two workouts.",
  phaseWeeks: "Weeks in each phase.",
  workouts: "One workout per line, like in Create workout. Example: 5x2km @10k pace 3min jog",
};

export function subjectOf(rule: PrincipleRule): Subject {
  return rule.affects === "training" ? rule.training : rule.affects;
}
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
      };
    case "easyDays":
    case "phaseWeeks":
      return { affects: subject, phases: all(() => null) };
    case "workouts":
      return { affects: subject, phases: all(() => "") };
    default:
      return { affects: "training", training: subject, phases: all(() => null) };
  }
}

export const state = ({ revision, active, rule }: Principle) =>
  active ? "On" : revision ? (rule ? "Draft" : "Note") : "";
export const list = new Intl.ListFormat("en-GB");
