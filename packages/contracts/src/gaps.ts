import { z } from "zod";

/** The kinds of work that training should not miss for long. Speed includes hills. */
export const stimulusSchema = z.enum(["threshold", "racePace", "speed"]);
export type Stimulus = z.infer<typeof stimulusSchema>;
/** The day each question was last put off. */
export const gapAnswersSchema = z.partialRecord(stimulusSchema, z.iso.date());
export type GapAnswers = z.infer<typeof gapAnswersSchema>;
/** Work that was missing for too long. */
export const gapSchema = z.object({
  stimulus: stimulusSchema,
  weeks: z.int().positive(),
  // True when no recent run has it, so it can be longer.
  isAtLeast: z.boolean(),
  // The plan already has this work in the next days.
  planned: z.object({ localDate: z.iso.date(), title: z.string() }).nullable(),
  // Null without a day that can take it, or while a draft is open.
  suggestion: z
    .object({ localDate: z.iso.date(), title: z.string(), replaces: z.string() })
    .nullable(),
});
export type Gap = z.infer<typeof gapSchema>;
export const putOffGapSchema = z.strictObject({ stimulus: stimulusSchema });
export type PutOffGap = z.infer<typeof putOffGapSchema>;
