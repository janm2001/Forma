import { useFormContext } from "react-hook-form";
import type { PlanFormValues } from "../../schemas/plan-form";
import styles from "../planner.module.css";

export function DateField({
  name,
  label = "Date",
}: {
  name: "startsOn" | "goal.localDate" | `others.${number}.localDate`;
  label?: string;
}) {
  const { register } = useFormContext<PlanFormValues>();
  return (
    <label className={styles.field}>
      {label}
      <input {...register(name)} type="date" required />
    </label>
  );
}
