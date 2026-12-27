import type { Activity } from "@forma/contracts";
import { type CalendarWorkout, duration, volume } from "../../utils/format";
import styles from "../overview.module.css";

export function WeekDay({
  date,
  isToday,
  done,
  planned,
}: {
  date: string;
  isToday: boolean;
  done: Activity[];
  planned: CalendarWorkout[];
}) {
  const weekday = new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short" });
  return (
    <li aria-current={isToday ? "date" : undefined}>
      <span aria-hidden="true">{isToday ? "◉" : done.length ? "✓" : "–"}</span>
      <time dateTime={date} className={styles.mono}>
        {weekday} {date.slice(-2)}
      </time>
      <div>
        {done.map((item) => (
          <div className={styles.row} key={item.id}>
            <span>{item.name}</span>
            <span>{item.unit === "sessions" ? duration(item.durationS) : volume(item)}</span>
          </div>
        ))}
        {planned.map((item) => (
          <div className={styles.row} key={item.id}>
            <span>{item.name}</span>
            <span>Planned</span>
          </div>
        ))}
        {!done.length && !planned.length && <p>No activity recorded</p>}
      </div>
    </li>
  );
}
