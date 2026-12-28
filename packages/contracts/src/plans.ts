import { z } from "zod";
import { gapSchema } from "./gaps";
import { phaseSchema } from "./principles";
import { paceRaceSchema, plannedRaceSchema, raceDistanceM, raceTimesSchema } from "./races";
import {
  crossTrainingSchema,
  highestBelowNow,
  noCrossTraining,
  recentKmSchema,
  weeklyKmSchema,
} from "./settings";
import { stepsSchema } from "./workouts";

export const prioritySchema = z.enum(["A", "B", "C"]);
export type Priority = z.infer<typeof prioritySchema>;
const timeS = z.int().min(180).max(14400);
// Missing distances are calculated from the ones that are set. 800 m alone says too little.
const timesSchema = raceTimesSchema.refine(
  (times) => plannedRaceSchema.options.some((race) => times[race]),
  "Add at least one time you can run now, from 1500 m to the half marathon.",
);
// Some races have a distance, others a time, such as a one hour race.
const raceLengthSchema = z.union([
  z.strictObject({ distanceM: z.number().min(60).max(200000) }),
  z.strictObject({ durationS: z.int().min(60).max(86400) }),
]);
export type RaceLength = z.infer<typeof raceLengthSchema>;
const entry = { name: z.string().trim().min(1).max(60), localDate: z.iso.date() };
/** Older plans stored one of the planned races for B and C races too. */
function withLength(value: unknown) {
  if (typeof value !== "object" || value === null || !("race" in value)) return value;
  const { race, ...rest } = value;
  const known = plannedRaceSchema.safeParse(race);
  if (!known.success || !("priority" in rest) || rest.priority === "A") return value;
  return { ...rest, length: { distanceM: raceDistanceM[known.data] } };
}
// Only the A race needs workouts of its own. Every other race can have any length.
const plannedRaceEntrySchema = z.preprocess(
  withLength,
  z.discriminatedUnion("priority", [
    z.strictObject({ ...entry, race: plannedRaceSchema, priority: z.literal("A") }),
    z.strictObject({ ...entry, length: raceLengthSchema, priority: z.enum(["B", "C"]) }),
  ]),
);
export type PlannedRaceEntry = z.infer<typeof plannedRaceEntrySchema>;
export type GoalRace = Extract<PlannedRaceEntry, { priority: "A" }>;
export type OtherRace = Exclude<PlannedRaceEntry, GoalRace>;
export const lengthOf = (entry: PlannedRaceEntry): RaceLength =>
  entry.priority === "A" ? { distanceM: raceDistanceM[entry.race] } : entry.length;

const sickPeriodSchema = z.strictObject({
  from: z.iso.date(),
  to: z.iso.date(),
  // The goal time before a long illness changed it.
  goalBeforeS: timeS.optional(),
});
export type SickPeriod = z.infer<typeof sickPeriodSchema>;
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
export const planSettingsSchema = z
  // Older plans also stored workout days. They are ignored.
  .object({
    races: z.array(plannedRaceEntrySchema).min(1).max(12),
    goalTimeS: timeS,
    timesS: timesSchema,
    currentWeekKm: weeklyKmSchema,
    highestWeekKm: weeklyKmSchema,
    // Older plans have none.
    crossTraining: crossTrainingSchema.default(noCrossTraining),
    startsOn: z.iso.date(),
    // Older plans have none.
    sick: z.array(sickPeriodSchema).max(50).default([]),
  })
  .superRefine(({ races, startsOn, currentWeekKm, highestWeekKm }, context) => {
    const fail = (message: string) => context.addIssue({ code: "custom", message });
    const goals = races.filter(({ priority }) => priority === "A");
    const goal = goals[0];
    if (!goal || goals.length > 1) return fail("A plan needs exactly one A race.");
    if (new Set(races.map(({ localDate }) => localDate)).size < races.length)
      fail("Two races are on the same day.");
    if (races.some(({ localDate }) => localDate < startsOn || localDate > goal.localDate))
      fail("B and C races must be between the first day and the A race.");
    const length = days(startsOn, goal.localDate);
    if (length < 27) fail("A plan needs at least 4 weeks before the A race.");
    if (length > 364) fail("A plan can be at most a year long.");
    if (highestWeekKm < currentWeekKm) fail(highestBelowNow);
  });
