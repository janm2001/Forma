import Link from "next/link";
import type { CalendarWorkout } from "../../utils/format";
import { describeSteps } from "../../utils/instructions";
import shared from "../overview.module.css";
import styles from "./agenda.module.css";
import { Runner } from "./runner";

/** A workout from today's calendar in Intervals.icu. */
export function CalendarSession({
  workout: { name, sport, steps, description, sessionId, identifierMismatch },
  withRunner,
}: {
  workout: CalendarWorkout;
  withRunner: boolean;
}) {
  return (
    <article>
      <div className={withRunner ? styles.featured : undefined}>
        <div>
          <h2>{name}</h2>
          <p>{sport} · Planned</p>
          {steps ? (
            <p>{describeSteps(steps)}</p>
          ) : (
            description && (
              <details>
                <summary>Workout instructions</summary>
                <p className={styles.instructions}>{description}</p>
              </details>
            )
          )}
        </div>
        {withRunner && <Runner />}
      </div>
      <div className={`${shared.foot} ${styles.actions}`}>
        {sessionId && !identifierMismatch ? (
          <Link href={{ pathname: "/workouts", query: { session: sessionId } }}>
            Edit workout ↗
          </Link>
        ) : (
          <a href="https://intervals.icu/activities" rel="noreferrer" target="_blank">
            Open in Intervals.icu ↗
          </a>
        )}
        {identifierMismatch && (
          <details className={shared.warning}>
            <summary>Delivery unconfirmed</summary>
            <p>
              These steps match a saved run with a different calendar identifier. Editing and
              resending are blocked.
            </p>
          </details>
        )}
      </div>
    </article>
  );
}
