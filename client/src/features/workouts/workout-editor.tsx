"use client";

import type {
  SavedRun,
  SessionRef,
  PaceKey,
  PreviewRequest,
  Target,
  WorkoutPreview,
} from "@forma/contracts";
import { useEffect, useState } from "react";
import { formatPace, readPace, targetLabel } from "./format";
import { Steps, Summary, WorkoutChart } from "./workout-preview";
import { useSync } from "@/shared/sync";
import { WorkoutReview } from "./workout-review";
import { IntervalsPanel } from "./intervals-panel";
import styles from "./workouts.module.css";

const examples = [
  "15min WU, 6x1km @5k pace ‘2 min jog, 10 CD",
  "10x1km @3:20/km 60s jog",
  "8x3min @threshold 1min recovery",
  "4x2km @10k pace 3min jog",
  "10x2min on 1min off",
  "45min easy",
] as const;

function usePreview(input: PreviewRequest) {
  const body = JSON.stringify(input);
  const [result, setResult] = useState<{ body: string; data: WorkoutPreview | null }>();
  const [retry, setRetry] = useState<{ body: string } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(
      async () => {
        try {
          const response = await fetch("/api/workouts/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body,
            signal: controller.signal,
          });
          if (!response.ok) throw new Error();
          const data: WorkoutPreview = await response.json();
          if (!controller.signal.aborted) setResult({ body, data });
        } catch {
          if (!controller.signal.aborted) setResult({ body, data: null });
        }
      },
      retry?.body === body ? 0 : 180,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [body, retry]);
  return {
    data: result?.data,
    pending: result?.body !== body,
    retry: () => {
      setResult(undefined);
      setRetry({ body });
    },
  };
}

function PaceField({
  target,
  value,
  onChange,
}: {
  target: Target;
  value: string;
  onChange: (value: string) => void;
}) {
  const invalid = (target.key === "fixed" || !!value) && !readPace(value);
  return (
    <div>
      <label className={styles.row}>
        {targetLabel(target.key)}
        <span className={styles.pace}>
          <input
            aria-label={targetLabel(target.key)}
            aria-invalid={invalid}
            value={value}
            placeholder="m:ss"
            maxLength={5}
            onChange={(e) => onChange(e.target.value)}
          />
          /km
        </span>
      </label>
      {invalid && <p className={styles.notice}>Enter minutes and seconds, e.g. 4:05.</p>}
    </div>
  );
}

export function WorkoutEditor({
  sessionId,
  initialText,
  initialName,
}: {
  sessionId?: string;
  initialText?: string;
  initialName?: string;
}) {
  const { today } = useSync();
  // Only initialize from the requested saved session once. Refetches must never reset edits.
  const [initial, setInitial] = useState<SavedRun>();
  useEffect(() => {
    if (sessionId && !initial)
      setInitial(today.data?.sessions?.find((run) => run.id === sessionId));
  }, [today.data, initial, sessionId]);
  if (sessionId && !initial)
    return (
      <p>
        {today.error?.message ??
          (today.isPending || today.data?.sessions?.some((run) => run.id === sessionId)
            ? "Loading workout…"
            : "This session is unavailable for today.")}
      </p>
    );
  return <Editor initial={initial} initialText={initialText} initialName={initialName} />;
}

