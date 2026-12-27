import type { CSSProperties } from "react";
import { clock, distance, heart, segmentName } from "../../utils/format";
import { type Part, readablePace } from "../../utils/rep-timeline";
import styles from "./charts.module.css";

export function RepTooltip({ part, at }: { part: Part; at: number }) {
  return (
    <div
      className={`${styles.tooltip} ${styles.repTooltip}`}
      style={{ "--at": at } as CSSProperties}
    >
      <span>{segmentName(part)}</span>
      <strong>{readablePace(part)}</strong>
      <span>
        {distance(part.distanceM)} · {clock(part.timerS)} · {heart(part.avgHrBpm)}
      </span>
    </div>
  );
}
