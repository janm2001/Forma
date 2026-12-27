import type { DayKind, Phase, Training } from "@forma/contracts";

export type Side = "slower" | "faster";
/** The three progressions of the race specific phase: at race pace, a little slower and a little faster. */
export type Strand = "racePace" | "endurance" | "speed";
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
  // The next session of this progression fills it, once the dates are known.
  strand?: Strand;
  // The afternoon of a special block.
  afternoon?: string;
  // Written by the athlete in a list, so it stays exactly like that.
  own?: boolean;
  // Who uses it, when, and whether it is shorter than the original.
  note?: string;
}
/** A workout for the library. The planner never places it, but the athlete can pick it. */
export type LibraryWorkout = Workout & { note: string };
export type Library = Partial<Record<Phase, LibraryWorkout[]>>;
export const racePaceStep: Workout = {
  kind: "workout",
  training: "racePace",
  strand: "racePace",
  text: "",
};

export interface Program {
  // The biggest controlled threshold workout, in kilometres.
  thresholdKm: number;
  // The sessions of the race specific phase, from the first to the last one before the race. The most
  // demanding one is the peak.
  racePace: Workout[];
  endurance?: Workout[];
  speed?: Workout[];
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
