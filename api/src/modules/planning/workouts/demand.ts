import type { WorkoutStep } from "@forma/contracts";

/**
 * How demanding a session at one pace is: its metres times the fourth root of the usual rep length.
 * Longer reps count for more, but less than more metres do. For all five races it finds the same
 * biggest session as Renato Canova, John Davis and Joe Rubio.
 */
export function demandOf(steps: WorkoutStep[]) {
  const reps = steps.flatMap((step) =>
    step.role === "repeat" && "distanceM" in step.work.duration
      ? [{ repM: step.work.duration.distanceM, metres: step.count * step.work.duration.distanceM }]
      : [],
  );
  const metres = reps.reduce((sum, rep) => sum + rep.metres, 0);
  if (!metres) return 0;
  const usualRepM = reps.reduce((sum, rep) => sum + rep.metres * rep.repM, 0) / metres;
  return metres * usualRepM ** 0.25;
}
