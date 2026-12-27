import { plannedRaceSchema } from "@forma/contracts";
import type { UseFormReturn } from "react-hook-form";
import { paceLabels } from "@/shared/utils/race-time";
import type { BlockFormValues } from "../../schemas/block-form";
import shared from "../blocks.module.css";
import styles from "./form.module.css";

const texts = [
  { name: "name", label: "Race name", type: "text", maxLength: 120 },
  { name: "raceOn", label: "Race day", type: "date" },
  { name: "startsOn", label: "First day of the block", type: "date" },
  { name: "time", label: "Time", type: "text", maxLength: 8, placeholder: "m:ss" },
] as const;

/** The race of a block and its dates. */
export function BlockFields({
  form: {
    register,
    formState: { errors },
  },
}: {
  // The form saves other values than the ones that are typed.
  form: UseFormReturn<BlockFormValues, unknown, unknown>;
}) {
  return (
    <div className={styles.fields}>
      {texts.map(({ name, label, ...input }) => (
        <label key={name}>
          {label}
          <input {...register(name)} {...input} autoComplete="off" aria-invalid={!!errors[name]} />
          {errors[name] && <small className={shared.warning}>{errors[name].message}</small>}
        </label>
      ))}
      <label>
        Distance
        <select {...register("race")}>
          {plannedRaceSchema.options.map((race) => (
            <option key={race} value={race}>
              {paceLabels[race]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
