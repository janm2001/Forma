import type { Receipt, ReviewRequest, SessionRef, WorkoutPreview } from "@forma/contracts";
import { useRef } from "react";
import { useReview } from "../../hooks/use-review";
import styles from "./review.module.css";
import { ReviewDialog } from "./review-dialog";

/** Nothing is sent before the athlete has seen the workout and today's calendar. */
export function WorkoutReview({
  name,
  date,
  today,
  data,
  workout,
  ready,
  session,
  onPosted,
}: {
  name: string;
  date: string;
  today: string;
  data: WorkoutPreview;
  workout: ReviewRequest["workout"];
  ready: boolean;
  session?: SessionRef;
  onPosted: (receipt: Receipt) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { intervalsText } = data;
  const review = useReview(
    intervalsText && date ? { name, localDate: date, workout, intervalsText, session } : null,
    ready,
    onPosted,
  );
  return (
    <>
      <button
        type="button"
        disabled={!ready || review.busy || !date}
        className={styles.primary}
        onClick={() => {
          dialog.current?.showModal();
          review.check();
        }}
      >
        Review workout <span aria-hidden="true">→</span>
      </button>
      <ReviewDialog
        ref={dialog}
        name={name}
        today={today}
        data={data}
        review={review}
        isReady={ready}
      />
    </>
  );
}
