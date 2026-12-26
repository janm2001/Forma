import type {
  Receipt,
  ReviewRequest,
  ReviewResult,
  SessionRef,
  WorkoutPreview,
} from "@forma/contracts";
import { useRef, useState, useTransition } from "react";
import { errors } from "@/shared/sync";
import { CalendarStatus } from "./intervals-panel";
import { checkCalendar, sendToday } from "./refresh";
import { Steps } from "./workout-preview";
import styles from "./workouts.module.css";

const actions = {
  create: "Send today",
  update: "Update on Intervals.icu",
  retry: "Retry send",
  reconcile: "Confirm existing event",
};

function Status({ result }: { result: ReviewResult | null }) {
  if (!result) return <p>Couldn’t check today’s calendar. Try again before adding the workout.</p>;
  const account = result.account;
  if (account.status !== "connected") return <p>{errors[account.status]}</p>;
  return (
    <>
      <p>
        {account.athlete} · Garmin Training{" "}
        {account.garminTraining === null
          ? "unknown"
          : account.garminTraining
            ? "connected"
            : "disconnected"}{" "}
        · Uploads{" "}
        {account.uploadWorkouts === null ? "unknown" : account.uploadWorkouts ? "on" : "off"}
      </p>
      {result.calendar === "matched" || result.calendar === "multiple" ? (
        <p>
          {result.calendar === "multiple"
            ? "Multiple matching runs found. Check the calendar for duplicates."
            : "Matching run found on Intervals.icu."}
        </p>
      ) : (
        result.delivery?.action !== "update" && (
          <CalendarStatus snapshot={account} date={account.localDate} />
        )
      )}
      {account.hasUploadFilters && <p>Check that Garmin upload filters allow running workouts.</p>}
      <strong>{result.delivery?.message}</strong>
    </>
  );
}

function SyncStatus({ error }: { error: boolean }) {
  return (
    <p>
      {error
        ? "Intervals.icu reports a Garmin upload error. Check the calendar entry."
        : "Garmin Connect sync and watch delivery are unverified. Sync your Forerunner 265 and check today’s workout."}
    </p>
  );
}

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
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [checking, startCheck] = useTransition();
  const [sending, startSend] = useTransition();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [failure, setFailure] = useState("");
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const [request, setRequest] = useState<ReviewRequest | null>(null);
  const text = data.intervalsText;
  const action = result?.delivery?.action;
  const found = result?.calendar === "matched" || result?.calendar === "multiple";
  const busy = checking || sending;
  const changed =
    request?.name !== name || request?.localDate !== date || request?.intervalsText !== text;

  function check() {
    if (!text || !ready || !date || busy) return;
    const input = { name, localDate: date, workout, intervalsText: text, session };
    setRequest(input);
    setResult(null);
    setReceipt(null);
    setFailure("");
    setCopy("idle");
    startCheck(async () => {
      const current = await checkCalendar(input).catch(() => null);
      setResult(current);
    });
  }

  function send() {
    const reviewToken = result?.delivery?.reviewToken;
    if (!request || !reviewToken || busy || changed || !ready || failure || receipt) return;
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

  async function copyText() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={!ready || busy || !date}
        className={styles.primary}
        onClick={() => {
          dialog.current?.showModal();
          check();
        }}
      >
        Review workout <span aria-hidden="true">→</span>
      </button>
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-label="Review workout"
        onCancel={(event) => {
          if (sending) event.preventDefault();
        }}
      >
        <div className={styles.row}>
          <h2>Today, {today}</h2>
          <button type="button" disabled={sending} onClick={() => dialog.current?.close()}>
            Back to editor
          </button>
        </div>
        <h3>{name}</h3>
        <Steps steps={data.definition.steps} />
        <div className={styles.row}>
          <strong>Intervals.icu</strong>
          <button type="button" disabled={busy || !ready} onClick={check}>
            Check again
          </button>
        </div>
        <div role="status">
          {receipt ? (
            <>
              <strong>Posted to Intervals.icu · Revision {receipt.session.revision}</strong>
              <SyncStatus error={receipt.garminError} />
            </>
          ) : changed ? (
            <p>The workout or date changed. Check again.</p>
          ) : checking ? (
            <p>Checking today’s calendar…</p>
          ) : sending ? (
            <p>{action === "reconcile" ? "Confirming event…" : "Saving and sending…"}</p>
          ) : failure ? (
            <p>{failure}</p>
          ) : (
            <>
              <Status result={result} />
              {found && <SyncStatus error={!!result?.garminError} />}
            </>
          )}
        </div>
        <details className={styles.translation}>
          <summary>Intervals.icu steps</summary>
          <pre>{text}</pre>
          {!receipt && !found && (
            <button
              type="button"
              onClick={copyText}
              disabled={!ready || busy || changed || !!result?.settingsChanged}
            >
              {copy === "copied" ? "Copied" : "Copy workout"}
            </button>
          )}
          {copy === "failed" && <p role="status">Select the steps above and copy them manually.</p>}
        </details>
        <div className={styles.actions}>
          <a href="https://intervals.icu/activities" rel="noreferrer" target="_blank">
            Open calendar ↗
          </a>
          {!failure && !receipt && action && action !== "blocked" && action !== "posted" && (
            <button
              type="button"
              className={styles.primary}
              onClick={send}
              disabled={!ready || busy || changed || !result?.delivery?.reviewToken}
            >
              {action === "create" && result?.calendar === "otherRun"
                ? "Send additional run"
                : actions[action]}
            </button>
          )}
        </div>
      </dialog>
    </>
  );
}
