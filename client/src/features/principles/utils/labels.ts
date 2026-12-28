import type {
  Phase,
  PlanRace,
  Principle,
  PrincipleRule,
  PrincipleSource,
  RecoveryDays,
  Training,
} from "@forma/contracts";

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
/** What the numbers of a rule count, when the field doesn't say it. */
export const subjectUnits: Partial<Record<Subject, string>> = {
  mileage: "% of your highest week",
  easyRun: "Minutes",
  phaseWeeks: "Weeks",
};

/** Whether plans follow a principle. Empty before the first save. */
export const state = ({ revision, active, rule }: Principle) =>
  active ? "On" : revision ? (rule ? "Draft" : "Note") : "";
export const list = new Intl.ListFormat("en-GB");
