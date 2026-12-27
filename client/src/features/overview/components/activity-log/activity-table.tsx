import type { Activity } from "@forma/contracts";
import type { PeriodKey } from "../../utils/format";
import styles from "./activity-log.module.css";
import { ActivityRow } from "./activity-row";

export function ActivityTable({
  activities,
  period,
}: {
  activities: Activity[];
  period: PeriodKey;
}) {
  return (
    <table className={styles.log} aria-label={`Completed activities this ${period}, newest first`}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Activity</th>
          <th className={styles.wide}>Sport</th>
          <th>Distance</th>
          <th>Time</th>
          <th className={styles.wide}>Gain</th>
          <th>Load</th>
        </tr>
      </thead>
      <tbody>
        {activities.map((activity) => (
          <ActivityRow key={activity.id} activity={activity} />
        ))}
      </tbody>
    </table>
  );
}
