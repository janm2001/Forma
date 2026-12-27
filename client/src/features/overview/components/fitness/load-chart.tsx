import type { FitnessDay } from "@forma/contracts";
import type { ReactNode } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartMargin, dateAxis, valueAxis } from "../../utils/chart-axes";
import { type FitnessMetric, fitnessSeries } from "../../utils/fitness";

/** Fitness and fatigue as lines, and the load of each day as a bar. */
export function LoadChart({
  days,
  hidden,
  showDates,
  tooltip,
}: {
  days: FitnessDay[];
  hidden: FitnessMetric[];
  showDates: boolean;
  tooltip: (date: unknown) => ReactNode;
}) {
  const loadOnly = hidden.includes("fitness") && hidden.includes("fatigue");
  return (
    <ResponsiveContainer width="100%" height={230}>
      <ComposedChart
        title="Fitness and fatigue with daily load"
        data={days}
        syncId="wellness"
        margin={chartMargin}
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis {...dateAxis} hide={!showDates} />
        <YAxis {...valueAxis} hide={loadOnly} domain={[0, "auto"]} />
        <YAxis
          {...valueAxis}
          yAxisId="load"
          hide={!loadOnly}
          domain={[0, (max: number) => Math.max(1, max * (loadOnly ? 1 : 2))]}
        />
        <Tooltip
          filterNull={false}
          isAnimationActive={false}
          cursor={{ stroke: "var(--ink)" }}
          content={({ label, active }) => (active ? tooltip(label) : null)}
        />
        <Bar
          dataKey="load"
          yAxisId="load"
          hide={hidden.includes("load")}
          fill="var(--secondary)"
          opacity={0.55}
          isAnimationActive={false}
        />
        {fitnessSeries.slice(0, 2).map(({ key, color }) => (
          <Line
            key={key}
            dataKey={key}
            hide={hidden.includes(key)}
            stroke={color}
            strokeWidth={2.25}
            dot={false}
            isAnimationActive={false}
          />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
