import type { Period } from "@forma/contracts";
import { type CalendarWorkout, duration, shortDate } from "../../utils/format";
import { ActivityLink } from "../activity-log/activity-link";
import shared from "../overview.module.css";
import styles from "./agenda.module.css";
import { WeekDay } from "./week-day";

export function Week({
  week,
  date: today,
  workouts,
}: {
  week: Period;
  date: string;
  workouts?: CalendarWorkout[] | null;
}) {
  return (
    <section className={styles.week}>
      <div className={shared.row}>
        <h2>This week</h2>
        <span>
          {shortDate(week.start)} – {shortDate(today)}
        </span>
      </div>
      <ol>
        {week.days.map(({ date }) => (
          <WeekDay
            key={date}
            date={date}
            isToday={date === today}
            done={week.activities.filter(({ startLocal }) => startLocal.startsWith(date))}
            planned={date === today ? (workouts ?? []) : []}
          />
        ))}
      </ol>
      <div className={shared.foot}>
        <ActivityLink period="week" count={week.activities.length} />
        <span>{duration(week.durationS)}</span>
      </div>
    </section>
  );
}
