import type { WorkoutPreview } from "@forma/contracts";
import type { RefObject } from "react";
import type { Review } from "../../hooks/use-review";
import { Steps } from "../preview/steps";
import shared from "../workouts.module.css";
import { IntervalsSteps } from "./intervals-steps";
import styles from "./review.module.css";
import { ReviewStatus } from "./review-status";
import { SendButton } from "./send-button";

export function ReviewDialog({
  ref,
  name,
  today,
  data,
  review,
  isReady,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  name: string;
  today: string;
  data: WorkoutPreview;
  review: Review;
  isReady: boolean;
}) {
  const { sending, busy, check } = review;
  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-label="Review workout"
      onCancel={(event) => {
        if (sending) event.preventDefault();
      }}
    >
      <div className={shared.row}>
        <h2>Today, {today}</h2>
        <button type="button" disabled={sending} onClick={() => ref.current?.close()}>
          Back to editor
        </button>
      </div>
      <h3>{name}</h3>
      <Steps steps={data.definition.steps} />
      <div className={shared.row}>
        <strong>Intervals.icu</strong>
        <button type="button" disabled={busy || !isReady} onClick={check}>
          Check again
        </button>
      </div>
      <div role="status">
        <ReviewStatus review={review} />
      </div>
      <IntervalsSteps text={data.intervalsText} review={review} isReady={isReady} />
      <div className={`${shared.actions} ${styles.foot}`}>
        <a href="https://intervals.icu/activities" rel="noreferrer" target="_blank">
          Open calendar ↗
        </a>
        <SendButton review={review} isReady={isReady} />
      </div>
    </dialog>
  );
}