export type PlanSettings = z.infer<typeof planSettingsSchema>;

export const dayKindSchema = z.enum([
  "easy",
  "rest",
  "cross",
  "threshold",
  "steady",
  "workout",
  "block",
  "tuneUp",
  "race",
]);
export type DayKind = z.infer<typeof dayKindSchema>;
// A day can have a second run. It is easy, except in a special block.
const part = z.union([z.literal(1), z.literal(2)]);
export const planDaySchema = z.object({
  localDate: z.iso.date(),
  part,
  phase: phaseSchema,
  kind: dayKindSchema,
  title: z.string(),
  // The text can point at a pace, such as @goal. The resolved text has the numbers.
  text: z.string(),
  resolvedText: z.string(),
  steps: stepsSchema,
  distanceM: z.int().nonnegative(),
  durationS: z.int().nonnegative(),
  why: z.string(),
  link: z.string().nullable(),
  principles: z.array(z.object({ key: z.string(), title: z.string() })),
  edited: z.boolean(),
});
export type PlanDay = z.infer<typeof planDaySchema>;

export const planCheckSchema = z.object({
  message: z.string(),
  localDate: z.iso.date().optional(),
  principle: z.object({ key: z.string(), title: z.string() }).optional(),
});
export type PlanCheck = z.infer<typeof planCheckSchema>;
export const planOptionSchema = z.object({
  group: z.string(),
  kind: dayKindSchema,
  title: z.string(),
  text: z.string(),
});
export type PlanOption = z.infer<typeof planOptionSchema>;
/** What a pace in this plan stands for. Hills and strides are run by feel and have no number. */
export const planPaceSchema = z.object({
  name: z.string(),
  paceSPerKm: z.number().nullable(),
  percentOf10k: z.number().nullable(),
  meaning: z.string(),
});
export type PlanPace = z.infer<typeof planPaceSchema>;
const seconds = z.int().nonnegative();
/** Running time by effort. Cross-training is left out. */
export const intensitySchema = z.object({
  easy: seconds,
  threshold: seconds,
  racePace: seconds,
  faster: seconds,
});
export type Intensity = z.infer<typeof intensitySchema>;
const planWeekSchema = z.object({
  startsOn: z.iso.date(),
  distanceM: z.int().nonnegative(),
  planned: intensitySchema,
  // Null until the week has a run or a day that is over.
  done: z.object({ distanceM: z.int().nonnegative(), ...intensitySchema.shape }).nullable(),
});
export type PlanWeek = z.infer<typeof planWeekSchema>;
/** What became of a planned day. Rest and cross-training have none. */
export const dayResultSchema = z.object({
  localDate: z.iso.date(),
  status: z.enum(["done", "short", "changed", "missed", "sick"]),
  // The run behind it.
  activityId: z.uuid().nullable(),
  // Set when the workout was done on another day of the week.
  doneOn: z.iso.date().nullable(),
  // All running that day.
  distanceM: z.int().nonnegative(),
  // What was run instead of the planned reps.
  label: z.string().nullable(),
  reps: z.object({ planned: z.int(), completed: z.int() }).nullable(),
  paceSPerKm: z.number().nullable(),
  plannedPaceSPerKm: z.number().nullable(),
  timerS: z.number().nullable(),
});
export type DayResult = z.infer<typeof dayResultSchema>;
/** Why the coming week could be easier. */
const easierWeekSchema = z.object({ startsOn: z.iso.date(), reasons: z.array(z.string()).min(1) });
export type EasierWeek = z.infer<typeof easierWeekSchema>;
/** Missed workouts, each with the day that would repeat it. */
const missedSchema = z.object({
  workouts: z
    .array(
      z.object({
        localDate: z.iso.date(),
        title: z.string(),
        back: z.object({ localDate: z.iso.date(), title: z.string(), replaces: z.string() }),
      }),
    )
    .min(1),
});
export type Missed = z.infer<typeof missedSchema>;
/** What recent races and threshold workouts say about the times you can run now. */
export const fitnessCheckSchema = z.object({
  evidence: z.array(
    z.object({
      activityId: z.uuid(),
      localDate: z.iso.date(),
      kind: z.enum(["race", "threshold"]),
      label: z.string(),
      // The 10K time this run points to.
      tenKS: z.number(),
    }),
  ),
  // The 10K time from the saved times.
  tenKS: z.number(),
  suggestion: z
    .object({ timesS: raceTimesSchema, percent: z.number(), basis: z.enum(["race", "threshold"]) })
    .nullable(),
});
export type FitnessCheck = z.infer<typeof fitnessCheckSchema>;
/** What a changed principle does to a new draft of the current plan. */
export const principleEffectSchema = z.object({
  // The A race of that plan.
  race: plannedRaceSchema,
  changes: z.array(
    z.object({
      localDate: z.iso.date(),
      // False when only easy running changes.
      isWorkout: z.boolean(),
      // The athlete changed this day, so a new draft keeps it.
      isEdited: z.boolean(),
      before: z.string(),
      after: z.string(),
    }),
  ),
});
export type PrincipleEffect = z.infer<typeof principleEffectSchema>;
/** Null without a plan. */
export const principleEffectAnswerSchema = z.object({ effect: principleEffectSchema.nullable() });
export type PrincipleEffectAnswer = z.infer<typeof principleEffectAnswerSchema>;
export const planSchema = z.object({
  id: z.uuid(),
  state: z.enum(["DRAFT", "APPROVED"]),
  revision: z.int().positive(),
  settings: planSettingsSchema,
  // Seconds per kilometre that you can hold now, and in the A race.
  pacesSPerKm: z.record(paceRaceSchema, z.number()),
  goalPaceSPerKm: z.number(),
  // Every pace the workouts use, from the slowest to the fastest.
  legend: z.array(planPaceSchema),
  // The most kilometres of one easy run in each phase.
  longestEasyKm: z.record(phaseSchema, z.int().positive()),
  days: z.array(planDaySchema),
  weeks: z.array(planWeekSchema),
  results: z.array(dayResultSchema),
  checks: z.array(planCheckSchema),
  options: z.array(planOptionSchema),
});
export type Plan = z.infer<typeof planSchema>;
export const plansSchema = z.object({
  localDate: z.iso.date(),
  draft: planSchema.nullable(),
  approved: planSchema.nullable(),
  // Weekly distance from imported runs, to fill in the form.
  recent: recentKmSchema.nullable(),
  easierWeek: easierWeekSchema.nullable(),
  // Null while a draft is open.
  missed: missedSchema.nullable(),
  // The most important one.
  gap: gapSchema.nullable(),
  // Null without saved race times.
  fitness: fitnessCheckSchema.nullable(),
});
export type Plans = z.infer<typeof plansSchema>;

