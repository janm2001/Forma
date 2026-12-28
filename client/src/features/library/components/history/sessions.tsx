import type { ActivitySummary } from "@forma/contracts";
import { useRouter } from "next/navigation";
import type { Metric } from "../../utils/metrics";
import { HistoryChart } from "../charts/history-chart";
import shared from "../library.module.css";
import { HistoryTable } from "./history-table";
import { Latest } from "./latest";

/** The same sessions as a chart, as the latest value and as a table. */
export function Sessions({ sessions, metric }: { sessions: ActivitySummary[]; metric: Metric }) {
  const router = useRouter();
  const oldestFirst = [...sessions].reverse();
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
      <h2>Session history</h2>
      <HistoryTable sessions={sessions} />
    </>
  );
}
