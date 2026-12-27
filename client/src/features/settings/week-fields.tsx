import {
  type CrossSport,
  type CrossTraining,
  crossSportSchema,
  noCrossTraining,
  type TrainingSettings,
} from "@forma/contracts";
import type { ReactNode } from "react";
import styles from "./settings.module.css";

/** The weeks while they are typed. */
export interface WeekTexts {
  now: string;
  highest: string;
  cross: CrossTraining;
}
export const weekTexts = (values?: Weeks | null): WeekTexts => ({
  now: String(values?.currentWeekKm ?? ""),
  highest: String(values?.highestWeekKm ?? ""),
  cross: values?.crossTraining ?? noCrossTraining,
});
const readKm = (text: string) => {
  const km = /^\d{2,3}$/.test(text.trim()) ? Number(text) : 0;
  return km >= 20 && km <= 250 ? km : undefined;
};
export type Weeks = Omit<TrainingSettings, "timesS">;
export function readWeeks({ now, highest, cross }: WeekTexts): Weeks | undefined {
  const [currentWeekKm, highestWeekKm] = [readKm(now), readKm(highest)];
  return currentWeekKm && highestWeekKm
    ? { currentWeekKm, highestWeekKm, crossTraining: cross }
    : undefined;
}

const sports: Record<CrossSport, string> = {
  bike: "Bike",
  elliptical: "Elliptical",
  swim: "Swimming",
  aquaJog: "Aqua jogging",
};
/** Such as “2 days a week of cross-training”. Empty without any. */
export const crossText = ({ daysPerWeek }: CrossTraining) =>
  daysPerWeek ? `${daysPerWeek} day${daysPerWeek === 1 ? "" : "s"} a week of cross-training` : "";

function KmField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const invalid = !!value.trim() && !readKm(value);
  return (
    <label className={styles.field}>
      {label}
      <input
        inputMode="numeric"
        autoComplete="off"
        required
        value={value}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && <small className={styles.warning}>Enter 20 to 250 km.</small>}
    </label>
  );
}

/** Weekly kilometres and cross-training. Settings and the plan form ask for the same weeks. */
export function WeekFields({
  weeks,
  onChange,
  children,
}: {
  weeks: WeekTexts;
  onChange: (weeks: WeekTexts) => void;
  children?: ReactNode;
}) {
  const { cross } = weeks;
  return (
    <>
      <div className={styles.fields}>
        <KmField
          label="Km a week now"
          value={weeks.now}
          onChange={(now) => onChange({ ...weeks, now })}
        />
        <KmField
          label="Most km a week"
          value={weeks.highest}
          onChange={(highest) => onChange({ ...weeks, highest })}
        />
        <label className={styles.field}>
          Cross-training
          <select
            value={cross.daysPerWeek}
            onChange={(event) =>
              onChange({ ...weeks, cross: { ...cross, daysPerWeek: Number(event.target.value) } })
            }
          >
            <option value={0}>None</option>
            <option value={1}>1 day a week</option>
            <option value={2}>2 days a week</option>
            <option value={3}>3 days a week</option>
          </select>
        </label>
        {cross.daysPerWeek > 0 && (
          <label className={styles.field}>
            Sport
            <select
              value={cross.sport}
              onChange={(event) => {
                const sport = crossSportSchema.parse(event.target.value);
                onChange({ ...weeks, cross: { ...cross, sport } });
              }}
            >
              {crossSportSchema.options.map((sport) => (
                <option key={sport} value={sport}>
                  {sports[sport]}
                </option>
              ))}
            </select>
          </label>
        )}
        {children}
      </div>
      <p className={styles.note}>
        {cross.daysPerWeek
          ? "Each of these days replaces an easy run with the same time, first on the days after hard work. You then run fewer kilometres than your target, and the plan shows running and total time separately. Workouts stay."
          : "If you get injured easily, cross-training can replace some of your easy runs."}
      </p>
    </>
  );
}
