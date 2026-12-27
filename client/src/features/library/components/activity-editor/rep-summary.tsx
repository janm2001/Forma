import type { ActivitySummary } from "@forma/contracts";
import { heart, pace } from "../../utils/format";
import styles from "./activity-editor.module.css";

export function RepSummary({
  main: { work, completedReps, plannedReps, recovery },
}: {
  main: ActivitySummary["sets"][number];
}) {
  return (
    <div className={styles.repSummary}>
      <strong>{pace(work.paceSPerKm)}</strong>
      <span>
        average rep pace · {completedReps}/{plannedReps} reps · {heart(work.avgHrBpm)}
        {recovery && ` · ${recovery} recovery`}
      </span>
    </div>
  );
}
