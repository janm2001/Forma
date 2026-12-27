import type { FitnessDay } from "@forma/contracts";
import { useState } from "react";
import { type FitnessMetric, fitnessSeries } from "../../utils/fitness";
import { shortDate } from "../../utils/format";
import styles from "../overview.module.css";
import { FitnessTooltip } from "./fitness-tooltip";
import { FormChart } from "./form-chart";
import { LoadChart } from "./load-chart";
import { MetricSwitches } from "./metric-switches";

export function FitnessChart({ days }: { days: FitnessDay[] }) {
  const [hidden, setHidden] = useState<FitnessMetric[]>([]);
  const latest = days.at(-1);
  const first = days[0];
  if (!first || !latest || !days.some((day) => fitnessSeries.some(({ key }) => day[key] !== null)))
    return <p>No wellness data available for these dates.</p>;
  const showLoad = fitnessSeries.some(({ key }) => key !== "form" && !hidden.includes(key));
  const showForm = !hidden.includes("form");
  const hasOwnLoad = days.some(
    ({ fitnessLoad, load }) => fitnessLoad !== null && fitnessLoad !== load,
  );
  const hasGaps = days.some((day) => fitnessSeries.some(({ key }) => day[key] === null));
  const tooltip = (date: unknown) => (
    <FitnessTooltip
      day={days.find((day) => day.date === date)}
      hidden={hidden}
      hasOwnLoad={hasOwnLoad}
    />
  );
  return (
    <>
      <MetricSwitches latest={latest} hidden={hidden} onChange={setHidden} />
      <div className={styles.chart}>
        {showLoad && (
          <LoadChart days={days} hidden={hidden} showDates={!showForm} tooltip={tooltip} />
        )}
        {/* One tooltip is enough for both charts. */}
        {showForm && <FormChart days={days} tooltip={showLoad ? () => null : tooltip} />}
        {!showLoad && !showForm && <p>Select a metric to show it on the chart.</p>}
      </div>
      <p className={styles.note}>
        {shortDate(first.date)} – {shortDate(latest.date)} · Tap or use the arrow keys to inspect a
        day.
      </p>
      {hasOwnLoad && (
        <p className={styles.note}>
          Bars show fatigue load (ATL). The tooltip also shows fitness load (CTL).
        </p>
      )}
      {hasGaps && <p className={styles.note}>Gaps indicate missing Intervals.icu values.</p>}
    </>
  );
}
