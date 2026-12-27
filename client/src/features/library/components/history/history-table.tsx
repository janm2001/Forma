import type { ActivitySummary } from "@forma/contracts";
import styles from "../library.module.css";
import { HistoryRow } from "./history-row";

export function HistoryTable({ sessions }: { sessions: ActivitySummary[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Workout</th>
          <th>Rep pace</th>
          <th className={styles.wide}>Work time</th>
          <th>Avg HR</th>
          <th>RPE</th>
          <th className={styles.wide}>Surface</th>
        </tr>
      </thead>
      <tbody>
        {sessions.map((session) => (
          <HistoryRow key={session.id} session={session} />
        ))}
      </tbody>
    </table>
  );
}
