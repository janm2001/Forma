import type { Receipt, ReviewRequest, ReviewResult } from "@forma/contracts";
import { useState, useTransition } from "react";
import { checkCalendar, sendToday } from "../api/actions";

/** Checks today's calendar, and sends the workout only after that check. */
export function useReview(
  // Null while the workout can't be sent.
  current: ReviewRequest | null,
  isReady: boolean,
  onPosted: (receipt: Receipt) => void,
) {
  // The workout as it was when the calendar was checked.
  const [request, setRequest] = useState<ReviewRequest | null>(null);
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [failure, setFailure] = useState("");
  const [checking, startCheck] = useTransition();
  const [sending, startSend] = useTransition();
  const busy = checking || sending;
  const changed =
    !request ||
    request.name !== current?.name ||
    request.localDate !== current.localDate ||
    request.intervalsText !== current.intervalsText;

  function check() {
    if (!current || !isReady || busy) return;
    setRequest(current);
    setResult(null);
    setReceipt(null);
    setFailure("");
    startCheck(async () => setResult(await checkCalendar(current).catch(() => null)));
  }

  function send() {
    const reviewToken = result?.delivery?.reviewToken;
    if (!request || !reviewToken || busy || changed || !isReady || failure || receipt) return;
    startSend(async () => {
      const outcome = await sendToday({ ...request, approved: true, reviewToken }).catch(() => ({
        error: "Confirmation lost. Check the calendar again before retrying.",
      }));
      if ("error" in outcome) {
        setFailure(outcome.error);
        return;
      }
      setReceipt(outcome.receipt);
      onPosted(outcome.receipt);
    });
  }

  return {
    request,
    result,
    receipt,
    failure,
    checking,
    sending,
    busy,
    changed,
    // The calendar already has this workout.
    found: result?.calendar === "matched" || result?.calendar === "multiple",
    action: result?.delivery?.action,
    check,
    send,
  };
}
export type Review = ReturnType<typeof useReview>;
