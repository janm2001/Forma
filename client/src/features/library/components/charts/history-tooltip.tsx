import { day, isPartial, mainSet } from "../../utils/format";
import { type HistoryPoint, type Metric, metrics } from "../../utils/metrics";
import styles from "./charts.module.css";

export function HistoryTooltip({
  point: { session, value },
  metric,
}: {
  point: HistoryPoint;
  metric: Metric;
}) {
  const main = mainSet(session);
  if (!main) return null;
  const { label, format } = metrics[metric];
  return (
    <div className={styles.tooltip} role="status">
      <strong>{day(session.localDate, true)}</strong>
      <span>
        {label} {format(value)}
      </span>
      <span>
        {main.label}
        {isPartial(session) && ` · ${main.completedReps}/${main.plannedReps} reps`}
      </span>
    </div>
  );
}
