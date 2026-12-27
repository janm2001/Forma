import { type Control, useController } from "react-hook-form";
import type { WorkoutFormValues } from "../../schemas/workout-form";
import shared from "../workouts.module.css";
import styles from "./editor.module.css";

/** The name of the workout. It follows the text until another one is typed. */
export function NameField({
  control,
  name,
}: {
  control: Control<WorkoutFormValues>;
  // The typed name, or else the suggested one.
  name: string;
}) {
  const { field, fieldState } = useController({ control, name: "name" });
  return (
    <>
      <div className={shared.row}>
        <label htmlFor="name">Workout name</label>
        <button type="button" disabled={field.value === null} onClick={() => field.onChange(null)}>
          ↻ Use suggestion
        </button>
      </div>
      <input
        {...field}
        id="name"
        className={styles.name}
        value={name}
        required
        maxLength={120}
        aria-invalid={fieldState.invalid}
      />
      {fieldState.invalid && <p className={shared.hint}>Enter a workout name to review.</p>}
    </>
  );
}
