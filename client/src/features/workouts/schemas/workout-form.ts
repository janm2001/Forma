import { paceKeySchema, workoutNameSchema } from "@forma/contracts";
import { z } from "zod";
import { readPace } from "../utils/format";

const paceText = z
  .string()
  .refine((text) => !!readPace(text), "Enter minutes and seconds, e.g. 4:05.");

/** A workout as it is typed. */
export const workoutFormSchema = z.object({
  // Null follows the suggested name.
  name: workoutNameSchema.nullable(),
  rawText: z.string().max(1500),
  // Paces for words such as 5k pace. An empty one falls back to the zones from Intervals.icu.
  paces: z.partialRecord(paceKeySchema, z.literal("").or(paceText)),
  // Paces written in the text itself, by the place where they start.
  fixedPaces: z.record(z.string(), paceText),
});
export type WorkoutFormValues = z.infer<typeof workoutFormSchema>;
