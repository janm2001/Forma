import type { Plan, PlanDay } from "@forma/contracts";
import Link from "next/link";
import type { PlanChange } from "../../api/queries";
import type { Unit } from "../../utils/amounts";
import { headline, openInWorkouts } from "../../utils/titles";
import shared from "../planner.module.css";
import styles from "./day-panel.module.css";
import { PlannedWorkout } from "./planned-workout";
import { QuickSteps } from "./quick-steps";

/** One of the two workouts of a special block. */
export function BlockWorkout({
  plan,
  part,
  isToday,
  canChange,
  unit,
  change,
  onEdit,
}: {
  plan: Plan;
  part: PlanDay;
  isToday: boolean;
  canChange: boolean;
  unit: Unit;
  change: PlanChange;
  onEdit: () => void;
}) {
  const { effort } = headline(part);
  return (
    <PlannedWorkout
      part={part}
      heading={
        <>
          <h3>{effort}</h3>
          {canChange && (
            <div className={styles.steps}>
              <QuickSteps plan={plan} part={part} unit={unit} change={change} />
            </div>
          )}
        </>
      }
      actions={
        <div className={styles.links}>
          {isToday && <Link href={openInWorkouts(part)}>Open in Create workout ↗</Link>}
          {canChange && (
            <button type="button" className={shared.quiet} onClick={onEdit}>
              Change {effort}
            </button>
          )}
        </div>
      }
    />
  );
}
