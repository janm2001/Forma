import { z } from "zod";
import { dayKindSchema } from "./plans";
import { phaseSchema } from "./principles";
import { plannedRaceSchema } from "./races";

export const catalogQuerySchema = z.object({ race: plannedRaceSchema.optional() });
export type CatalogQuery = z.infer<typeof catalogQuerySchema>;
/** A workout the planner knows for one race, next to what the athlete did like it. */
export const catalogWorkoutSchema = z.object({
  title: z.string(),
  group: z.string(),
  kind: dayKindSchema,
  phases: z.array(phaseSchema),
  // With the paces of today.
  resolvedText: z.string(),
  distanceM: z.int().nonnegative(),
  durationS: z.int().nonnegative(),
  purpose: z.string(),
  // Who uses it and when. Null for the workouts a plan uses by itself.
  note: z.string().nullable(),
  // The principle or the coach it comes from.
  sources: z.array(z.object({ name: z.string(), href: z.string() })),
  // Finished runs of the same type with reps of similar length.
  done: z
    .object({
      sessions: z.int().positive(),
      lastDate: z.iso.date(),
      paceSPerKm: z.number().nullable(),
      variationKey: z.string(),
    })
    .nullable(),
  // Something like it was done in the last 8 weeks.
  isRecent: z.boolean(),
});
export type CatalogWorkout = z.infer<typeof catalogWorkoutSchema>;
export const catalogSchema = z.object({
  race: plannedRaceSchema,
  // The phase of the plan for this race. Null without one.
  phase: phaseSchema.nullable(),
  // Empty without a race time.
  workouts: z.array(catalogWorkoutSchema),
});
export type Catalog = z.infer<typeof catalogSchema>;
