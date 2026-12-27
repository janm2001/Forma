import type { Plan, PlanDay } from "@forma/contracts";
import { type Unit, weekLoad } from "../../utils/amounts";
import { addDays, shortDate, weekdays } from "../../utils/dates";
import styles from "./calendar.module.css";
import { CalendarDay } from "./calendar-day";

export function CalendarWeek({
  plan,
  days,
  start,
  isFirst,
  selected,
  today,
  unit,
  onSelect,
}: {
  plan: Plan;
  days: PlanDay[];
  start: string;
  isFirst: boolean;
  selected: string;
  today: string;
  unit: Unit;
  onSelect: (date: string) => void;
}) {
  const end = addDays(start, 6);
  const inWeek = days.filter(({ localDate }) => localDate >= start && localDate <= end);
  const { km, time } = weekLoad(inWeek);
  const done = plan.weeks.find(({ startsOn }) => startsOn === start)?.done;
  const doneKm = done && `${Math.round(done.distanceM / 1000)} km`;
  // Both numbers always show. The unit decides which one stands out.
  const [main, other] = unit === "km" ? [km, time] : [time, km];
  return (
    <section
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
        return (
          <CalendarDay
            key={name}
            plan={plan}
            day={day}
            parts={parts}
            showsMonth={localDate.endsWith("-01") || (isFirst && day === inWeek[0])}
            isSelected={localDate === selected}
            today={today}
            unit={unit}
            onSelect={onSelect}
          />
        );
      })}
    </section>
  );
}
