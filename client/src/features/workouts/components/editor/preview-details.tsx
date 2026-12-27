import type { WorkoutPreview } from "@forma/contracts";
import type { WorkoutForm } from "../../hooks/use-workout-form";
import { Steps } from "../preview/steps";
import { Summary } from "../preview/summary";
import styles from "./editor.module.css";
import { TargetField } from "./target-field";

/** The steps of the workout, next to its totals and its paces. */
export function PreviewDetails({
  editor,
  preview: { definition, totals },
}: {
  editor: WorkoutForm;
  preview: WorkoutPreview;
}) {
  return (
    <div className={styles.grid} aria-busy={editor.preview.pending}>
      <div>
        <h3>{editor.name.trim() || "Workout preview"}</h3>
        <Steps steps={definition.steps} />
      </div>
      <div>
        <h3>Summary</h3>
        <Summary totals={totals} />
        {editor.targets.map((target) => (
          <TargetField
            key={target.key === "fixed" ? target.start : target.key}
            editor={editor}
            target={target}
          />
        ))}
      </div>
    </div>
  );
}
