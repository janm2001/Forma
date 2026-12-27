import type { KeyboardEvent, PointerEvent } from "react";
import { clock, distance, heart, segmentName, segmentPace } from "../../utils/format";
import { type Part, readablePace, type WorkSpan } from "../../utils/rep-timeline";
import styles from "./charts.module.css";

/** The bars. A finger, a mouse or the arrow keys choose one. */
export function RepPlot({
  parts,
  totalS,
  height,
  work,
  active,
  onActive,
}: {
  parts: Part[];
  totalS: number;
  height: (paceSPerKm: number | null) => number;
  work: WorkSpan;
  active: number | null;
  onActive: (index: number | null) => void;
}) {
  const selected = active === null ? undefined : parts[active];
  const percent = (seconds: number) => `${(100 * seconds) / totalS}%`;

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const second = ((event.clientX - box.left) / box.width) * totalS;
    const index = parts.findIndex((part) => second < part.endS);
    onActive(index < 0 ? parts.length - 1 : index);
  }
  function step(event: KeyboardEvent) {
    const current = active ?? -1;
    const next = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: parts.length - 1,
    }[event.key];
    if (event.key === "Escape") onActive(null);
    if (next === undefined) return;
    event.preventDefault();
    onActive(Math.max(0, Math.min(parts.length - 1, next)));
  }

  return (
    <div
      className={styles.repPlot}
      role="slider"
      tabIndex={0}
      aria-label="Pace by lap"
      aria-valuemin={1}
      aria-valuemax={parts.length}
      aria-valuenow={(active ?? 0) + 1}
      aria-valuetext={
        selected
          ? `${segmentName(selected)}, ${readablePace(selected)}, ${distance(selected.distanceM)}, ${clock(selected.timerS)}, ${heart(selected.avgHrBpm)}`
          : "Use the arrow keys to read each lap"
      }
      onPointerMove={follow}
      onPointerDown={follow}
      onPointerLeave={(event) => event.pointerType === "mouse" && onActive(null)}
      onBlur={() => onActive(null)}
      onKeyDown={step}
    >
      {parts.map((part, i) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: recorded laps never reorder
          key={i}
          data-kind={part.kind}
          data-active={active === i}
          style={{ left: percent(part.startS), width: percent(part.endS - part.startS) }}
        >
          <i style={{ height: `${height(segmentPace(part))}%` }} />
        </span>
      ))}
      {work.paceSPerKm !== null && (
        <hr
          style={{
            bottom: `${height(work.paceSPerKm)}%`,
            left: percent(work.startS),
            width: percent(work.endS - work.startS),
          }}
        />
      )}
    </div>
  );
}
