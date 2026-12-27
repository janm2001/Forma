import type { WorkoutStep } from "@forma/contracts";
import { describeRecovery, describeTarget, measure } from "../../utils/format";
import shared from "../workouts.module.css";
import styles from "./preview.module.css";

export function RepeatStep({
  step: { count, work, recovery, recoverAfterLast },
}: {
  step: Extract<WorkoutStep, { role: "repeat" }>;
}) {
  const recoveries = count - (recoverAfterLast ? 0 : 1);
  return (
    <li className={styles.group}>
      <div className={`${shared.row} ${styles.line}`}>
        <strong>
          {count > 1 && `${count} × `}
          {measure(work.duration)}
        </strong>
        {work.target && <strong>{describeTarget(work.target)}</strong>}
      </div>
      {recovery && (
        <div className={`${shared.row} ${styles.line}`}>
          <span>
            {recoveries > 1 && `${recoveries} × `}
            {recovery.kind === "float" ? "Float" : "Recovery"}
          </span>
          <span>{describeRecovery(recovery)}</span>
        </div>
      )}
    </li>
  );
}
