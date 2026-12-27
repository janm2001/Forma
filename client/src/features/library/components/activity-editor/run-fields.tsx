import { type ActivitySummary, intentSchema, ratingSchema, surfaceSchema } from "@forma/contracts";
import { type UseFormReturn, useWatch } from "react-hook-form";
import type { RunFormValues } from "../../schemas/run-form";
import { intentLabels, ratingLabels, surfaceLabels } from "../../utils/format";
import shared from "../library.module.css";
import styles from "./activity-editor.module.css";
import { TreadmillHint } from "./treadmill-hint";

const efforts = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
/** The first option of these lists stands for no value. */
const optional = { setValueAs: (value: string | null) => value || null };

export function RunFields({
  form: {
    register,
    control,
    formState: { errors },
  },
  activity,
}: {
  // The form saves other values than the ones that are typed.
  form: UseFormReturn<RunFormValues, unknown, unknown>;
  activity: ActivitySummary;
}) {
  const surface = useWatch({ control, name: "surface" });
  return (
    <div className={styles.fields}>
      <label>
        Name
        <input
          {...register("name")}
          className={shared.control}
          maxLength={200}
          aria-invalid={!!errors.name}
        />
      </label>
      <label>
        Intended effort
        <select {...register("intent", optional)}>
          <option value="">Needs review</option>
          {intentSchema.options.map((key) => (
            <option key={key} value={key}>
              {intentLabels[key]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Surface
        <select {...register("surface", optional)}>
          <option value="">Not set</option>
          {surfaceSchema.options.map((key) => (
            <option key={key} value={key}>
              {surfaceLabels[key]}
            </option>
          ))}
        </select>
      </label>
      <label>
        RPE
        <select {...register("rpe", { setValueAs: (value) => Number(value) || null })}>
          <option value="">Not set</option>
          {efforts.map((value) => (
            <option key={value} value={value}>
              {value}/10
            </option>
          ))}
        </select>
      </label>
      <label>
        How it went
        <select {...register("rating", optional)}>
          <option value="">Not rated</option>
          {ratingSchema.options.map((key) => (
            <option key={key} value={key}>
              {ratingLabels[key]}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.notes}>
        Notes
        <textarea {...register("notes")} className={shared.control} rows={2} maxLength={4000} />
        {surface === "treadmill" && <TreadmillHint activity={activity} />}
      </label>
    </div>
  );
}
