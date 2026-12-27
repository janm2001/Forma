import type { InputHTMLAttributes } from "react";
import { useController } from "react-hook-form";
import styles from "./settings.module.css";

/** A short typed value of the form around it. It says what is wrong while typing. */
export function TextField({
  name,
  label,
  ...input
}: { name: string; label: string } & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  "inputMode" | "maxLength" | "placeholder" | "required"
>) {
  const { field, fieldState } = useController<Record<string, string>>({ name });
  const wrong = field.value.trim() ? fieldState.error : undefined;
  return (
    <label className={styles.field}>
      {label}
      <input {...field} {...input} autoComplete="off" aria-invalid={!!wrong} />
      {wrong && <small className={styles.warning}>{wrong.message}</small>}
    </label>
  );
}
