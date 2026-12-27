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
import { clock, day } from "../../utils/format";
import { dayMs, type HistoryPoint, type Metric, metrics, ticks } from "../../utils/metrics";
import shared from "../library.module.css";
import styles from "./charts.module.css";
import { HistoryDot } from "./history-dot";
import { HistoryTooltip } from "./history-tooltip";

/** Expects sessions oldest first. */
export function HistoryChart({
  sessions,
  metric,
  onSelect,
}: {
  sessions: ActivitySummary[];
  metric: Metric;
  onSelect: (id: string) => void;
}) {
  const { read, label } = metrics[metric];
  const points: HistoryPoint[] = sessions.map((session) => ({
    id: session.id,
    time: Date.parse(session.startedAt),
    value: read(session),
    session,
  }));
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]));
  if (!values.length)
    return <p className={shared.empty}>No {label.toLowerCase()} recorded for these sessions.</p>;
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
              const point = payload?.[0]?.payload as HistoryPoint | undefined;
              return active && point ? <HistoryTooltip point={point} metric={metric} /> : null;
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
              const point = payload as HistoryPoint;
              return (
                <HistoryDot key={point.id} point={point} cx={cx} cy={cy} onSelect={onSelect} />
              );
            }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
