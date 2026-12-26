import type { FitnessDay } from "@forma/contracts";
import { useState } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { number, shortDate } from "./format";
import styles from "./overview.module.css";

const series = [
  { key: "fitness", label: "Fitness", color: "var(--blue)" },
  { key: "fatigue", label: "Fatigue", color: "var(--purple)" },
  { key: "form", label: "Form", color: "var(--green)" },
  { key: "load", label: "Load", color: "var(--secondary)" },
] as const;
type Metric = (typeof series)[number]["key"];

const axis = { tickLine: false, axisLine: false, width: 38, tickCount: 4 };
const margin = { left: 0, right: 10, top: 10, bottom: 0 };
const timeAxis = {
  dataKey: "date",
  scale: "band",
  tickLine: false,
  axisLine: false,
  minTickGap: 25,
  tickFormatter: shortDate,
} as const;

export function FitnessChart({ days }: { days: FitnessDay[] }) {
  const [hidden, setHidden] = useState<Metric[]>([]);
  const latest = days.at(-1);
  const first = days[0];
  if (!first || !latest || !days.some((day) => series.some((s) => day[s.key] !== null)))
    return <p>No wellness data available for these dates.</p>;
  const showTop = series.some((s) => s.key !== "form" && !hidden.includes(s.key));
  const loadOnly = hidden.includes("fitness") && hidden.includes("fatigue");
  const showForm = !hidden.includes("form");
  const differs = days.some((d) => d.fitnessLoad !== null && d.fitnessLoad !== d.load);
  function details(label: unknown) {
    const day = days.find((day) => day.date === label);
    if (!day) return null;
    return (
      <div className={styles.tooltip} role="status">
        <strong>{shortDate(day.date)}</strong>
        {series.map(
          (s) =>
            !hidden.includes(s.key) && (
              <div key={s.key} className={styles.row}>
                <span>{s.label}</span>
                <b>{number(day[s.key], 6)}</b>
              </div>
            ),
        )}
        {differs && !hidden.includes("load") && (
          <div className={styles.row}>
            CTL load <b>{number(day.fitnessLoad, 6)}</b>
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <div className={styles.metrics}>
        {series.map(({ key, label, color }) => {
          const visible = !hidden.includes(key);
          return (
            <button
              type="button"
              key={key}
              aria-pressed={visible}
              style={{ color: visible ? color : "var(--muted)" }}
              onClick={() =>
                setHidden(visible ? [...hidden, key] : hidden.filter((k) => k !== key))
              }
            >
              <span>
                {visible ? "✓" : "+"} {label}
              </span>
              <strong>{number(latest[key], 1)}</strong>
            </button>
          );
        })}
      </div>
      <div className={styles.chart}>
        {showTop && (
          <ResponsiveContainer width="100%" height={230}>
            <ComposedChart
              title="Fitness and fatigue with daily load"
              data={days}
              syncId="wellness"
              margin={margin}
            >
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis {...timeAxis} hide={showForm} />
              <YAxis {...axis} hide={loadOnly} domain={[0, "auto"]} />
              <YAxis
                {...axis}
                yAxisId="load"
                hide={!loadOnly}
                domain={[0, (max: number) => Math.max(1, max * (loadOnly ? 1 : 2))]}
              />
              <Tooltip
                filterNull={false}
                isAnimationActive={false}
                cursor={{ stroke: "var(--ink)" }}
                content={({ label, active }) => (active ? details(label) : null)}
              />
              <Bar
                dataKey="load"
                yAxisId="load"
                hide={hidden.includes("load")}
                fill="var(--secondary)"
                opacity={0.55}
                isAnimationActive={false}
              />
              {series.slice(0, 2).map((s) => (
                <Line
                  key={s.key}
                  dataKey={s.key}
                  hide={hidden.includes(s.key)}
                  stroke={s.color}
                  strokeWidth={2.25}
                  dot={false}
                  isAnimationActive={false}
                />
              ))}
            </ComposedChart>
          </ResponsiveContainer>
        )}
        {showForm && (
          <ResponsiveContainer width="100%" height={150}>
            <ComposedChart
              title="Form relative to zero"
              data={days}
              syncId="wellness"
              margin={margin}
            >
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis {...timeAxis} />
              <YAxis
                {...axis}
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
                content={({ label, active }) => (!showTop && active ? details(label) : null)}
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
        )}
        {!showTop && !showForm && <p>Select a metric to show it on the chart.</p>}
      </div>
      <p className={styles.note}>
        {shortDate(first.date)} – {shortDate(latest.date)} · Tap or use the arrow keys to inspect a
        day.
      </p>
      {differs && (
        <p className={styles.note}>
          Bars show fatigue load (ATL). The tooltip also shows fitness load (CTL).
        </p>
      )}
      {days.some((d) => series.some((s) => d[s.key] === null)) && (
        <p className={styles.note}>Gaps indicate missing Intervals.icu values.</p>
      )}
    </>
  );
}
