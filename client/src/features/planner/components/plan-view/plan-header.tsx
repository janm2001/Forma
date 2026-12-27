import type { Plan, PlanDay } from "@forma/contracts";
import { shortDate } from "../../utils/dates";
import shared from "../planner.module.css";
import { Countdown } from "./countdown";
import styles from "./plan-view.module.css";

/** The dates of the open phase, next to the race the plan is for. */
export function PlanHeader({ plan, days, today }: { plan: Plan; days: PlanDay[]; today: string }) {
  const first = days[0]?.localDate ?? today;
  const last = days.at(-1)?.localDate ?? today;
  return (
    <header className={styles.hero}>
      <div>
        <p className={`${shared.mono} ${styles.kicker}`}>
          Planner <span>/</span> {last.slice(0, 4)}
        </p>
        <h1>
          {shortDate(first)} – <span>{shortDate(last)}</span>
        </h1>
      </div>
      <Countdown plan={plan} today={today} />
    </header>
  );
}
