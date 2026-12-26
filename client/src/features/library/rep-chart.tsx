import type { ActivitySummary, Segment } from "@forma/contracts";
import { type CSSProperties, type PointerEvent, useState } from "react";
import { clock, distance, heart, pace, segmentName, segmentPace } from "./format";
import styles from "./library.module.css";

type Part = Segment & { startS: number; endS: number };

function timeline(segments: Segment[]): Part[] {
  let startS = 0;
  return segments.map((segment) => {
    const endS = startS + (segment.timerS ?? 0);
    const part = { ...segment, startS, endS };
    startS = endS;
    return part;
  });
}

/** Paces from fastest to slowest, so the bars use the full height for the running parts. */
function paceScale(parts: Part[]) {
  const running = parts.flatMap((part) => {
    const value = segmentPace(part);
    // Recoveries and a lap button pressed twice would flatten the reps.
    const counts = part.kind !== "recovery" && part.endS - part.startS >= 10;
    return value !== null && counts ? [value] : [];
  });
  if (!running.length) return null;
  const fastest = Math.min(...running);
  const slowest = Math.min(Math.max(...running, fastest + 20), fastest + 180);
  const step = [10, 15, 30, 60].find((s) => (slowest - fastest) / s <= 4) ?? 60;
  const top = fastest - step / 3;
  const bottom = slowest + step / 2;
  const ticks = [];
  for (let value = Math.ceil(top / step) * step; value < bottom; value += step) ticks.push(value);
  const height = (value: number | null) =>
    value === null ? 0 : Math.max(2, Math.min(100, (100 * (bottom - value)) / (bottom - top)));
  return { ticks, height };
}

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
  const { height, ticks } = scale;
  const percent = (seconds: number) => `${(100 * seconds) / totalS}%`;

  function follow(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const second = ((event.clientX - box.left) / box.width) * totalS;
    const index = parts.findIndex((part) => second < part.endS);
    setActive(index < 0 ? parts.length - 1 : index);
  }
  const selected = active === null ? undefined : parts[active];
  const readable = (part: Part) => {
    const value = segmentPace(part);
    return value === null ? "Walking or standing" : pace(value);
  };
  const average = main.work.paceSPerKm;
  const workStartS = parts.find((part) => part.kind === "work")?.startS ?? 0;
  const workEndS = parts.findLast((part) => part.kind === "work")?.endS ?? totalS;
  const labels = [
    { label: "Warm-up", seconds: workStartS },
    { label: activity.sets.map((set) => set.label).join(" + "), seconds: workEndS - workStartS },
    { label: "Cool-down", seconds: totalS - workEndS },
  ].filter(({ seconds }) => seconds > 0);

  return (
    <div className={styles.repChart}>
      <div className={styles.repAxis} aria-hidden="true">
        {ticks.map((tick) => (
          <span key={tick} style={{ bottom: `${height(tick)}%` }}>
            <b>{clock(tick)}</b>
          </span>
        ))}
      </div>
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
            ? `${segmentName(selected)}, ${readable(selected)}, ${distance(selected.distanceM)}, ${clock(selected.timerS)}, ${heart(selected.avgHrBpm)}`
            : "Use the arrow keys to read each lap"
        }
        onPointerMove={follow}
        onPointerDown={follow}
        onPointerLeave={(event) => event.pointerType === "mouse" && setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(event) => {
          const current = active ?? -1;
          const next = {
            ArrowRight: current + 1,
            ArrowLeft: current - 1,
            Home: 0,
            End: parts.length - 1,
          }[event.key];
          if (event.key === "Escape") setActive(null);
          if (next === undefined) return;
          event.preventDefault();
          setActive(Math.max(0, Math.min(parts.length - 1, next)));
        }}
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
        {average !== null && (
          <hr
            style={{
              bottom: `${height(average)}%`,
              left: percent(workStartS),
              width: percent(workEndS - workStartS),
            }}
          />
        )}
      </div>
      {selected && (
        <div
          className={`${styles.tooltip} ${styles.repTooltip}`}
          style={{ "--at": (selected.startS + selected.endS) / 2 / totalS } as CSSProperties}
        >
          <span>{segmentName(selected)}</span>
          <strong>{readable(selected)}</strong>
          <span>
            {distance(selected.distanceM)} · {clock(selected.timerS)} · {heart(selected.avgHrBpm)}
          </span>
        </div>
      )}
      <div className={styles.repLabels} aria-hidden="true">
        {labels.map(({ label, seconds }) => (
          <span key={label} style={{ flexGrow: seconds }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
