import {
  crossTrainingSchema,
  noCrossTraining,
  type TrainingSettings,
  weeklyKmSchema,
} from "@forma/contracts";
import { z } from "zod";

/** Typed kilometres a week. */
const kmText = z.string().transform((text, context) => {
  const km = weeklyKmSchema.safeParse(/^\d+$/.test(text.trim()) ? Number(text) : undefined);
  if (km.success) return km.data;
  context.addIssue({ code: "custom", message: "Enter 20 to 250 km." });
  return z.NEVER;
});

/** Weekly kilometres and cross-training. */
export const weeksSchema = z.object({
  currentWeekKm: kmText,
  highestWeekKm: kmText,
  crossTraining: crossTrainingSchema,
});
export type WeeksValues = z.input<typeof weeksSchema>;

export const weeksValues = (values?: Omit<TrainingSettings, "timesS"> | null): WeeksValues => ({
  currentWeekKm: String(values?.currentWeekKm ?? ""),
  highestWeekKm: String(values?.highestWeekKm ?? ""),
  crossTraining: values?.crossTraining ?? noCrossTraining,
});
