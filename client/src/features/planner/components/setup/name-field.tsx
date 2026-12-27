import { useFormContext } from "react-hook-form";
import type { PlanFormValues } from "../../schemas/plan-form";
import styles from "../planner.module.css";

export function NameField({ name }: { name: "goal.name" | `others.${number}.name` }) {
  const { register } = useFormContext<PlanFormValues>();
  return (
    <label className={styles.field}>
      Name
      <input {...register(name)} required maxLength={60} />
    </label>
  );
}
