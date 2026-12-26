import { z } from "zod";

export const phaseSchema = z.enum(["general", "supportive", "specific"]);
export type Phase = z.infer<typeof phaseSchema>;
export const planRaceSchema = z.enum(["1500m", "3k", "5k", "10k", "half", "marathon"]);
export type PlanRace = z.infer<typeof planRaceSchema>;
export const principleSourceSchema = z.enum(["own", "canova", "davis", "bakken"]);
export type PrincipleSource = z.infer<typeof principleSourceSchema>;
export const trainingSchema = z.enum([
  "threshold",
  "doubleThreshold",
  "hills",
  "speed",
  "racePace",
  "longFastRun",
  "longRun",
  "strides",
]);
export type Training = z.infer<typeof trainingSchema>;

// A rule gives one answer per phase. Null means the principle says nothing about that phase.
const perPhase = <T extends z.ZodType>(value: T) => z.record(phaseSchema, value);
// Zero leaves it out. "include" leaves the number of days a week open.
const presenceSchema = z.union([z.literal("include"), z.int().min(0).max(7)]).nullable();
export type Presence = z.infer<typeof presenceSchema>;
const percent = z.int().min(10).max(150).nullable();
export const principleRuleSchema = z.discriminatedUnion("affects", [
  z.strictObject({
    affects: z.literal("training"),
    training: trainingSchema,
    phases: perPhase(presenceSchema),
  }),
  z.strictObject({
    // Share of the highest weekly distance at the start and end of the phase.
    affects: z.literal("mileage"),
    phases: perPhase(z.strictObject({ startPercent: percent, endPercent: percent })),
  }),
  z.strictObject({
    affects: z.literal("easyDays"),
    phases: perPhase(z.int().min(0).max(7).nullable()),
  }),
  z.strictObject({
    affects: z.literal("phaseWeeks"),
    phases: perPhase(z.int().min(0).max(30).nullable()),
  }),
  z.strictObject({
    // One workout per line, in the shorthand of the workout editor.
    affects: z.literal("workouts"),
    phases: perPhase(z.string().max(2000)),
  }),
]);
export type PrincipleRule = z.infer<typeof principleRuleSchema>;
export type RuleFor<A extends PrincipleRule["affects"]> = Extract<PrincipleRule, { affects: A }>;

// Browsers create the key, so a repeated save cannot add the principle twice.
export const principleKeySchema = z.uuid();
const content = {
  title: z.string().trim().min(1).max(120),
  text: z.string().trim().max(6000),
  source: principleSourceSchema,
  link: z
    .url({ protocol: /^https?$/ })
    .max(500)
    .nullable(),
  races: z.array(planRaceSchema).max(planRaceSchema.options.length),
  // Without a rule the principle is a note.
  rule: principleRuleSchema.nullable(),
};
export const principleSchema = z.object({
  ...content,
  key: principleKeySchema,
  active: z.boolean(),
  // Zero means the principle has never been saved.
  revision: z.int().nonnegative(),
});
export type Principle = z.infer<typeof principleSchema>;
export const principleEditSchema = z.strictObject({
  ...content,
  active: z.boolean(),
  revision: z.int().nonnegative(),
});
export type PrincipleEdit = z.infer<typeof principleEditSchema>;

// Two rules that give different answers for the same race and phase.
const disagreementSchema = z.object({
  key: principleKeySchema,
  title: z.string(),
  source: principleSourceSchema,
  active: z.boolean(),
  races: z.array(planRaceSchema),
  phases: z.array(phaseSchema),
});
export const journalSchema = z.array(
  principleSchema.extend({ disagreements: z.array(disagreementSchema) }),
);
export type JournalEntry = z.infer<typeof journalSchema>[number];
export const removedSchema = z.object({ removed: z.literal(true) });
