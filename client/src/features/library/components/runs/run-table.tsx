import type { ActivitySummary } from "@forma/contracts";
import styles from "../library.module.css";
import { RunRow } from "./run-row";

export function RunTable({ runs }: { runs: ActivitySummary[] }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Run</th>
          <th>Distance</th>
          <th>Time</th>
          <th className={styles.wide}>Avg HR</th>
          <th className={styles.wide}>RPE</th>
        </tr>
      </thead>
      <tbody>
        {runs.map((run) => (
          <RunRow key={run.id} run={run} />
        ))}
      </tbody>
    </table>
  );
}
