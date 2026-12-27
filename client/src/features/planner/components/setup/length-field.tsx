import { useController } from "react-hook-form";
import type { PlanFormValues } from "../../schemas/plan-form";
import styles from "../planner.module.css";

/** The distance or the time of a B or C race. */
export function LengthField({ name }: { name: `others.${number}.length` }) {
  const { field, fieldState } = useController<PlanFormValues, typeof name>({ name });
  const wrong = field.value.trim() ? fieldState.error : undefined;
  return (
    <label className={styles.field}>
      Distance or time
      <input
        {...field}
        required
        list="race-lengths"
        placeholder="800 m or 1 h"
        autoComplete="off"
        maxLength={20}
        aria-invalid={!!wrong}
      />
      {wrong && <small className={styles.warning}>{wrong.message}</small>}
    </label>
  );
}
