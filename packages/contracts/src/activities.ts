import { z } from "zod";

export const intentSchema = z.enum([
  "threshold",
  "5k",
  "10k",
  "half",
  "marathon",
  "speed",
  "hills",
  "fartlek",
]);
export type Intent = z.infer<typeof intentSchema>;
export const surfaceSchema = z.enum(["road", "track", "trail", "treadmill"]);
export type Surface = z.infer<typeof surfaceSchema>;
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
  variations: z.array(variationSchema),
  activities: z.array(activitySummarySchema),
});
export type Library = z.infer<typeof librarySchema>;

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
  notes: z.string().trim().max(4000).nullable(),
});
export type ActivityEdit = z.infer<typeof activityEditSchema>;
export const intentRequestSchema = z.strictObject({
  intent: intentSchema,
  activities: z
    .array(z.strictObject({ id: z.uuid(), revision: z.int().positive() }))
    .min(1)
    .max(200),
});
export type IntentRequest = z.infer<typeof intentRequestSchema>;

export const garminCheckSchema = z.object({ connected: z.literal(true) });
export const importResultSchema = z.object({
  start: z.iso.date(),
  end: z.iso.date(),
  imported: z.int(),
  existing: z.int(),
  summaryOnly: z.int(),
  // Runs that got a note from Intervals.icu.
  notes: z.int(),
  failed: z.int(),
  failures: z.array(z.object({ name: z.string(), localDate: z.string(), message: z.string() })),
});
export type ImportResult = z.infer<typeof importResultSchema>;
