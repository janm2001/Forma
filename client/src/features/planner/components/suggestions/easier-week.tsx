import type { Plan, Plans } from "@forma/contracts";
import { easeWeek } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { showPlanner } from "../../utils/address";
import { shortDate } from "../../utils/dates";
import shared from "../planner.module.css";
import styles from "./suggestions.module.css";

export function EasierWeek({ plan, week }: { plan: Plan; week: NonNullable<Plans["easierWeek"]> }) {
  const { pending, error, run } = usePlanChange();
  return (
    <section className={styles.suggestion} aria-label="Easier week">
      <div>
        <h2>An easier week from {shortDate(week.startsOn)}?</h2>
        <p>
          In the last 7 days {week.reasons.join(", and ")}. An easier week has 15% fewer easy
          kilometres and 20% fewer reps. It opens as a draft for you to approve.
        </p>
        {error && (
          <p role="alert" className={shared.warning}>
            {error}
          </p>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          run(
            () => easeWeek(plan.id, plan.revision),
            () => showPlanner({ day: week.startsOn }),
          )
        }
      >
        {pending ? "Opening a draft…" : "Make next week easier ↗"}
      </button>
    </section>
  );
}
