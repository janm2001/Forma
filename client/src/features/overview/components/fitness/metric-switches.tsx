import type { FitnessDay } from "@forma/contracts";
import { type FitnessMetric, fitnessSeries } from "../../utils/fitness";
import { number } from "../../utils/format";
import styles from "./fitness.module.css";

/** The latest values. Each one shows or hides its line. */
export function MetricSwitches({
  latest,
  hidden,
  onChange,
}: {
  latest: FitnessDay;
  hidden: FitnessMetric[];
  onChange: (hidden: FitnessMetric[]) => void;
}) {
  return (
    <div className={styles.metrics}>
      {fitnessSeries.map(({ key, label, color }) => {
        const visible = !hidden.includes(key);
        return (
          <button
            type="button"
            key={key}
            aria-pressed={visible}
            style={{ color: visible ? color : "var(--muted)" }}
            onClick={() => onChange(visible ? [...hidden, key] : hidden.filter((k) => k !== key))}
          >
            <span>
              {visible ? "✓" : "+"} {label}
            </span>
            <strong>{number(latest[key], 1)}</strong>
          </button>
        );
      })}
    </div>
  );
}
