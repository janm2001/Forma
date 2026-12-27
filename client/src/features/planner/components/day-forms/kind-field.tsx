import type { DayKind } from "@forma/contracts";
import type { UseFormRegisterReturn } from "react-hook-form";
import { kindLabels } from "../../utils/titles";
import styles from "../planner.module.css";

/** What a workout counts as when the plan spreads easy days. */
export function KindField({
  registration,
  kind,
  isPart,
}: {
  registration: UseFormRegisterReturn;
  kind: DayKind;
  // One of the two workouts of a special block.
  isPart: boolean;
}) {
  function describe() {
    if (isPart && kind !== "block") return "This replaces both workouts of the special block.";
    if (kind === "rest") return "This removes every run of the day.";
    if (kind === "cross")
      return "Only the time counts, such as 45min easy. The sport comes from your plan.";
    return "This decides how many easy days should follow.";
  }
  return (
    <label className={styles.field}>
      Counts as
      <select {...registration}>
        {Object.entries(kindLabels)
          // A block is two workouts, so another day can only become one by swapping.
          .filter(([option]) => option !== "block" || isPart)
          .map(([option, label]) => (
            <option key={option} value={option}>
              {label}
            </option>
          ))}
      </select>
      <small>{describe()}</small>
    </label>
  );
}
