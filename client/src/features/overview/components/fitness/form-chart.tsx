import type { FitnessDay } from "@forma/contracts";
import type { ReactNode } from "react";
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { chartMargin, dateAxis, valueAxis } from "../../utils/chart-axes";

export function FormChart({
  days,
  tooltip,
}: {
  days: FitnessDay[];
  tooltip: (date: unknown) => ReactNode;
}) {
  return (
    <ResponsiveContainer width="100%" height={150}>
      <ComposedChart
        title="Form relative to zero"
        data={days}
        syncId="wellness"
        margin={chartMargin}
      >
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis {...dateAxis} />
        <YAxis
          {...valueAxis}
          domain={[
            (min: number) => Math.min(-1, Math.floor(min)),
            (max: number) => Math.max(1, Math.ceil(max)),
          ]}
        />
        <ReferenceLine y={0} stroke="var(--muted)" strokeWidth={1.5} />
        <Tooltip
          filterNull={false}
          isAnimationActive={false}
          cursor={{ stroke: "var(--ink)" }}
          content={({ label, active }) => (active ? tooltip(label) : null)}
        />
        <Line
          dataKey="form"
          stroke="var(--green)"
          strokeWidth={2.25}
          dot={false}
          isAnimationActive={false}
        />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
