import type { Review } from "../../hooks/use-review";
import styles from "./review.module.css";

const labels = {
  create: "Send today",
  update: "Update on Intervals.icu",
  retry: "Retry send",
  reconcile: "Confirm existing event",
};

export function SendButton({ review, isReady }: { review: Review; isReady: boolean }) {
  const { action, result, receipt, failure, busy, changed, send } = review;
  if (failure || receipt || !action || action === "blocked" || action === "posted") return null;
  const isSecond = action === "create" && result?.calendar === "otherRun";
  return (
    <button
      type="button"
      className={styles.primary}
      onClick={send}
      disabled={!isReady || busy || changed || !result?.delivery?.reviewToken}
    >
      {isSecond ? "Send additional run" : labels[action]}
    </button>
  );
}
