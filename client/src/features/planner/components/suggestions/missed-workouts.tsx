"use client";

import { useRouter } from "next/navigation";
import { putOffMissed, repeatMissed } from "../../api/actions";
import { usePlanChange, usePlans } from "../../api/queries";
import { shortDate } from "../../utils/dates";
import shared from "../planner.module.css";
import styles from "./suggestions.module.css";

/** Missed workouts, and the days that would repeat them. */
export function MissedWorkouts() {
  const { data: plans } = usePlans();
  const { pending, error, run } = usePlanChange();
  const router = useRouter();
  if (!plans?.missed || !plans.approved) return null;
  const { workouts } = plans.missed;
  const { id, revision } = plans.approved;
  return (
    <section className={styles.suggestion} aria-label="Missed workouts">
      <div>
        {workouts.map(({ localDate, title, back }) => (
          <p key={localDate}>
            <strong>
              You missed {title} on {shortDate(localDate)}.
            </strong>{" "}
            {back.title === title ? "It" : back.title} comes back on {shortDate(back.localDate)}{" "}
            instead of {back.replaces}.
          </p>
        ))}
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
            () => repeatMissed(id, revision),
            () => router.push(`/planner?day=${workouts[0]?.back.localDate}`),
          )
        }
      >
        {pending ? "Saving…" : "Open as a draft ↗"}
      </button>
      <button
        type="button"
        className={shared.quiet}
        disabled={pending}
        onClick={() => run(() => putOffMissed())}
      >
        Not now
      </button>
    </section>
  );
}
