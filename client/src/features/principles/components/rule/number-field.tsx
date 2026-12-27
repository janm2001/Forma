import { useId, useState } from "react";
import shared from "../principles.module.css";
import styles from "./rule.module.css";

/** A whole number. Anything else stays visible, is marked and counts as NaN, so it can't be saved. */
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
  const [typed, setTyped] = useState("");
  const hint = useId();
  const read = (input: string) => {
    if (!input.trim()) return null;
    const amount = /^\d+$/.test(input.trim()) ? Number(input) : Number.NaN;
    return amount >= min && amount <= max ? amount : Number.NaN;
  };
  // The value can also change without typing, such as when edits are discarded.
  const text = Object.is(read(typed), value) ? typed : String(value ?? "");
  const invalid = Number.isNaN(value);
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
          setTyped(event.target.value);
          onChange(read(event.target.value));
        }}
      />
      {suffix && <span>{suffix}</span>}
      {invalid && (
        <small id={hint} className={shared.warning}>
          {min} to {max}
        </small>
      )}
    </span>
  );
}
