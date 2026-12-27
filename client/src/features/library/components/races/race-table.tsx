import type { ActivitySummary, RaceRun } from "@forma/contracts";
import Link from "next/link";
import type { ReactNode } from "react";
import { clock, day, distance, raceName } from "../../utils/format";
import styles from "../library.module.css";

export function RaceTable({
  items,
  action,
}: {
  items: RaceRun[];
  action?: (run: ActivitySummary) => ReactNode;
}) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Race</th>
          <th>Time</th>
          <th className={styles.wide}>Measured</th>
          <th className={styles.wide}>Avg HR</th>
          {action && <th aria-label="Mark as a race" />}
        </tr>
      </thead>
      <tbody>
        {items.map(({ activity, race }) => (
          <tr key={activity.id}>
            <td>{day(activity.localDate, true)}</td>
            <th scope="row">
              <Link href={{ pathname: "/workouts", query: { activity: activity.id } }}>
                {raceName(race)}
                <small>{activity.name}</small>
              </Link>
            </th>
            <td>{clock(activity.timerS)}</td>
            <td className={styles.wide}>{distance(activity.distanceM)}</td>
            <td className={styles.wide}>
              {activity.avgHrBpm ? Math.round(activity.avgHrBpm) : "—"}
            </td>
            {action && <td>{action(activity)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
