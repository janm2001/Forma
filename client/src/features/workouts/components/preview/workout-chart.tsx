import { expandSteps, type WorkoutStep } from "@forma/contracts";
import { measure } from "../../utils/format";
import { stepLabels } from "../../utils/step-labels";
import styles from "./preview.module.css";

export function WorkoutChart({ steps }: { steps: WorkoutStep[] }) {
  const bars = expandSteps(steps);
  return (
    <div aria-hidden="true" className={styles.chart}>
      {bars.map(({ id, step: bar }) => (
        <span
          key={id}
          className={styles[bar.role]}
          title={`${stepLabels[bar.role]} · ${measure(bar.duration)}`}
        />
      ))}
    </div>
  );
}
