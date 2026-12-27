import type { PlanOption } from "@forma/contracts";
import styles from "../planner.module.css";

/** Workouts that fit the plan. Picking one fills in the form. */
export function WorkoutPicker({
  options,
  onPick,
}: {
  options: PlanOption[];
  onPick: (option: PlanOption) => void;
}) {
  const groups = [...new Set(options.map(({ group }) => group))];
  return (
    <label className={styles.field}>
      Pick a workout
      <select
        value=""
        onChange={(event) => {
          const option = options.find(({ title }) => title === event.target.value);
          if (option) onPick(option);
        }}
      >
        <option value="" disabled>
          Choose from the list
        </option>
        {groups.map((group) => (
          <optgroup key={group} label={group}>
            {options
              .filter((option) => option.group === group)
              .map(({ title }) => (
                <option key={title}>{title}</option>
              ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
}
