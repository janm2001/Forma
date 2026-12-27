import {
  type GoalRace,
  lengthOf,
  type PlanDay,
  type PlannedRaceEntry,
  type PlanSettings,
  type Principle,
  type Priority,
} from "@forma/contracts";
import { goalRace, type Paces, pacesOf, raceMetres } from "../paces/paces";
import { type Decisions, decisions } from "../principles/decisions";
import { programs } from "../workouts/programs";
import type { Program } from "../workouts/workout";
import type { Recovery } from "./schedule";

/** A day as it is stored. Paces and steps are calculated when the plan is read. */
export type StoredDay = Omit<PlanDay, "resolvedText" | "steps" | "durationS" | "principles"> & {
  principleKeys: string[];
};
/** Everything the builder needs to know about one plan. */
export interface PlanContext {
  settings: PlanSettings;
  goal: GoalRace;
  program: Program;
  decide: Decisions;
  paces: Paces;
  // Past days and days the athlete changed.
  keptOn: (date: string) => StoredDay[];
  // Replaces the pace of this race with the goal pace.
  toGoalPace: (text: string) => string;
}
export const beforeRace: Record<Priority, number> = { A: 2, B: 2, C: 1 };

type Runner = Pick<PlanContext, "paces">;
export const metresOf = (race: PlannedRaceEntry, { paces }: Runner) =>
  raceMetres(lengthOf(race), paces.current);
/** A race up to 800 m is over so fast that it counts as a hard workout. */
export const isShortRace = (race: PlannedRaceEntry, context: Runner) =>
  metresOf(race, context) <= 800;
export const afterRace = (race: PlannedRaceEntry, recovery: Recovery, context: Runner) =>
  isShortRace(race, context) ? Math.min(recovery.race, recovery.workout) : recovery.race;

export function planContext(
  settings: PlanSettings,
  principles: Principle[],
  kept: StoredDay[] = [],
): PlanContext {
  const goal = goalRace(settings);
  const raceDates = new Set(settings.races.map(({ localDate }) => localDate));
  const name = goal.race === "half" ? "(?:half(?:[ -]?marathon)?|hm)" : goal.race;
  const ownPace = new RegExp(`(@\\s*(?:\\d+(?:\\.\\d+)?%\\s*)?)${name}\\b(?:\\s+pace\\b)?`, "gi");
  return {
    settings,
    goal,
    program: programs[goal.race],
    decide: decisions(principles, goal.race),
    paces: pacesOf(settings),
    keptOn: (date) =>
      raceDates.has(date) ? [] : kept.filter(({ localDate }) => localDate === date),
    toGoalPace: (text) => text.replace(ownPace, "$1goal"),
  };
}
