import type { DayKind, Training } from "@forma/contracts";

export type Side = "slower" | "faster";
/** One workout of the built-in lists. Percentages of @goal are for the race specific phase. */
export interface Workout {
  kind: DayKind;
  // Race pace, hills and so on, so that principles can leave it out or replace it.
  training?: Training;
  title?: string;
  text: string;
  link?: string;
  // In the race supportive phase of 1500 m to 5K, the side of race pace a workout trains.
  side?: Side;
  // The afternoon of a special block.
  afternoon?: string;
  // Written by the athlete in a list, so it stays exactly like that.
  own?: boolean;
}
/** Filled with the next step toward the race. */
export const racePaceStep: Workout = { kind: "workout", training: "racePace", text: "" };

export interface Program {
  // The biggest controlled threshold workout, in kilometres.
  thresholdKm: number;
  // Race pace workouts, from the first to the last one before the race.
  racePace: { text: string; link: string }[];
  // From the first to the last. The race supportive phase uses them in its hill weeks.
  thresholdPlus: Workout[];
  // The endurance day in the general phase, every third week.
  generalSteady?: [Workout, Workout];
  // One row per week, counted back from the race. The first row is the last week of the phase. When
  // recovery leaves no room for a whole row, the first workouts of a row with sides stay.
  supportive: Workout[][];
  specific: Workout[][];
  blocks: { supportive: Workout; specific: Workout };
}
