import { type PaceRace, type PlannedRace, paceRaceSchema, type Training } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
import { paceNames } from "../paces/paces";
import type { Side } from "../workouts/workout";

type Read = Pick<StoredDay, "kind" | "title" | "text" | "distanceM">;
const usesPace = ({ title, text }: Read, races: PaceRace[]) =>
  races.some(
    (race) => new RegExp(`@\\s*${race}\\b`, "i").test(text) || title.includes(paceNames[race]),
  );
const shorterThan = (goal: PlannedRace) =>
  paceRaceSchema.options.slice(0, paceRaceSchema.options.indexOf(goal));

/** Reads the training from the day itself, so changed days count too. Past days have fixed paces. */
export function trainingOf(day: Read, goal: PlannedRace): Training[] {
  const { kind, title, text, distanceM } = day;
  const found: Training[] = [];
  const hard = !isEasyDay(kind) && kind !== "race";
  // A long steady run at 85–90% does the same work as long threshold reps.
  if (kind === "threshold" || kind === "steady" || (hard && /@\s*threshold/i.test(text)))
    found.push("threshold");
  if (/hill/i.test(title)) found.push("hills");
  if (/6x100m/.test(text) || /stride/i.test(title)) found.push("strides");
  // Coaches build up to race pace with a few sessions at 97–99% of it.
  if (hard && (/@\s*((9[789]|100)%\s*)?goal/i.test(text) || /race pace|at 9[789]%/i.test(title)))
    found.push("racePace");
  if (
    hard &&
    (/(@|at)\s*1(0[1-9]|[1-9]\d)\s*%/.test(`${title} ${text}`) || usesPace(day, shorterThan(goal)))
  )
    found.push("speed");
  if (kind === "steady" || (kind === "threshold" && distanceM >= 20000)) found.push("longFastRun");
  if (kind === "easy" && distanceM >= 16000) found.push("longRun");
  if (kind === "block") found.push("specialBlock");
  return found;
}

/** Whether a workout is slower or faster than race pace. Threshold alone is neither. */
export function isOnSide(day: StoredDay, side: Side, goal: PlannedRace) {
  const training = trainingOf(day, goal);
  if (side === "faster") return training.includes("speed") || training.includes("hills");
  if (day.kind === "steady") return true;
  if (day.kind !== "workout" || training.includes("threshold")) return false;
  const longer = paceRaceSchema.options.slice(paceRaceSchema.options.indexOf(goal) + 1);
  return /(@|at)\s*\d\d(\.\d+)?\s*%/.test(`${day.title} ${day.text}`) || usesPace(day, longer);
}
