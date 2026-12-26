import type { ActivitySummary } from "@forma/contracts";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { clock, day, effort, heart, isPartial, mainSet, pace } from "./format";
import styles from "./library.module.css";

export type Metric = "pace" | "heart" | "effort";
export const metrics = {
  pace: {
    label: "Pace",
    latest: "Latest rep pace",
    read: (a: ActivitySummary) => mainSet(a)?.work.paceSPerKm ?? null,
    format: pace,
  },
  heart: {
    label: "Heart rate",
    latest: "Latest work heart rate",
    read: (a: ActivitySummary) => mainSet(a)?.work.avgHrBpm ?? null,
    format: heart,
  },
  effort: {
    label: "Effort",
    latest: "Latest effort",
    read: (a: ActivitySummary) => a.rpe,
    format: effort,
  },
};
const dayMs = 86400000;

function ticks(values: number[], metric: Metric) {
  if (metric === "effort") return [2, 4, 6, 8, 10];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const steps = [1, 2, 5, 10, 15, 30, 60, 120];
  const step = steps.find((s) => (high - low) / s <= 4) ?? 300;
  const first = Math.floor(low / step) * step;
  const result = [];
  for (let value = first; value < high + step; value += step) result.push(value);
  if (result.length < 3) result.unshift(first - step);
  return result;
}

/** Expects sessions oldest first. */
export function HistoryChart({
  sessions,
  metric,
  selected,
  onSelect,
}: {
  sessions: ActivitySummary[];
  metric: Metric;
  selected?: string;
  onSelect: (id: string) => void;
}) {
  const { read, format, label } = metrics[metric];
  const points = sessions.map((session) => ({
    id: session.id,
    time: Date.parse(session.startedAt),
    value: read(session),
    session,
  }));
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  if (!values.length)
    return <p className={styles.empty}>No {label.toLowerCase()} recorded for these sessions.</p>;
  const yTicks = ticks(values, metric);
  const times = points.map((point) => point.time);
  const first = Math.min(...times);
  const last = Math.max(...times);
  const pad = Math.max(dayMs, (last - first) * 0.03);
  return (
    <div className={styles.chart}>
      <ResponsiveContainer width="100%" height={230}>
        <LineChart
          title={`${label} by session date`}
          data={points}
          margin={{ left: 0, right: 18, top: 12, bottom: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="time"
            type="number"
            domain={[first - pad, last + pad]}
            ticks={times}
            tickFormatter={(time: number) => day(new Date(time).toISOString())}
            tickLine={false}
            axisLine={false}
            minTickGap={18}
          />
          <YAxis
            // Faster is higher, as in the design kit.
            reversed={metric === "pace"}
            domain={[yTicks[0] ?? 0, yTicks.at(-1) ?? 1]}
            ticks={yTicks}
            tickFormatter={(value: number) => (metric === "pace" ? clock(value) : String(value))}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            isAnimationActive={false}
            filterNull={false}
            cursor={{ stroke: "var(--secondary)" }}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as (typeof points)[number] | undefined;
              const main = point && mainSet(point.session);
              if (!active || !point || !main) return null;
              return (
                <div className={styles.tooltip} role="status">
                  <strong>{day(point.session.localDate, true)}</strong>
                  <span>
                    {label} {format(point.value)}
                  </span>
                  <span>
                    {main.label}
                    {isPartial(point.session) &&
                      ` · ${main.completedReps}/${main.plannedReps} reps`}
                  </span>
                </div>
              );
            }}
          />
          <Line
            dataKey="value"
            type="linear"
            stroke="var(--plot)"
            strokeWidth={2.25}
            connectNulls={false}
            isAnimationActive={false}
            activeDot={false}
            dot={({ cx, cy, payload }) => {
              const point = payload as (typeof points)[number];
              if (point.value === null || cx == null || cy == null) return <g key={point.id} />;
              return (
                // The session rows below offer the same action to keyboard users.
                // biome-ignore lint/a11y/noStaticElementInteractions: duplicates the row link
                <g key={point.id} onClick={() => onSelect(point.id)} className={styles.dot}>
                  <circle cx={cx} cy={cy} r={16} fill="transparent" />
                  <circle
                    cx={cx}
                    cy={cy}
                    r={point.id === selected ? 7 : 5}
                    fill={isPartial(point.session) ? "var(--canvas)" : "var(--plot)"}
                    stroke="var(--plot)"
                    strokeWidth={2}
                  />
                </g>
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
