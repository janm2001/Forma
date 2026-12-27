import type { Plan, PlanDay } from "@forma/contracts";
import type { Unit } from "../../utils/amounts";
import { monday, weekdays } from "../../utils/dates";
import shared from "../planner.module.css";
import styles from "./calendar.module.css";
import { CalendarWeek } from "./calendar-week";

/** One row per week. On a phone the day panel opens under the chosen week. */
export function Calendar({
  days,
  ...props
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
      <div className={`${shared.mono} ${styles.names}`} aria-hidden="true">
        {weekdays.map((name) => (
          <span key={name}>{name}</span>
        ))}
        <span>Week</span>
      </div>
      {weeks.map((start, index) => (
        <CalendarWeek key={start} start={start} days={days} isFirst={index === 0} {...props} />
      ))}
    </div>
  );
}
