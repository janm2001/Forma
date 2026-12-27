import type { Plan, PlanDay } from "@forma/contracts";
import {
  addDays,
  calendarLabel,
  dayTitle,
  longDate,
  monday,
  month,
  shortDate,
  type Unit,
  weekdays,
  weekLoad,
} from "./format";
import styles from "./planner.module.css";
import { resultLabels } from "./results";

/** One row per week. On a phone the day panel opens under the chosen week. */
export function Calendar({
  plan,
  days,
  selected,
  today,
  unit,
  onSelect,
}: {
  plan: Plan;
  days: PlanDay[];
  selected: string;
  today: string;
  unit: Unit;
  onSelect: (date: string) => void;
}) {
  const weeks = [...new Set(days.map(({ localDate }) => monday(localDate)))];
  return (
    <div className={styles.calendar}>
      <div className={styles.names} aria-hidden="true">
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
        <span>Week</span>
      </div>
      {weeks.map((start, index) => {
        const end = addDays(start, 6);
        const inWeek = days.filter(({ localDate }) => localDate >= start && localDate <= end);
        const { km, time } = weekLoad(inWeek);
        const done = plan.weeks.find(({ startsOn }) => startsOn === start)?.done;
        const doneKm = done && `${Math.round(done.distanceM / 1000)} km`;
        // Both numbers always show. The unit decides which one stands out.
        const [main, other] = unit === "km" ? [km, time] : [time, km];
        return (
          <section
            key={start}
            className={styles.week}
            // On a phone the panel sits above these weeks.
            data-after={start > selected || undefined}
            aria-label={`Week of ${shortDate(start)}, ${km} of running, ${time} of training${doneKm ? `, ${doneKm} done` : ""}`}
          >
            <p className={styles.km}>
              {main} <small>{other}</small>
              {doneKm && <small>{doneKm} done</small>}
            </p>
            {weekdays.map((name, position) => {
              const localDate = addDays(start, position);
              const parts = inWeek.filter((item) => item.localDate === localDate);
              const [day] = parts;
              if (!day) return <span key={name} />;
              const { main: label, ending, effort } = calendarLabel(parts, plan, unit);
              const status = plan.results.find((item) => item.localDate === localDate)?.status;
              const result = status && resultLabels[status];
              const isFirst = localDate.endsWith("-01") || (index === 0 && day === inWeek[0]);
              return (
                <button
                  type="button"
                  key={name}
                  id={`day-${localDate}`}
                  data-kind={day.kind}
                  data-past={localDate < today || undefined}
                  aria-pressed={localDate === selected}
                  aria-current={localDate === today ? "date" : undefined}
                  aria-label={`${longDate(localDate)}: ${dayTitle(parts, unit)}${result ? `, ${result.name.toLowerCase()}` : ""}`}
                  onClick={() => onSelect(localDate)}
                >
                  <b>
                    {Number(localDate.slice(-2))}
                    {isFirst && <small>{month(localDate)}</small>}
                    {day.kind === "race" && <Flag />}
                    {result && (
                      <em data-status={status} title={result.name}>
                        {result.sign}
                      </em>
                    )}
                  </b>
                  <span>
                    {label}
                    {ending && <i> {ending}</i>}
                  </span>
                  {effort && <small>{effort}</small>}
                </button>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

export function Flag() {
  return (
    <svg aria-hidden="true" viewBox="0 0 12 14" fill="none" stroke="currentColor">
      <path d="M1.5 14V1.5H11L8.5 4.5 11 7.5H1.5" />
    </svg>
  );
}
