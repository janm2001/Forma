import type { FitnessDay } from "@forma/contracts";
import { type FitnessMetric, fitnessSeries } from "../../utils/fitness";
import { number, shortDate } from "../../utils/format";
import styles from "../overview.module.css";

export function FitnessTooltip({
  day,
  hidden,
  // Fitness and fatigue can count a different load.
  hasOwnLoad,
}: {
  day?: FitnessDay;
  hidden: FitnessMetric[];
  hasOwnLoad: boolean;
}) {
  if (!day) return null;
  return (
    <div className={styles.tooltip} role="status">
      <strong>{shortDate(day.date)}</strong>
      {fitnessSeries.map(
        ({ key, label }) =>
          !hidden.includes(key) && (
            <div key={key} className={styles.row}>
              <span>{label}</span>
              <b>{number(day[key], 6)}</b>
            </div>
          ),
      )}
      {hasOwnLoad && !hidden.includes("load") && (
        <div className={styles.row}>
          CTL load <b>{number(day.fitnessLoad, 6)}</b>
        </div>
      )}
    </div>
  );
}
