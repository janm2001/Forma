import { z } from "zod";
import { paceRaceSchema } from "./races";

export const intentSchema = z.enum([
  "threshold",
  "5k",
  "10k",
  "half",
  "marathon",
  "speed",
  "hills",
  "fartlek",
  "race",
  // Run with a slower group. Only the kilometres count.
  "group",
]);
export type Intent = z.infer<typeof intentSchema>;
export const surfaceSchema = z.enum(["road", "track", "trail", "treadmill"]);
export type Surface = z.infer<typeof surfaceSchema>;
/** How a workout or a race went, in the opinion of the athlete. */
export const ratingSchema = z.enum(["good", "okay", "bad"]);
export type Rating = z.infer<typeof ratingSchema>;
export const lapRoleSchema = z.enum(["warmup", "work", "recovery", "cooldown", "unknown"]);
export type LapRole = z.infer<typeof lapRoleSchema>;

const length = z.union([
  z.strictObject({ durationS: z.int().positive().max(86400) }),
  z.strictObject({ distanceM: z.int().positive().max(200000) }),
]);
export type Length = z.infer<typeof length>;
// One set repeats its parts. 6 × (2 min + 1 min) has two parts and a count of six.
export const workSetSchema = z.strictObject({
  count: z.int().positive().max(100),
  parts: z
    .array(z.strictObject({ work: length, recovery: length.nullable() }))
    .min(1)
    .max(40),
});
export type WorkSet = z.infer<typeof workSetSchema>;

const measurement = z.number().nullable();
const work = z.object({
  reps: z.int(),
  measuredReps: z.int(),
  timerS: measurement,
  distanceM: measurement,
  paceSPerKm: measurement,
  avgHrBpm: measurement,
});
export const activitySummarySchema = z.object({
  id: z.uuid(),
  revision: z.int().positive(),
  name: z.string(),
  startedAt: z.iso.datetime(),
  localDate: z.iso.date(),
  distanceM: measurement,
  timerS: measurement,
  avgHrBpm: measurement,
  intent: intentSchema.nullable(),
  surface: surfaceSchema.nullable(),
  rpe: z.int().nullable(),
  rating: ratingSchema.nullable(),
  notes: z.string().nullable(),
  summaryOnly: z.boolean(),
  // The watch only estimates a treadmill distance. This is what replaced the estimate.
  treadmill: z
    .object({
      source: z.enum(["note", "garmin"]),
      // The pace in the note can be for the whole run or for its reps.
      of: z.enum(["run", "reps"]),
      paceSPerKm: z.number(),
    })
    .nullable(),
  strides: z.int(),
  // Run with a slower group, by its pace or because the athlete said so. Only the kilometres count.
  leftOut: z.boolean(),
  variationKey: z.string().nullable(),
  sets: z.array(
    z.object({
      label: z.string(),
      repLengths: z.array(length),
      recovery: z.string().nullable(),
      main: z.boolean(),
      plannedReps: z.int(),
      completedReps: z.int(),
      work,
    }),
  ),
});
export type ActivitySummary = z.infer<typeof activitySummarySchema>;
export const variationSchema = z.object({
  key: z.string(),
  intent: intentSchema.nullable(),
  label: z.string(),
  // The different prescriptions in this group, newest first.
  workouts: z.array(z.string()),
  recovery: z.string().nullable(),
  completions: z.int(),
  partials: z.int(),
  lastDate: z.iso.date(),
  paceSPerKm: measurement,
  rpe: z.int().nullable(),
  surface: surfaceSchema.nullable(),
  lastNote: z.string().nullable(),
});
export type Variation = z.infer<typeof variationSchema>;
export const libraryRangeSchema = z.enum(["recent", "all"]);
export type LibraryRange = z.infer<typeof libraryRangeSchema>;
export const librarySchema = z.object({
  start: z.iso.date(),
  end: z.iso.date(),
  lastPullAt: z.iso.datetime().nullable(),
  // Every imported run, also the ones this answer leaves out.
  total: z.int(),
  // Workouts of the period. The ones without a type come from all imported runs.
  variations: z.array(variationSchema),
  activities: z.array(activitySummarySchema),
});
export type Library = z.infer<typeof librarySchema>;
export const runsQuerySchema = z.object({
  year: z.coerce.number().int().min(1990).max(2100).optional(),
  // The last run of the page before.
  after: z.uuid().optional(),
});
export type RunsQuery = z.infer<typeof runsQuerySchema>;
export const runsPageSchema = z.object({
  total: z.int(),
  years: z.array(z.int()),
  activities: z.array(activitySummarySchema),
  // Where the next page starts. Null on the last page.
  next: z.uuid().nullable(),
});
export type RunsPage = z.infer<typeof runsPageSchema>;
const raceRunSchema = z.object({
  activity: activitySummarySchema,
  // Null when the distance is not a usual one.
  race: paceRaceSchema.nullable(),
});
export type RaceRun = z.infer<typeof raceRunSchema>;
export const raceRunsSchema = z.object({
  races: z.array(raceRunSchema),
  // Close to a best time, but not marked as a race.
  possible: z.array(raceRunSchema),
});
export type RaceRuns = z.infer<typeof raceRunsSchema>;

