import type { Period } from "@forma/contracts";
import { duration, shortDate } from "../../utils/format";
import styles from "../overview.module.css";

/** The time of each sport on one day. */
export function DurationTooltip({ period, date }: { period: Period; date: unknown }) {
  const day = period.days.find((item) => item.date === date);
  if (!day) return null;
  return (
    <div className={styles.tooltip} role="status">
      <strong>{shortDate(day.date)}</strong>
      {period.sports.map(({ sport }, i) => (
        <div key={sport} className={styles.row}>
          {sport} <b>{duration(day.durationsS[i] ?? null)}</b>
        </div>
      ))}
    </div>
  );
}
