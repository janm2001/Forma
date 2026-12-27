import type { ActivitySummary } from "@forma/contracts";
import { useRouter } from "next/navigation";
import type { Metric } from "../../utils/metrics";
import { HistoryChart } from "../charts/history-chart";
import shared from "../library.module.css";
import styles from "./history.module.css";
import { HistoryTable } from "./history-table";
import { Latest } from "./latest";

/** The same sessions as a chart, as the latest value and as a table. */
export function Sessions({ sessions, metric }: { sessions: ActivitySummary[]; metric: Metric }) {
  const router = useRouter();
  const oldestFirst = [...sessions].reverse();
  const isMixed = new Set(sessions.map(({ surface }) => surface)).size > 1;
  const hasOtherSets = sessions.some(({ sets }) => sets.length > 1);
  return (
    <>
      <div className={shared.split}>
        <HistoryChart
          sessions={oldestFirst}
          metric={metric}
          onSelect={(id) => router.push(`/workouts?activity=${id}`)}
        />
        <Latest sessions={oldestFirst} metric={metric} />
      </div>
      {(isMixed || hasOtherSets) && (
        <p className={styles.caution}>
          {isMixed && "These sessions mix surfaces, or some have none set. "}
          {hasOtherSets &&
            "Some include other sets, which are left out of the pace and heart rate."}
        </p>
      )}
      <h2>Session history</h2>
      <HistoryTable sessions={sessions} />
    </>
  );
}
