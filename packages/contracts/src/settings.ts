import { z } from "zod";
import { gapAnswersSchema } from "./gaps";
import { raceTimesSchema } from "./races";

export const weeklyKmSchema = z.int().min(20).max(250);
export const crossSportSchema = z.enum(["bike", "elliptical", "swim", "aquaJog"]);
export type CrossSport = z.infer<typeof crossSportSchema>;
// Each of these days replaces an easy run with the same time on another sport.
export const crossTrainingSchema = z.strictObject({
  daysPerWeek: z.int().min(0).max(3),
  sport: crossSportSchema,
});
export type CrossTraining = z.infer<typeof crossTrainingSchema>;
export const noCrossTraining: CrossTraining = { daysPerWeek: 0, sport: "bike" };
export const highestBelowNow = "The highest week can’t be below your km a week now.";

export const trainingSettingsSchema = z
  .strictObject({
    currentWeekKm: weeklyKmSchema,
    highestWeekKm: weeklyKmSchema,
    crossTraining: crossTrainingSchema,
    // Can be empty here. A plan needs at least one.
    timesS: raceTimesSchema,
    // When the athlete last used or declined suggested times.
    fitnessAnsweredOn: z.iso.date().optional(),
    gapsAnsweredOn: gapAnswersSchema.optional(),
    missedAnsweredOn: z.iso.date().optional(),
  })
  .refine(({ currentWeekKm, highestWeekKm }) => highestWeekKm >= currentWeekKm, highestBelowNow);
export type TrainingSettings = z.infer<typeof trainingSettingsSchema>;
/** Weekly distance from imported runs. */
export const recentKmSchema = z.object({ averageWeekKm: z.int(), highestWeekKm: z.int() });
export const settingsSchema = z.object({
  // 0 until the first save. The values then come from the current plan.
  revision: z.int().nonnegative(),
  values: trainingSettingsSchema.nullable(),
  recent: recentKmSchema.nullable(),
});
export type Settings = z.infer<typeof settingsSchema>;
export const settingsEditSchema = z.strictObject({
  revision: z.int().nonnegative(),
  values: trainingSettingsSchema,
});
export type SettingsEdit = z.infer<typeof settingsEditSchema>;
