import { z } from "zod";

const measurement = z.number().nullable();
const sport = z.object({
  sport: z.string(),
  unit: z.enum(["km", "m", "sessions"]),
  durationS: measurement,
  distanceM: measurement,
});
const activity = sport.extend({
  id: z.string(),
  name: z.string(),
  startLocal: z.string(),
  load: measurement,
  elevationM: measurement,
});
const period = z.object({
  start: z.iso.date(),
  durationS: measurement,
  elevationM: measurement,
  load: measurement,
  incomplete: z.boolean(),
  sports: z.array(sport.extend({ count: z.int() })),
  days: z.array(
    z.object({
      date: z.iso.date(),
      durationsS: z.array(measurement),
    }),
  ),
  activities: z.array(activity),
});
export const overviewSchema = z.object({
  localDate: z.iso.date(),
  week: period,
  month: period,
  restricted: z.int(),
});
const fitnessDay = z.object({
  date: z.iso.date(),
  fitness: measurement,
  fatigue: measurement,
  form: measurement,
  load: measurement,
  fitnessLoad: measurement,
});
export const fitnessSchema = z.object({
  localDate: z.iso.date(),
  days: z.array(fitnessDay).length(90),
});
export type FitnessDay = z.infer<typeof fitnessDay>;
export type Activity = z.infer<typeof activity>;
export type Period = z.infer<typeof period>;
export type Overview = z.infer<typeof overviewSchema>;
export type Fitness = z.infer<typeof fitnessSchema>;
