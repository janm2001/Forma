import { useId, useState } from "react";
import styles from "./principles.module.css";

/** A whole number. Anything else stays visible, is marked and counts as not set. */
export function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  suffix,
}: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  min: number;
  max: number;
  suffix?: string;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const hint = useId();
  const read = (input: string) => {
    const amount = /^\d+$/.test(input.trim()) ? Number(input) : null;
    return amount !== null && amount >= min && amount <= max ? amount : null;
  };
  const invalid = !!text.trim() && read(text) === null;
  return (
    <span className={styles.number}>
      <input
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        aria-invalid={invalid}
        aria-describedby={invalid ? hint : undefined}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          onChange(read(event.target.value));
        }}
      />
      {suffix && <span>{suffix}</span>}
      {invalid && (
        <small id={hint} className={styles.warning}>
          {min} to {max}
        </small>
      )}
    </span>
  );
}
