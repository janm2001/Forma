import type { RuleFor, Training } from "@forma/contracts";
import { listLabels } from "../../utils/labels";
import shared from "../principles.module.css";
import styles from "./rule.module.css";

/** The kind of training that a list of workouts is for. */
export function WorkoutListField({
  rule,
  onChange,
}: {
  rule: RuleFor<"workouts">;
  onChange: (rule: RuleFor<"workouts">) => void;
}) {
  return (
    <label className={styles.subject}>
      <span className={shared.mono}>Workouts for</span>
      <select
        value={rule.training}
        onChange={(event) => onChange({ ...rule, training: event.target.value as Training })}
      >
        {Object.entries(listLabels).map(([key, label]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
