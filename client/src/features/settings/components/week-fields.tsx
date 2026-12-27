"use client";

import { crossSportSchema } from "@forma/contracts";
import type { ReactNode } from "react";
import { useFormContext } from "react-hook-form";
import type { WeeksValues } from "../schemas/weeks";
import { sportLabels } from "../utils/cross-training";
import styles from "./settings.module.css";
import { TextField } from "./text-field";

/** Weekly kilometres and cross-training. The form around it keeps them as `weeks`. */
export function WeekFields({ children }: { children?: ReactNode }) {
  const { register, watch } = useFormContext<{ weeks: WeeksValues }>();
  const daysPerWeek = watch("weeks.crossTraining.daysPerWeek");
  return (
    <>
      <div className={styles.fields}>
        <TextField name="weeks.currentWeekKm" label="Km a week now" inputMode="numeric" required />
        <TextField name="weeks.highestWeekKm" label="Most km a week" inputMode="numeric" required />
        <label className={styles.field}>
          Cross-training
          <select {...register("weeks.crossTraining.daysPerWeek", { valueAsNumber: true })}>
            <option value={0}>None</option>
            <option value={1}>1 day a week</option>
            <option value={2}>2 days a week</option>
            <option value={3}>3 days a week</option>
          </select>
        </label>
        {daysPerWeek > 0 && (
          <label className={styles.field}>
            Sport
            <select {...register("weeks.crossTraining.sport")}>
              {crossSportSchema.options.map((sport) => (
                <option key={sport} value={sport}>
                  {sportLabels[sport]}
                </option>
              ))}
            </select>
          </label>
        )}
        {children}
      </div>
      <p className={styles.note}>
        {daysPerWeek
          ? "Each of these days replaces an easy run with the same time, first on the days after hard work. You then run fewer kilometres than your target, and the plan shows running and total time separately. Workouts stay."
          : "If you get injured easily, cross-training can replace some of your easy runs."}
      </p>
    </>
  );
}
