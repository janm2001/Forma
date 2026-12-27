import { z } from "zod";
import { phaseSchema, planRaceSchema } from "./principles";
import { stepsSchema } from "./workouts";

// There is no marathon planner yet.
export const plannedRaceSchema = planRaceSchema.exclude(["marathon"]);
export type PlannedRace = z.infer<typeof plannedRaceSchema>;
export const prioritySchema = z.enum(["A", "B", "C"]);
export type Priority = z.infer<typeof prioritySchema>;
const timeS = z.int().min(180).max(14400);
// Missing distances are calculated from the ones that are set.
const timesSchema = z
  .partialRecord(plannedRaceSchema, timeS)
  .refine((times) => Object.values(times).some(Boolean), "Add at least one time you can run now.");
export const plannedRaceEntrySchema = z.strictObject({
  name: z.string().trim().min(1).max(60),
  race: plannedRaceSchema,
  localDate: z.iso.date(),
  priority: prioritySchema,
});
export type PlannedRaceEntry = z.infer<typeof plannedRaceEntrySchema>;

const weeklyKm = z.int().min(20).max(250);
const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
export const planSettingsSchema = z
  // Older plans also stored workout days. They are ignored.
  .object({
    races: z.array(plannedRaceEntrySchema).min(1).max(12),
    goalTimeS: timeS,
    timesS: timesSchema,
    currentWeekKm: weeklyKm,
    highestWeekKm: weeklyKm,
    startsOn: z.iso.date(),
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
    if (highestWeekKm < currentWeekKm) fail("The highest week can’t be below your km a week now.");
  });
export type PlanSettings = z.infer<typeof planSettingsSchema>;

export const dayKindSchema = z.enum([
  "easy",
  "rest",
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
export const planSchema = z.object({
  id: z.uuid(),
  state: z.enum(["DRAFT", "APPROVED"]),
  revision: z.int().positive(),
  settings: planSettingsSchema,
  // Seconds per kilometre that you can hold now, and in the A race.
  pacesSPerKm: z.record(plannedRaceSchema, z.number()),
  goalPaceSPerKm: z.number(),
  days: z.array(planDaySchema),
  checks: z.array(planCheckSchema),
  options: z.array(planOptionSchema),
});
export type Plan = z.infer<typeof planSchema>;
export const plansSchema = z.object({
  localDate: z.iso.date(),
  draft: planSchema.nullable(),
  approved: planSchema.nullable(),
  // Weekly distance from imported runs, to fill in the form.
  recent: z.object({ averageWeekKm: z.int(), highestWeekKm: z.int() }).nullable(),
});
export type Plans = z.infer<typeof plansSchema>;

const revision = z.int().positive();
export const editDaySchema = z.strictObject({
  revision,
  localDate: z.iso.date(),
  part,
  kind: dayKindSchema.exclude(["race"]),
  text: z.string().trim().max(1500),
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
export const approvePlanSchema = z.strictObject({ revision });
