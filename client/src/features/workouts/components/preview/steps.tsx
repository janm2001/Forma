import type { WorkoutStep } from "@forma/contracts";
import { measure } from "../../utils/format";
import { stepLabels } from "../../utils/step-labels";
import shared from "../workouts.module.css";
import styles from "./preview.module.css";
import { RepeatStep } from "./repeat-step";

export function Steps({ steps }: { steps: WorkoutStep[] }) {
  return (
    <ol className={styles.steps}>
      {steps.map((step) =>
        step.role === "repeat" ? (
          <RepeatStep key={step.position} step={step} />
        ) : (
          <li key={step.position} className={`${shared.row} ${styles.step}`}>
            <span>{stepLabels[step.role]}</span>
            <strong>
              {measure(step.duration)}
              {step.inferredMinutes && <small> (inferred)</small>}
            </strong>
          </li>
        ),
      )}
    </ol>
  );
}
