import type { Plan, PlanDay } from "@forma/contracts";
import type { PlanChange } from "../../api/queries";
import type { Unit } from "../../utils/amounts";
import shared from "../planner.module.css";
import styles from "./day-panel.module.css";
import { EveningRunButton } from "./evening-run-button";
import { QuickSteps } from "./quick-steps";
import { TodayLinks } from "./today-links";

/** What can change on a day of a draft. */
export function DayActions({
  plan,
  day,
  second,
  today,
  unit,
  change,
  onEdit,
  onSwap,
}: {
  plan: Plan;
  day: PlanDay;
  second?: PlanDay;
  today: string;
  unit: Unit;
  change: PlanChange;
  onEdit: () => void;
  onSwap: () => void;
}) {
  const parts = second ? [day, second] : [day];
  // Each workout of a special block has its own buttons.
  const isBlock = day.kind === "block";
  const nameOf = ({ part }: PlanDay) =>
    part === 2 ? "Evening" : day.kind === "easy" ? "Morning" : undefined;
  return (
    <div className={styles.steps}>
      {!isBlock &&
        parts.map((part) => (
          <QuickSteps
            // One run starts over with the kilometres of both.
            key={`${part.part}${second ? "" : " only"}`}
            plan={plan}
            part={part}
            name={second && nameOf(part)}
            unit={unit}
            change={change}
          />
        ))}
      {change.error && (
        <p role="alert" className={shared.warning}>
          {change.error}
        </p>
      )}
      <div className={styles.links}>
        {day.localDate === today && !isBlock && <TodayLinks parts={parts} />}
        {!isBlock && (
          <button type="button" onClick={onEdit}>
            Change workout
          </button>
        )}
        <button type="button" className={shared.quiet} onClick={onSwap}>
          Swap with another day
        </button>
        {!isBlock && day.kind !== "rest" && (
          <EveningRunButton plan={plan} day={day} second={second} change={change} />
        )}
      </div>
    </div>
  );
}
