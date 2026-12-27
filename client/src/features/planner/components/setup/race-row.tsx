import { useFormContext } from "react-hook-form";
import type { PlanFormValues } from "../../schemas/plan-form";
import styles from "../planner.module.css";
import { DateField } from "./date-field";
import { LengthField } from "./length-field";
import { NameField } from "./name-field";

/** One B or C race. */
export function RaceRow({ index, onRemove }: { index: number; onRemove: () => void }) {
  const { register, watch } = useFormContext<PlanFormValues>();
  return (
    <div className={styles.fields}>
      <NameField name={`others.${index}.name`} />
      <LengthField name={`others.${index}.length`} />
      <DateField name={`others.${index}.localDate`} />
      <label className={styles.field}>
        Importance
        <select {...register(`others.${index}.priority`)}>
          <option value="B">B race</option>
          <option value="C">C race</option>
        </select>
      </label>
      <button
        type="button"
        className={styles.quiet}
        aria-label={`Remove ${watch(`others.${index}.name`) || "race"}`}
        onClick={onRemove}
      >
        Remove
      </button>
    </div>
  );
}
