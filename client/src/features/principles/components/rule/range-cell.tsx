import { NumberField } from "./number-field";
import styles from "./rule.module.css";

type Range = [first: number | null, last: number | null];

/** Two numbers that belong together, such as the first and the last week of a phase. */
export function RangeCell({
  labels,
  separator,
  value: [first, last],
  onChange,
  min,
  max,
  suffix,
}: {
  labels: [first: string, last: string];
  separator: string;
  value: Range;
  onChange: (value: Range) => void;
  min: number;
  max: number;
  suffix?: string;
}) {
  return (
    <span className={styles.ramp}>
      <NumberField
        label={labels[0]}
        min={min}
        max={max}
        value={first}
        onChange={(value) => onChange([value, last])}
      />
      <span aria-hidden="true">{separator}</span>
      <NumberField
        label={labels[1]}
        suffix={suffix}
        min={min}
        max={max}
        value={last}
        onChange={(value) => onChange([first, value])}
      />
    </span>
  );
}
