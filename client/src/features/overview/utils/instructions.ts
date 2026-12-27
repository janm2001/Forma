import type { WorkoutStep } from "@forma/contracts";
import { describeRecovery, describeTarget, measure, targetLabel } from "@/features/workouts";

const labels = { warmup: "warm-up", easy: "easy", cooldown: "cool-down" };

function describe(step: WorkoutStep) {
  if (step.role !== "repeat") return `${measure(step.duration)} ${labels[step.role]}`;
  const { work, count, recovery, recoverAfterLast } = step;
  const { target } = work;
  const reps = count > 1 ? `${count} × ` : "";
  const pace = target
    ? ` at ${target.key === "fixed" ? describeTarget(target) : targetLabel(target.key)}`
    : "";
  if (!recovery) return `${reps}${measure(work.duration)}${pace}`;
  const isRun = recovery.kind === "jog" || recovery.kind === "float";
  const place = count > 1 ? (recoverAfterLast ? " after each rep" : " between reps") : "";
  return `${reps}${measure(work.duration)}${pace}, ${describeRecovery(recovery)}${isRun ? "" : " recovery"}${place}`;
}
/** A whole workout in one line. */
export const describeSteps = (steps: WorkoutStep[]) => steps.map(describe).join(" · ");
