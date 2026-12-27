import { z } from "zod";
import { planRaceSchema } from "./principles";

// There is no marathon planner yet.
export const plannedRaceSchema = planRaceSchema.exclude(["marathon"]);
export type PlannedRace = z.infer<typeof plannedRaceSchema>;
/** Races whose pace a workout can use, from the shortest to the longest. */
export const paceRaceSchema = z.enum(["800m", ...plannedRaceSchema.options]);
export type PaceRace = z.infer<typeof paceRaceSchema>;
export const raceDistanceM: Record<PaceRace, number> = {
  "800m": 800,
  "1500m": 1500,
  "3k": 3000,
  "5k": 5000,
  "10k": 10000,
  half: 21097.5,
};
/** Times the athlete can run now, in seconds. */
export const raceTimesSchema = z.partialRecord(paceRaceSchema, z.int().min(90).max(14400));
export type RaceTimes = z.infer<typeof raceTimesSchema>;
