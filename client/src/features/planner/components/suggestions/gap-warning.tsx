"use client";

import type { Gap, Stimulus } from "@forma/contracts";
import { useRouter } from "next/navigation";
import { closeGap, putOffGap } from "../../api/actions";
import { usePlanChange, usePlans } from "../../api/queries";
import { shortDate } from "../../utils/dates";
import shared from "../planner.module.css";
import styles from "./suggestions.module.css";

const names: Record<Stimulus, string> = {
  threshold: "threshold",
  racePace: "race pace",
  speed: "speed or hills",
};

function advice({ planned, suggestion }: Gap, hasDraft: boolean) {
  if (planned) return `Your plan has ${planned.title} on ${shortDate(planned.localDate)}.`;
  if (suggestion)
    return `You could do ${suggestion.title} on ${shortDate(suggestion.localDate)} instead of ${suggestion.replaces}.`;
  if (hasDraft) return "Approve or discard your draft to get a suggestion.";
  return "No day in the next 10 days can take it without more kilometres or a broken rule.";
}

/** One line about work that was missing for too long. */
export function GapWarning() {
  const { data: plans } = usePlans();
  const { pending, error, run } = usePlanChange();
  const router = useRouter();
  if (!plans?.gap || !plans.approved) return null;
  const { gap, approved, draft } = plans;
  const { stimulus, weeks, isAtLeast, suggestion } = gap;
  return (
    <section className={styles.suggestion} aria-label="Missing work">
      <div>
        <p>
          <strong>
            No {names[stimulus]} for {isAtLeast && "at least "}
            {weeks} weeks.
          </strong>{" "}
          {advice(gap, !!draft)}
        </p>
        {error && (
          <p role="alert" className={shared.warning}>
            {error}
          </p>
        )}
      </div>
      {suggestion && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            run(
              () => closeGap(approved.id, approved.revision),
              () => router.push(`/planner?day=${suggestion.localDate}`),
            )
          }
        >
          {pending ? "Saving…" : "Open as a draft ↗"}
        </button>
      )}
      <button
        type="button"
        className={shared.quiet}
        disabled={pending}
        onClick={() => run(() => putOffGap({ stimulus }))}
      >
        Not now
      </button>
    </section>
  );
}
