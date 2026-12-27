import { savedRunSchema, stepsSchema } from "./workouts";
import { z } from "zod";

export const healthSchema = z.object({
  status: z.literal("ok"),
  intervalsConfigured: z.boolean(),
  garminConfigured: z.boolean(),
});

export const connectionSchema = z.object({
  status: z.enum(["missing", "connected", "rejected", "limited", "unavailable"]),
});

export type Health = z.infer<typeof healthSchema>;
export type Connection = z.infer<typeof connectionSchema>;
export * from "./activities";
export * from "./plans";
export * from "./principles";
export * from "./races";
export * from "./settings";
export * from "./workouts";
export * from "./overview";

export const intervalsSnapshotSchema = z.union([
  z.object({ status: connectionSchema.shape.status.exclude(["connected"]) }),
  z.object({
    status: z.literal("connected"),
    athlete: z.string(),
    localDate: z.iso.date(),
    thresholdSPerKm: z.int().positive().max(5999).nullable(),
    zoneUpperPercent: z.array(z.number().positive()).max(99),
    garminTraining: z.boolean().nullable(),
    uploadWorkouts: z.boolean().nullable(),
    hasUploadFilters: z.boolean(),
    sessions: z.array(savedRunSchema).optional(),
    workouts: z
      .array(
        z.object({
          id: z.int(),
          name: z.string(),
          sport: z.string(),
          description: z.string().optional(),
          sessionId: z.uuid().optional(),
          identifierMismatch: z.boolean().optional(),
          steps: stepsSchema.optional(),
        }),
      )
      .nullable(),
  }),
]);
export type IntervalsSnapshot = z.infer<typeof intervalsSnapshotSchema>;

export const reviewResultSchema = z.object({
  account: intervalsSnapshotSchema,
  calendar: z.enum(["unavailable", "clear", "otherRun", "matched", "multiple"]),
  garminError: z.boolean(),
  settingsChanged: z.boolean(),
  delivery: z
    .object({
      action: z.enum(["create", "update", "retry", "reconcile", "posted", "blocked"]),
      message: z.string(),
      reviewToken: z.string().optional(),
    })
    .optional(),
});
export type ReviewResult = z.infer<typeof reviewResultSchema>;
