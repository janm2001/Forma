import { type PlanSettings, type PlannedRace, plannedRaceSchema } from "@forma/contracts";
import { raceLabels } from "@/features/principles";
import { formatTime, readTime } from "./format";
import styles from "./planner.module.css";

export type Times = Record<PlannedRace, string>;
export const timeTexts = (timesS?: PlanSettings["timesS"]) =>
  Object.fromEntries(
    plannedRaceSchema.options.map((race) => [race, timesS?.[race] ? formatTime(timesS[race]) : ""]),
  ) as Times;
export const readTimes = (times: Times): PlanSettings["timesS"] =>
  Object.fromEntries(
    plannedRaceSchema.options.flatMap((race) => {
      const timeS = readTime(times[race]);
      return timeS ? [[race, timeS]] : [];
    }),
  );

export function TimeField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  const seconds = readTime(value);
  const invalid = !!value.trim() && (!seconds || seconds < 180 || seconds > 14400);
  return (
    <label className={styles.field}>
      {label}
      <input
        value={value}
        placeholder="m:ss"
        autoComplete="off"
        maxLength={8}
        required={required}
        aria-invalid={invalid}
        onChange={(event) => onChange(event.target.value)}
      />
      {invalid && <small className={styles.warning}>Enter a time such as 31:55.</small>}
    </label>
  );
}

/** Times the athlete can run now. One is enough. */
export function TimesFields({
  times,
  onChange,
}: {
  times: Times;
  onChange: (times: Times) => void;
}) {
  return (
    <>
      {plannedRaceSchema.options.map((race) => (
        <TimeField
          key={race}
          label={raceLabels[race]}
          value={times[race]}
          onChange={(value) => onChange({ ...times, [race]: value })}
        />
      ))}
    </>
  );
}