function savedPaces(run: SavedRun) {
  return Object.fromEntries(
    Object.entries(run.workout.pacesSPerKm ?? {}).map(([key, value]) => [key, formatPace(value)]),
  );
}
function Editor({
  initial,
  initialText,
  initialName,
}: {
  initial?: SavedRun;
  initialText?: string;
  initialName?: string;
}) {
  const [rawText, setRawText] = useState<string>(
    initial?.workout.rawText ?? (initialText || examples[0]),
  );
  const [customName, setCustomName] = useState<string | undefined>(initial?.name ?? initialName);
  const [fixedDrafts, setFixedDrafts] = useState<Record<string, string>>({});
  function setText(text: string) {
    setRawText(text);
    setFixedDrafts({});
  }
  const [session, setSession] = useState<SessionRef | undefined>(
    initial && { id: initial.id, revision: initial.revision },
  );
  const [paces, setPaces] = useState<Partial<Record<PaceKey, string>>>(
    initial ? savedPaces(initial) : {},
  );
  const { date, today: profile, refresh } = useSync();
  const snapshot = profile.data;
  const refreshing = profile.isFetching;
  const result = snapshot ?? (profile.error ? { status: profile.error.status } : null);
  const today =
    date &&
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(date),
    );
  function loadRun(run: SavedRun) {
    setText(run.workout.rawText);
    setCustomName(run.name);
    setPaces(savedPaces(run));
    setSession({ id: run.id, revision: run.revision });
    document.getElementById("workout")?.focus();
  }
  const settings = {
    ...paces,
    threshold:
      paces.threshold ?? (snapshot?.thresholdSPerKm ? formatPace(snapshot.thresholdSPerKm) : ""),
  };
  const pacesSPerKm = Object.fromEntries(
    Object.entries(settings).map(([key, value]) => [key, readPace(value)]),
  );
  const zones = snapshot?.thresholdSPerKm
    ? { thresholdSPerKm: snapshot.thresholdSPerKm, upperPercent: snapshot.zoneUpperPercent }
    : undefined;
  const workout = { rawText, pacesSPerKm, zones };
  const { data, pending, retry } = usePreview(workout);
  const steps = data?.definition.steps ?? [];
  const targets = new Map<string, Target>();
  for (const step of steps) {
    if (step.role === "repeat" && step.work.target) {
      const t = step.work.target;
      targets.set(t.key === "fixed" ? String(t.start) : t.key, t);
    }
  }
  const issues = data?.warnings.filter((w) => w.code !== "missingPace");
  const invalidFixed = Object.values(fixedDrafts).some((value) => !readPace(value));
  const name = customName ?? data?.suggestedName ?? "";
  const ready = name.trim() && data?.intervalsText && !pending && !invalidFixed;
  function editFixed(t: Target, value: string) {
    // All offsets belong to the same preview. Apply replacements right to left so
    // changing the width of one pace never shifts another target under the cursor.
    const drafts: Record<string, string> = { ...fixedDrafts, [t.start]: value };
    setFixedDrafts(drafts);
    if (!data || Object.values(drafts).some((v) => !readPace(v))) return;
    let text = data.rawText;
    for (const target of Array.from(targets.values()).reverse()) {
      const replacement = drafts[target.start];
      if (target.key === "fixed" && replacement) {
        text = `${text.slice(0, target.start)}@${replacement.trim()}/km${text.slice(target.end)}`;
      }
    }
    setRawText(text);
  }
  // Release committed drafts when the API confirms the new text and offsets.
  useEffect(() => {
    if (data?.rawText === rawText && !invalidFixed) setFixedDrafts({});
  }, [data, rawText, invalidFixed]);
  return (
    <section className={styles.editor} aria-label="Create workout">
      <div className={styles.row}>
        <h2>{session ? "Edit workout" : "Create workout"}</h2>
        <span className={styles.date}>Today, {today}</span>
      </div>
      {session && (
        <div className={styles.row}>
          <p>Loaded revision {session.revision}. Changes apply to this run.</p>
          <button
            type="button"
            onClick={() => {
              setSession(undefined);
              setPaces({});
              setCustomName(undefined);
              setText("");
            }}
          >
            New workout
          </button>
        </div>
      )}
      <div className={styles.row}>
        <label htmlFor="name">Workout name</label>
        <button
          type="button"
          disabled={customName === undefined}
          onClick={() => setCustomName(undefined)}
        >
          ↻ Use suggestion
        </button>
      </div>
      <input
        id="name"
        className={styles.name}
        value={name}
        required
        maxLength={120}
        aria-invalid={customName !== undefined && !name.trim()}
        onChange={(event) => setCustomName(event.target.value)}
      />
      {customName !== undefined && !name.trim() && (
        <p className={styles.notice}>Enter a workout name to review.</p>
      )}
      <label htmlFor="workout">Workout instructions</label>
      <div className={styles.entry}>
        <textarea
          id="workout"
          rows={2}
          maxLength={1500}
          spellCheck={false}
          value={rawText}
          placeholder="Try 45min easy"
          onChange={(event) => setText(event.target.value)}
        />
        <select
          value=""
          aria-label="Load example workout"
          onChange={(e) => setText(e.target.value)}
        >
          <option value="" disabled>
            Examples
          </option>
          {examples.map((example) => (
            <option key={example}>{example}</option>
          ))}
        </select>
      </div>
      <div role="status" className={styles.notice}>
        {!pending && issues?.map((issue) => <p key={issue.position}>{issue.message}</p>)}
        {!pending && !data && (
          <>
            Forma API unavailable. Your draft is still here.{" "}
            <button onClick={retry} type="button">
              Retry
            </button>
          </>
        )}
        {!data && pending && "Updating preview…"}
      </div>
      {data && steps.length > 0 && (
        <>
          <div className={styles.grid} aria-busy={pending}>
            <div>
              <h3>{name.trim() || "Workout preview"}</h3>
              <Steps steps={steps} />
            </div>
            <div>
              <h3>Summary</h3>
              <Summary totals={data.totals} />
              {Array.from(targets, ([id, t]) => {
                if (t.key === "fixed" && t.paceSPerKm) {
                  if (data.rawText !== rawText && !Object.keys(fixedDrafts).length) return null;
                  return (
                    <PaceField
                      key={id}
                      target={t}
                      value={fixedDrafts[id] ?? formatPace(t.paceSPerKm)}
                      onChange={(value) => editFixed(t, value)}
                    />
                  );
                }
                if (t.key.startsWith("z")) {
                  return (
                    <div key={id} className={styles.row}>
                      {targetLabel(t.key)}
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => {
                          const input = document.getElementById("workout") as HTMLTextAreaElement;
                          input.focus();
                          input.setSelectionRange(t.start, t.end);
                        }}
                      >
                        Change target ✎
                      </button>
                    </div>
                  );
                }
                const key = t.key as PaceKey;
                return (
                  <PaceField
                    key={id}
                    target={t}
                    value={settings[key] ?? ""}
                    onChange={(value) => setPaces({ ...paces, [key]: value })}
                  />
                );
              })}
            </div>
          </div>
          <WorkoutChart steps={steps} />
          <div className={styles.actions}>
            <p role="status">
              {invalidFixed
                ? "Correct the target pace to review."
                : Array.from(targets.values()).some((t) => t.key.startsWith("z") && !t.paceSPerKm)
                  ? "Refresh running zones or replace the zone with a pace."
                  : data.warnings.some((w) => w.code === "missingPace")
                    ? "Set the missing pace to review."
                    : data.totals.recoveries > 0 &&
                      (steps.some((s) => s.role === "repeat" && s.recoverAfterLast)
                        ? "Includes recovery after the last rep."
                        : "Recovery between reps only.")}
            </p>
            <WorkoutReview
              name={name.trim()}
              data={data}
              date={date}
              today={today}
              session={session}
              onPosted={(receipt) => {
                setSession(receipt.session);
                void refresh();
              }}
              ready={!!ready}
              workout={workout}
            />
          </div>
        </>
      )}
      <IntervalsPanel result={result} refresh={refresh} pending={refreshing} date={date} />
      {snapshot &&
        snapshot.localDate === date &&
        snapshot.sessions &&
        snapshot.sessions.length > 0 && (
          <section className={styles.saved}>
            <h3>Today in Forma</h3>
            {snapshot.sessions.map((run) => (
              <div key={run.id} className={styles.row}>
                <div>
                  <strong>{run.name}</strong>
                  <p>{run.workout.rawText}</p>
                  <p>
                    Revision {run.revision} ·{" "}
                    {run.state === "POSTED"
                      ? "Posted to Intervals.icu"
                      : run.state === "FAILED"
                        ? "Send failed"
                        : "Check delivery"}
                  </p>
                </div>
                <button type="button" disabled={refreshing} onClick={() => loadRun(run)}>
                  Load
                </button>
              </div>
            ))}
          </section>
        )}
    </section>
  );
}
