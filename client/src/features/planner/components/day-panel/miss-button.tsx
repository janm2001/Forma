import type { Plan, PlanDay } from "@forma/contracts";
import { missDay } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { showPlanner } from "../../utils/address";
import shared from "../planner.module.css";
import styles from "./day-panel.module.css";

/** Repeats this workout later. A day that isn't over becomes free. */
export function MissButton({ plan, day, isPast }: { plan: Plan; day: PlanDay; isPast: boolean }) {
  const { pending, error, run } = usePlanChange();
  const { localDate } = day;
  return (
    <div className={styles.links}>
      <button
        type="button"
        className={shared.quiet}
        disabled={pending}
        onClick={() =>
          run(
            () => missDay(plan.id, { revision: plan.revision, localDate }),
            () => showPlanner({ day: localDate }),
          )
        }
      >
        {pending ? "Saving…" : isPast ? "I missed this" : "I can’t do this"}
      </button>
      {error && (
        <p role="alert" className={shared.warning}>
          {error}
        </p>
      )}
    </div>
  );
}
