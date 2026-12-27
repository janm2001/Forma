import type { Plan } from "@forma/contracts";
import { daysBetween, monday, shortDate } from "../../utils/dates";
import { Flag } from "../calendar/flag";
import shared from "../planner.module.css";
import styles from "./plan-view.module.css";

export function Countdown({ plan, today }: { plan: Plan; today: string }) {
  const race = plan.settings.races.find(({ priority }) => priority === "A");
  if (!race) return null;
  const left = daysBetween(today, race.localDate);
  const weeks = [...new Set(plan.days.map(({ localDate }) => monday(localDate)))];
  const phaseOf = (start?: string) =>
    plan.days.find(({ localDate }) => start && monday(localDate) === start)?.phase;
  return (
    <div className={styles.countdown}>
      <p>
        <strong>{race.name}</strong>{" "}
        <span className={shared.mono}>{shortDate(race.localDate)}</span>
      </p>
      <p>
        {left > 0 ? (
          <>
            <b>
              {left} day{left === 1 ? "" : "s"}
            </b>{" "}
            to go
          </>
        ) : left === 0 ? (
          <b>Today</b>
        ) : (
          "Finished"
        )}
      </p>
      {/* One mark per week. A long mark starts a phase. */}
      <div className={styles.line} aria-hidden="true">
        {weeks.map((start, index) => (
          <i
            key={start}
            data-start={phaseOf(start) !== phaseOf(weeks[index - 1]) || undefined}
            data-now={start === monday(today) || undefined}
          />
        ))}
        <Flag />
      </div>
    </div>
  );
}
