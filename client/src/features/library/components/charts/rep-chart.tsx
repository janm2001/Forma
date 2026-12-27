import type { ActivitySummary, Segment } from "@forma/contracts";
import { useState } from "react";
import { clock } from "../../utils/format";
import { paceScale, timeline } from "../../utils/rep-timeline";
import styles from "./charts.module.css";
import { RepLabels } from "./rep-labels";
import { RepPlot } from "./rep-plot";
import { RepTooltip } from "./rep-tooltip";

/** One bar per lap. The width is its time, and the height its pace. */
export function RepChart({
  activity,
  main,
  segments,
}: {
  activity: ActivitySummary;
  main: ActivitySummary["sets"][number];
  segments: Segment[];
}) {
  const [active, setActive] = useState<number | null>(null);
  const parts = timeline(segments);
  const totalS = parts.at(-1)?.endS ?? 0;
  const scale = paceScale(parts);
  if (!scale || !totalS) return null;
  const work = {
    startS: parts.find(({ kind }) => kind === "work")?.startS ?? 0,
    endS: parts.findLast(({ kind }) => kind === "work")?.endS ?? totalS,
    paceSPerKm: main.work.paceSPerKm,
  };
  const selected = active === null ? undefined : parts[active];
  return (
    <div className={styles.repChart}>
      <div className={styles.repAxis} aria-hidden="true">
        {scale.ticks.map((tick) => (
          <span key={tick} style={{ bottom: `${scale.height(tick)}%` }}>
            <b>{clock(tick)}</b>
          </span>
        ))}
      </div>
      <RepPlot
        parts={parts}
        totalS={totalS}
        height={scale.height}
        work={work}
        active={active}
        onActive={setActive}
      />
      {selected && (
        <RepTooltip part={selected} at={(selected.startS + selected.endS) / 2 / totalS} />
      )}
      <RepLabels activity={activity} work={work} totalS={totalS} />
    </div>
  );
}
