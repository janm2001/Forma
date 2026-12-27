import type { PlanDay } from "@forma/contracts";
import Link from "next/link";
import { openInWorkouts } from "@/features/planner";
import { describeSteps } from "../../utils/instructions";
import shared from "../overview.module.css";
import styles from "./agenda.module.css";
import { Runner } from "./runner";

/** A day from the approved plan that isn't in the calendar yet. */
export function PlannedSession({
  day,
  when,
  withRunner,
}: {
  day: PlanDay;
  // Morning or evening, on a day with two runs.
  when: string;
  withRunner: boolean;
}) {
  return (
    <article>
      <div className={withRunner ? styles.featured : undefined}>
        <div>
          <h2>{day.title}</h2>
          <p>From your plan{when}</p>
          {day.steps.length > 0 && <p>{describeSteps(day.steps)}</p>}
        </div>
        {withRunner && <Runner />}
      </div>
      <div className={`${shared.foot} ${styles.actions}`}>
        {day.resolvedText && day.kind !== "cross" && (
          <Link href={openInWorkouts(day)}>Open in Create workout ↗</Link>
        )}
        <Link href="/planner">See plan</Link>
      </div>
    </article>
  );
}
