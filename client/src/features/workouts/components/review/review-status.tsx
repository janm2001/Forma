import type { Review } from "../../hooks/use-review";
import { CalendarResult } from "./calendar-result";
import { GarminNote } from "./garmin-note";

/** Where the workout is between the first check and Intervals.icu. */
export function ReviewStatus({ review }: { review: Review }) {
  const { receipt, changed, checking, sending, failure, action, result, found } = review;
  if (receipt)
    return (
      <>
        <strong>Posted to Intervals.icu · Revision {receipt.session.revision}</strong>
        <GarminNote error={receipt.garminError} />
      </>
    );
  if (changed) return <p>The workout or date changed. Check again.</p>;
  if (checking) return <p>Checking today’s calendar…</p>;
  if (sending) return <p>{action === "reconcile" ? "Confirming event…" : "Saving and sending…"}</p>;
  if (failure) return <p>{failure}</p>;
  return (
    <>
      <CalendarResult result={result} />
      {found && <GarminNote error={!!result?.garminError} />}
    </>
  );
}
