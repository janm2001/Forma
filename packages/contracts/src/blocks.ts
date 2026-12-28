import { z } from "zod";
import { intentSchema, ratingSchema } from "./activities";
import { paceRaceSchema, plannedRaceSchema } from "./races";

const blockFields = z.strictObject({
  name: z.string().trim().min(1).max(120),
  race: plannedRaceSchema,
  startsOn: z.iso.date(),
  raceOn: z.iso.date(),
  // Null when the race was not finished or the time is not known.
  timeS: z.int().min(90).max(14400).nullable(),
  // The run of the race. Older races were not recorded by a watch.
  activityId: z.uuid().nullable(),
  // What the athlete thinks went well and what went wrong.
  conclusion: z.string().trim().max(6000),
});
export const mostBlockWeeks = 40;
export const blockEditSchema = blockFields
  // A new block has revision 0.
  .extend({ revision: z.int().min(0) })
  .refine(({ startsOn, raceOn }) => startsOn < raceOn, {
    error: "The block has to start before the race.",
  })
  .refine(
    ({ startsOn, raceOn }) =>
      Date.parse(raceOn) - Date.parse(startsOn) <= mostBlockWeeks * 7 * 86400000,
    { error: `A block has at most ${mostBlockWeeks} weeks.` },
  );
export type BlockEdit = z.infer<typeof blockEditSchema>;

const blockWorkoutSchema = z.object({
  id: z.uuid(),
  revision: z.int(),
  localDate: z.iso.date(),
  label: z.string(),
  // Null when the athlete has not chosen a type yet.
  intent: intentSchema.nullable(),
  paceSPerKm: z.number().nullable(),
  rating: ratingSchema.nullable(),
  notes: z.string().nullable(),
});
export type BlockWorkout = z.infer<typeof blockWorkoutSchema>;
const blockWeekSchema = z.object({
  startsOn: z.iso.date(),
  // Weeks until the week of the race, which is 0.
  toRace: z.int(),
  distanceM: z.int(),
  workouts: z.array(blockWorkoutSchema),
});
export type BlockWeek = z.infer<typeof blockWeekSchema>;

/** One kind of work in a block. Races are counted on their own. */
const workSchema = z.object({
  sessions: z.int(),
  // By pace, from every run. Null without a race time, because the paces come from it.
  minutesPerWeek: z.number().nullable(),
});
const blockNumbersSchema = z.object({
  averageWeekKm: z.number(),
  highestWeekKm: z.number(),
  // Weeks below 60% of the average.
  lightWeeks: z.int(),
  threshold: workSchema,
  // The usual length of a threshold rep, in metres.
  thresholdRepM: z.number().nullable(),
  racePace: workSchema,
  faster: workSchema,
  races: z.int(),
});
export type BlockNumbers = z.infer<typeof blockNumbersSchema>;

/** The time that the training before the race pointed to, and what says so. */
const blockShapeSchema = z.object({
  timeS: z.int(),
  basis: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("race"), race: paceRaceSchema, localDate: z.iso.date() }),
    z.object({ kind: z.enum(["racePace", "threshold"]), workouts: z.int() }),
  ]),
});
export type BlockShape = z.infer<typeof blockShapeSchema>;
/** How good these predictions are, from every race that has training before it. */
const shapeTestSchema = z.object({
  races: z.int(),
  leastRaces: z.int(),
  // Average error, such as 0.017. The guess always expects the same shape.
  error: z.number().nullable(),
  guessError: z.number().nullable(),
  // Whether the predictions beat the guess over enough races.
  passed: z.boolean(),
});
export type ShapeTest = z.infer<typeof shapeTestSchema>;

export const blockSchema = blockFields.extend({
  id: z.uuid(),
  revision: z.int().positive(),
  weeks: z.array(blockWeekSchema),
  // The first run in Forma. Null without any.
  runsFrom: z.iso.date().nullable(),
  // Null when fewer than half of its weeks have runs.
  numbers: blockNumbersSchema.nullable(),
  // Null with too little training before the race, or without race times in Settings.
  shape: blockShapeSchema.nullable(),
  // The older block it is compared with, and what clearly differs.
  comparison: z.object({ name: z.string(), differences: z.array(z.string()) }).nullable(),
});
export type Block = z.infer<typeof blockSchema>;
export const blocksSchema = z.object({
  // The newest race first.
  blocks: z.array(blockSchema),
  // Null without race times in Settings.
  shapeTest: shapeTestSchema.nullable(),
  // Races that are in no block yet, with the values of a new one.
  races: z.array(blockFields),
});
export type Blocks = z.infer<typeof blocksSchema>;
