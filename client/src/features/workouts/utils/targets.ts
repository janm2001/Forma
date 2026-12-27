import type { Target, WorkoutPreview, WorkoutStep } from "@forma/contracts";
import { readPace } from "./format";

const isFixed = ({ key }: Target) => key === "fixed";
const isZone = ({ key }: Target) => key.startsWith("z");

/** Every pace the reps use, once. Paces written in the text are apart, by where they start. */
export function targetsOf(steps: WorkoutStep[]): Target[] {
  const targets = new Map<string, Target>();
  for (const step of steps) {
    if (step.role !== "repeat" || !step.work.target) continue;
    const { target } = step.work;
    targets.set(isFixed(target) ? String(target.start) : target.key, target);
  }
  return [...targets.values()];
}

/** The text with the paces that were typed next to it, or null while one can't be read. */
export function replacePaces(
  text: string,
  targets: Target[],
  paces: Record<string, string>,
): string | null {
  if (Object.values(paces).some((pace) => !readPace(pace))) return null;
  // All offsets belong to the same preview. Replacing right to left means that
  // a longer or shorter pace never shifts another target.
  return targets
    .filter(isFixed)
    .reverse()
    .reduce((current, { start, end }) => {
      const pace = paces[start];
      return pace ? `${current.slice(0, start)}@${pace.trim()}/km${current.slice(end)}` : current;
    }, text);
}

/** What still has to happen before the workout can be reviewed, or how it recovers. */
export function describePreview(
  { definition: { steps }, totals, warnings }: WorkoutPreview,
  targets: Target[],
  hasWrongPace: boolean,
) {
  if (hasWrongPace) return "Correct the target pace to review.";
  if (targets.some((target) => isZone(target) && !target.paceSPerKm))
    return "Refresh running zones or replace the zone with a pace.";
  if (warnings.some(({ code }) => code === "missingPace")) return "Set the missing pace to review.";
  if (!totals.recoveries) return null;
  return steps.some((step) => step.role === "repeat" && step.recoverAfterLast)
    ? "Includes recovery after the last rep."
    : "Recovery between reps only.";
}
