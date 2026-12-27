import type { PlanDay } from "@forma/contracts";
import type { ReactNode } from "react";
import { Steps, WorkoutChart } from "@/features/workouts";
import styles from "./day-panel.module.css";

/** The steps of one workout. A special block has two of them, with buttons of their own. */
export function PlannedWorkout({
  part,
  heading,
  actions,
}: {
  part: PlanDay;
  heading?: ReactNode;
  actions?: ReactNode;
}) {
  const hasReps = part.steps.some(({ role }) => role === "repeat");
  if (part.steps.length < 2 && !hasReps) return null;
  return (
    <div className={styles.workout}>
      {heading}
      {hasReps && <WorkoutChart steps={part.steps} />}
      <Steps steps={part.steps} />
      {actions}
    </div>
  );
}