const revision = z.int().positive();
export const editDaySchema = z.strictObject({
  revision,
  localDate: z.iso.date(),
  part,
  kind: dayKindSchema.exclude(["race"]),
  text: z.string().trim().max(1500),
  // Removes the evening run, so this is the only run of the day.
  onlyRun: z.boolean().optional(),
});
export type EditDay = z.infer<typeof editDaySchema>;
export const swapDaysSchema = z.strictObject({
  revision,
  from: z.iso.date(),
  to: z.iso.date(),
});
export type SwapDays = z.infer<typeof swapDaysSchema>;
export const editTimesSchema = z.strictObject({ revision, timesS: timesSchema, goalTimeS: timeS });
export type EditTimes = z.infer<typeof editTimesSchema>;
/** The suggested times, corrected by the athlete, or null for “Not now”. */
export const answerFitnessSchema = z.strictObject({ timesS: timesSchema.nullable() });
export type AnswerFitness = z.infer<typeof answerFitnessSchema>;
/** Approving and adjusting only need the plan as the athlete saw it. */
export const approvePlanSchema = z.strictObject({ revision });
export type ApprovePlan = z.infer<typeof approvePlanSchema>;
export const missDaySchema = z.strictObject({ revision, localDate: z.iso.date() });
export type MissDay = z.infer<typeof missDaySchema>;
/** The first and the last day without running. */
export const markSickSchema = z
  .strictObject({ revision, from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => from <= to, { error: "The last sick day can’t be before the first." });
export type MarkSick = z.infer<typeof markSickSchema>;
