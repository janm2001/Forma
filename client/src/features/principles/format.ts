import {
  type Phase,
  type PlanRace,
  type Principle,
  type PrincipleRule,
  type PrincipleSource,
  type RecoveryDays,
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
  specialBlock: "Special block",
  strides: "Strides",
};
/** Everything a principle can decide. Training types share one kind of rule. */
export type Subject = Training | Exclude<PrincipleRule["affects"], "training">;
export const subjectLabels: Record<Subject, string> = {
  ...trainingLabels,
  mileage: "Weekly mileage",
  workoutsPerWeek: "Workouts a week",
  recovery: "Easy days after each workout",
  easyDays: "Easy days between all workouts",
  easyRun: "Longest easy run",
  phaseWeeks: "Length of each phase",
  workouts: "Workouts to use",
};
/** Kinds of training that can have their own list of workouts. */
export const listLabels = {
  racePace: trainingLabels.racePace,
  threshold: trainingLabels.threshold,
  longFastRun: trainingLabels.longFastRun,
  hills: trainingLabels.hills,
  speed: trainingLabels.speed,
} satisfies Partial<Record<Training, string>>;
export const recoveryLabels: Record<keyof RecoveryDays, string> = {
  threshold: "After threshold",
  steady: "After a steady run",
  workout: "After other workouts",
  block: "After a special block",
  race: "After a race",
};
export const subjectHints: Partial<Record<Subject, string>> = {
  specialBlock: "A plan has at most one. “Include” chooses the phase for it.",
  workoutsPerWeek: "The fewest and the most in a normal week. A race counts as one.",
  recovery: "The fewest easy days after each one, in every phase.",
  mileage:
    "Percent of your highest weekly mileage, from the first to the last week of the phase. Race week is the week of your A race. Without a number it has 65%.",
  easyDays: "The fewest easy days between two workouts.",
  easyRun: "Minutes for one easy run. A long run can be longer. Other kilometres become a second run.",
  phaseWeeks: "Weeks in each phase.",
  workouts:
    "One workout per line, from the first to the last. Examples: 5x2km @10k pace 3min jog, 7x1km @95% 10k pace 1km float @80% 10k pace",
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

export const state = ({ revision, active, rule }: Principle) =>
  active ? "On" : revision ? (rule ? "Draft" : "Note") : "";
export const list = new Intl.ListFormat("en-GB");
