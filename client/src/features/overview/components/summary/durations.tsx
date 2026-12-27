import type { Period } from "@forma/contracts";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { sportColor } from "../../utils/format";
import styles from "../overview.module.css";
import { DurationTooltip } from "./duration-tooltip";

const weekday = (date: string) =>
  new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short" });
const dayOfMonth = (date: string) => String(Number(date.slice(-2)));

export function Durations({ period, weekly }: { period: Period; weekly: boolean }) {
  return (
    <div className={styles.chart}>
      <ResponsiveContainer width="100%" height={145}>
        <BarChart
          data={period.days}
          title="Daily training time by sport"
          margin={{ left: 0, right: 4, top: 8 }}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            minTickGap={10}
            tickFormatter={weekly ? weekday : dayOfMonth}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={46}
            tickCount={4}
            tickFormatter={(seconds: number) => `${Math.round(seconds / 60)}m`}
          />
          <Tooltip
            cursor={{ fill: "var(--line)" }}
            isAnimationActive={false}
            filterNull={false}
            content={({ label, active }) =>
              active ? <DurationTooltip period={period} date={label} /> : null
            }
          />
          {period.sports.map(({ sport }, i) => (
            <Bar
              key={sport}
              name={sport}
              dataKey={`durationsS[${i}]`}
              stackId="duration"
              fill={sportColor(sport)}
              maxBarSize={32}
              isAnimationActive={false}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
