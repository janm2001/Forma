import type { Segment } from "@forma/contracts";
import { clock, distance, pace, segmentName, segmentPace } from "../../utils/format";
import shared from "../library.module.css";
import styles from "./activity-editor.module.css";

export function Laps({ segments, reps }: { segments: Segment[]; reps: number }) {
  return (
    <details className={styles.lapDetails}>
      <summary>{reps ? `Show ${reps} reps` : `Show ${segments.length} laps`}</summary>
      <table className={`${shared.table} ${styles.laps}`}>
        <thead>
          <tr>
            <th>Part</th>
            <th>Distance</th>
            <th>Time</th>
            <th>Pace</th>
            <th>HR</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((segment, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: recorded laps never reorder
            <tr key={i} data-kind={segment.kind}>
              <th scope="row">
                {segmentName(segment)} {segment.kind === "lap" && i + 1}
              </th>
              <td>{distance(segment.distanceM)}</td>
              <td>{clock(segment.timerS)}</td>
              <td>{pace(segmentPace(segment))}</td>
              <td>{segment.avgHrBpm ? Math.round(segment.avgHrBpm) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
