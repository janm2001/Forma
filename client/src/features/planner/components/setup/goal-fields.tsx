import { plannedRaceSchema } from "@forma/contracts";
import { useFormContext } from "react-hook-form";
import { raceLabels } from "@/features/principles";
import { TimeField } from "@/features/settings";
import type { PlanFormValues } from "../../schemas/plan-form";
import styles from "../planner.module.css";
import { DateField } from "./date-field";
import { NameField } from "./name-field";

export function GoalFields() {
  const { register } = useFormContext<PlanFormValues>();
  return (
    <fieldset>
      <legend>A race</legend>
      <p>The race everything is planned for.</p>
      <div className={styles.fields}>
        <NameField name="goal.name" />
        <label className={styles.field}>
          Distance
          <select {...register("goal.race")}>
            {plannedRaceSchema.options.map((option) => (
              <option key={option} value={option}>
                {raceLabels[option]}
              </option>
            ))}
          </select>
        </label>
        <DateField name="goal.localDate" />
        <TimeField name="goalTime" label="Goal time" required />
      </div>
    </fieldset>
  );
}