// A segment covers one or more consecutive Garmin laps.
export const segmentSchema = z.object({
  kind: z.enum(["warmup", "work", "recovery", "cooldown", "stride", "lap"]),
  number: z.int().nullable(),
  distanceM: measurement,
  timerS: measurement,
  avgHrBpm: measurement,
});
export type Segment = z.infer<typeof segmentSchema>;
export const activityDetailSchema = z.object({
  activity: activitySummarySchema,
  segments: z.array(segmentSchema),
});
export type ActivityDetail = z.infer<typeof activityDetailSchema>;
export const activityEditSchema = z.strictObject({
  revision: z.int().positive(),
  name: z.string().trim().min(1).max(200),
  intent: intentSchema.nullable(),
  surface: surfaceSchema.nullable(),
  rpe: z.int().min(1).max(10).nullable(),
  rating: ratingSchema.nullable(),
  notes: z.string().trim().max(4000).nullable(),
});
export type ActivityEdit = z.infer<typeof activityEditSchema>;
/** Rating a run without opening it. */
export const ratingEditSchema = activityEditSchema.pick({ revision: true, rating: true });
export type RatingEdit = z.infer<typeof ratingEditSchema>;
export const ratingSavedSchema = z.object({ revision: z.int().positive() });
export const intentRequestSchema = z.strictObject({
  intent: intentSchema,
  activities: z
    .array(z.strictObject({ id: z.uuid(), revision: z.int().positive() }))
    .min(1)
    .max(200),
});
export type IntentRequest = z.infer<typeof intentRequestSchema>;

export const garminCheckSchema = z.object({ connected: z.literal(true) });
/**
 * The last 90 days, or a year. Older runs say little about training now, so they are only read for
 * a past block.
 */
export const importRangeSchema = z.enum(["recent", "year", "block"]);
export type ImportRange = z.infer<typeof importRangeSchema>;
export const importRequestSchema = z.union([
  z.strictObject({ range: importRangeSchema.exclude(["block"]) }),
  z.strictObject({ range: z.literal("block"), blockId: z.uuid() }),
]);
export type ImportRequest = z.infer<typeof importRequestSchema>;
/** A running import, or how the last one ended. */
export const importStatusSchema = z.object({
  state: z.enum(["idle", "listing", "saving", "waiting", "done", "stopped", "failed"]),
  range: importRangeSchema,
  // Runs in Garmin. Null while the list is still being read.
  total: z.int().nullable(),
  // Runs that were looked at so far.
  checked: z.int(),
  imported: z.int(),
  existing: z.int(),
  summaryOnly: z.int(),
  // The same file under another Garmin ID.
  duplicates: z.int(),
  races: z.int(),
  // Runs that got a note from Intervals.icu.
  notes: z.int(),
  failed: z.int(),
  // The first ones only.
  failures: z.array(z.object({ name: z.string(), localDate: z.string(), message: z.string() })),
  message: z.string().nullable(),
});
export type ImportStatus = z.infer<typeof importStatusSchema>;
export const isImporting = ({ state }: ImportStatus) =>
  state === "listing" || state === "saving" || state === "waiting";
