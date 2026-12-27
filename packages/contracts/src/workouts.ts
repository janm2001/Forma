import { z } from "zod";

export const paceKeySchema = z.enum(["5k", "10k", "half", "marathon", "threshold"]);
export type PaceKey = z.infer<typeof paceKeySchema>;
const pace = z.int().positive().max(5999);
export const previewRequestSchema = z.strictObject({
  rawText: z.string().max(1500),
  zones: z
    .strictObject({
      thresholdSPerKm: pace,
      upperPercent: z
        .array(z.number().positive())
        .max(99)
        .refine((bounds) => bounds.every((value, i) => value > (bounds[i - 1] ?? 0))),
    })
    .optional(),
  pacesSPerKm: z.partialRecord(paceKeySchema, pace).optional(),
});
export type PreviewRequest = z.infer<typeof previewRequestSchema>;

const duration = z.union([
  z.strictObject({ durationS: z.int().positive() }),
  z.strictObject({ distanceM: z.int().positive() }),
]);
const target = z.object({
  key: z.union([paceKeySchema, z.literal("fixed"), z.templateLiteral(["z", z.number()])]),
  paceSPerKm: pace.nullable(),
  slowLimitSPerKm: pace.optional(),
  start: z.int().nonnegative(),
  end: z.int().positive(),
});
const simple = z.object({
  position: z.int().nonnegative(),
  role: z.enum(["warmup", "cooldown", "easy"]),
  duration,
  inferredMinutes: z.boolean(),
});
const group = z.object({
  position: z.int().nonnegative(),
  role: z.literal("repeat"),
  count: z.int().positive().max(100),
  work: z.object({ role: z.literal("work"), duration, target: target.nullable() }),
  recovery: z
    .object({
      role: z.literal("recovery"),
      duration,
      kind: z.enum(["jog", "recovery", "off", "float"]),
      // Only a float can have a pace.
      paceSPerKm: pace.optional(),
    })
    .nullable(),
  recoverAfterLast: z.boolean(),
});
const totals = z.object({ distanceM: z.int().nonnegative(), durationS: z.int().nonnegative() });
export const stepsSchema = z.array(z.union([simple, group]));
export const previewSchema = z.object({
  suggestedName: z.string(),
  intervalsText: z.string().nullable(),
  rawText: z.string(),
  definition: z.object({ version: z.literal(1), steps: stepsSchema }),
  totals: z.object({
    work: totals,
    recovery: totals,
    warmup: totals,
    cooldown: totals,
    reps: z.int().nonnegative(),
    recoveries: z.int().nonnegative(),
  }),
  warnings: z.array(
    z.object({
      code: z.enum(["unknown", "missingPace", "empty"]),
      position: z.int().nonnegative(),
      message: z.string(),
    }),
  ),
});
export type WorkoutPreview = z.infer<typeof previewSchema>;
export type WorkoutStep = WorkoutPreview["definition"]["steps"][number];
export type Duration = z.infer<typeof duration>;
export type Target = z.infer<typeof target>;

type Group = z.infer<typeof group>;
type Segment = z.infer<typeof simple> | Group["work"] | NonNullable<Group["recovery"]>;

export function expandSteps(steps: WorkoutStep[]) {
  const segments: { id: string; step: Segment }[] = [];
  for (const step of steps) {
    if (step.role !== "repeat") {
      segments.push({ id: String(step.position), step });
      continue;
    }
    for (let rep = 1; rep <= step.count; rep++) {
      const id = `${step.position}-${rep}`;
      segments.push({ id, step: step.work });
      if (step.recovery && (rep < step.count || step.recoverAfterLast)) {
        segments.push({ id: `${id}-gap`, step: step.recovery });
      }
    }
  }
  return segments;
}

export const sessionRefSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
});
export type SessionRef = z.infer<typeof sessionRefSchema>;

export const workoutNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .regex(/^[^\r\n]+$/);
export const reviewRequestSchema = z.strictObject({
  name: workoutNameSchema,
  session: sessionRefSchema.optional(),
  localDate: z.iso.date(),
  workout: previewRequestSchema,
  intervalsText: z.string().min(1).max(64000),
});
export type ReviewRequest = z.infer<typeof reviewRequestSchema>;

export const savedRunSchema = sessionRefSchema.extend({
  name: workoutNameSchema,
  workout: previewRequestSchema,
  state: z.enum(["POSTING", "UNCERTAIN", "FAILED", "POSTED"]),
});
export type SavedRun = z.infer<typeof savedRunSchema>;

export const sendRequestSchema = reviewRequestSchema.extend({
  approved: z.literal(true),
  reviewToken: z.string().length(64),
});
export type SendRequest = z.infer<typeof sendRequestSchema>;
export const receiptSchema = z.object({
  session: sessionRefSchema,
  eventId: z.int().positive(),
  reused: z.boolean(),
  garminError: z.boolean(),
});
export type Receipt = z.infer<typeof receiptSchema>;
export const deliveryErrorSchema = z.object({ code: z.string(), message: z.string() });
