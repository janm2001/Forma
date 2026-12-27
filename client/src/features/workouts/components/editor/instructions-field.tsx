import type { UseFormRegister } from "react-hook-form";
import type { WorkoutFormValues } from "../../schemas/workout-form";
import { examples } from "../../utils/examples";
import styles from "./editor.module.css";

export function InstructionsField({
  register,
  onText,
}: {
  register: UseFormRegister<WorkoutFormValues>;
  onText: (text: string) => void;
}) {
  return (
    <>
      <label htmlFor="workout">Workout instructions</label>
      <div className={styles.entry}>
        <textarea
          {...register("rawText", { onChange: (event) => onText(event.target.value) })}
          id="workout"
          rows={2}
          maxLength={1500}
          spellCheck={false}
          placeholder="Try 45min easy"
        />
        <select
          value=""
          aria-label="Load example workout"
          onChange={(event) => onText(event.target.value)}
        >
          <option value="" disabled>
            Examples
          </option>
          {examples.map((example) => (
            <option key={example}>{example}</option>
          ))}
        </select>
      </div>
    </>
  );
}
