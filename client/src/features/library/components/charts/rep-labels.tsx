import type { ActivitySummary } from "@forma/contracts";
import type { WorkSpan } from "../../utils/rep-timeline";
import styles from "./charts.module.css";

/** Names the warm-up, the reps and the cool-down under the bars. */
export function RepLabels({
  activity,
  work: { startS, endS },
  totalS,
}: {
  activity: ActivitySummary;
  work: WorkSpan;
  totalS: number;
}) {
  const labels = [
    { label: "Warm-up", seconds: startS },
    { label: activity.sets.map((set) => set.label).join(" + "), seconds: endS - startS },
    { label: "Cool-down", seconds: totalS - endS },
  ].filter(({ seconds }) => seconds > 0);
  return (
    <div className={styles.repLabels} aria-hidden="true">
      {labels.map(({ label, seconds }) => (
        <span key={label} style={{ flexGrow: seconds }}>
          {label}
        </span>
      ))}
    </div>
  );
}
