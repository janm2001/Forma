"use client";

import {
  type ActivityDetail,
  type ActivitySummary,
  type Intent,
  intentSchema,
  type Segment,
  type Surface,
  surfaceSchema,
} from "@forma/contracts";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { saveActivity } from "./actions";
import {
  clock,
  day,
  distance,
  heart,
  intentLabels,
  mainSet,
  pace,
  segmentName,
  segmentPace,
  surfaceLabels,
} from "./format";
import styles from "./library.module.css";
import { useActivity, useRefreshLibrary } from "./queries";
import { RepChart } from "./rep-chart";

export function ActivityEditor({ id }: { id: string }) {
  const query = useActivity(id);
  // Keep the first response. Later reads must never reset unsaved edits.
  const [loaded, setLoaded] = useState<ActivityDetail>();
  useEffect(() => {
    if (query.data) setLoaded((current) => current ?? query.data);
  }, [query.data]);
  if (loaded)
    return (
      <Editor
        key={loaded.activity.revision}
        detail={loaded}
        onSaved={setLoaded}
        onReload={async () => {
          const { data } = await query.refetch();
          if (data) setLoaded(data);
        }}
      />
    );
  return (
    <section className={styles.library}>
      <Link href="/workouts">← Workout library</Link>
      <p role="status" className={styles.empty}>
        {query.error?.message ?? "Loading run…"}
      </p>
      {query.error && (
        <button type="button" onClick={() => void query.refetch()}>
          Retry
        </button>
      )}
    </section>
  );
}

const isRep = (segment: Segment) => segment.kind === "work";

function Laps({ segments, reps }: { segments: Segment[]; reps: number }) {
  return (
    <details className={styles.lapDetails}>
      <summary>{reps ? `Show ${reps} reps` : `Show ${segments.length} laps`}</summary>
      <table className={`${styles.table} ${styles.laps}`}>
        <thead>
          <tr>
            <th>Part</th>
            <th>Distance</th>
            <th>Time</th>
            <th>Pace</th>
            <th>HR</th>
          </tr>
        </thead>
        <tbody>
          {segments.map((segment, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: recorded laps never reorder
            <tr key={i} data-kind={segment.kind}>
              <th scope="row">
                {segmentName(segment)} {segment.kind === "lap" && i + 1}
              </th>
              <td>{distance(segment.distanceM)}</td>
              <td>{clock(segment.timerS)}</td>
              <td>{pace(segmentPace(segment))}</td>
              <td>{segment.avgHrBpm ? Math.round(segment.avgHrBpm) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

/** Says where the distance of a treadmill run comes from, and how to correct it. */
function TreadmillHint({ activity: { treadmill, sets } }: { activity: ActivitySummary }) {
  const source = !treadmill
    ? "The watch only estimates this distance."
    : treadmill.source === "garmin"
      ? "The laps follow the distance you set in Garmin."
      : treadmill.of === "reps"
        ? `Your note sets the reps to ${pace(treadmill.paceSPerKm)}.`
        : `Your note sets this run to ${pace(treadmill.paceSPerKm)} on average.`;
  return (
    <small>
      {source}{" "}
      {treadmill?.source !== "note" &&
        `Write your real average pace here, such as ${sets.length ? "3:20/km for the reps, or " : ""}avg 4:10/km for the whole run.`}
    </small>
  );
}

function Editor({
  detail,
  onSaved,
  onReload,
}: {
  detail: ActivityDetail;
  onSaved: (detail: ActivityDetail) => void;
  onReload: () => Promise<void>;
}) {
  const { activity, segments } = detail;
  const main = mainSet(activity);
  const refresh = useRefreshLibrary();
  const [name, setName] = useState(activity.name);
  const [intent, setIntent] = useState<Intent | null>(activity.intent);
  const [surface, setSurface] = useState<Surface | null>(activity.surface);
  const [rpe, setRpe] = useState<number | null>(activity.rpe);
  const [notes, setNotes] = useState(activity.notes ?? "");
  const [failure, setFailure] = useState<{ error: string; code?: string }>();
  const [saving, startSave] = useTransition();
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function edit<T>(set: (value: T) => void) {
    return (value: T) => {
      setDirty(true);
      set(value);
    };
  }
  function save() {
    setFailure(undefined);
    startSave(async () => {
      const result = await saveActivity(activity.id, {
        revision: activity.revision,
        name: name.trim(),
        intent,
        surface,
        rpe,
        notes: notes.trim() || null,
      }).catch(() => ({ error: "Couldn’t confirm the save. Your edits are still here." }));
      if ("error" in result) {
        setFailure(result);
        return;
      }
      setDirty(false);
      await refresh();
      onSaved(result.data);
    });
  }

  return (
    <section className={styles.library} aria-label="Edit run">
      <div className={styles.back}>
        <Link
          href={{
            pathname: "/workouts",
            query: activity.variationKey ? { variation: activity.variationKey } : { tab: "runs" },
          }}
        >
          ← {activity.variationKey ? "Session history" : "All runs"}
        </Link>
      </div>
      <header className={styles.heading}>
        <h1>{main?.label ?? "Run"}</h1>
        <div>
          <strong>{day(activity.localDate, true)}</strong>
          <p>
            {distance(activity.distanceM)} · {clock(activity.timerS)} · {heart(activity.avgHrBpm)}
          </p>
        </div>
      </header>
      {segments.length === 0 ? (
        <p className={styles.empty}>
          Only the summary was available for this run. Import runs again to retry the laps.
        </p>
      ) : (
        <>
          {main && (
            <div className={styles.repSummary}>
              <strong>{pace(main.work.paceSPerKm)}</strong>
              <span>
                average rep pace · {main.completedReps}/{main.plannedReps} reps ·{" "}
                {heart(main.work.avgHrBpm)}
                {main.recovery && ` · ${main.recovery} recovery`}
              </span>
            </div>
          )}
          {activity.leftOut && (
            <p>
              {activity.intent
                ? "You ran this with a slower group, so only the kilometres count. Choose another type"
                : "These reps are slower than 4:00/km, so only the kilometres count. Choose a type"}{" "}
              below to keep the workout in your history.
            </p>
          )}
          {main && <RepChart activity={activity} main={main} segments={segments} />}
          <Laps segments={segments} reps={main ? segments.filter(isRep).length : 0} />
        </>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (name.trim() && !saving) save();
        }}
      >
        <div className={styles.fields}>
          <label>
            Name
            <input
              value={name}
              maxLength={200}
              aria-invalid={!name.trim()}
              onChange={(event) => edit(setName)(event.target.value)}
            />
          </label>
          <label>
            Intended effort
            <select
              value={intent ?? ""}
              onChange={(event) => edit(setIntent)((event.target.value || null) as Intent | null)}
            >
              <option value="">Needs review</option>
              {intentSchema.options.map((key) => (
                <option key={key} value={key}>
                  {intentLabels[key]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Surface
            <select
              value={surface ?? ""}
              onChange={(event) => edit(setSurface)((event.target.value || null) as Surface | null)}
            >
              <option value="">Not set</option>
              {surfaceSchema.options.map((key) => (
                <option key={key} value={key}>
                  {surfaceLabels[key]}
                </option>
              ))}
            </select>
          </label>
          <label>
            RPE
            <select
              value={rpe ?? ""}
              onChange={(event) => edit(setRpe)(Number(event.target.value) || null)}
            >
              <option value="">Not set</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => (
                <option key={value} value={value}>
                  {value}/10
                </option>
              ))}
            </select>
          </label>
          <label className={styles.notes}>
            Notes
            <textarea
              rows={2}
              maxLength={4000}
              value={notes}
              onChange={(event) => edit(setNotes)(event.target.value)}
            />
            {surface === "treadmill" && <TreadmillHint activity={activity} />}
          </label>
        </div>

        <div className={styles.saveBar}>
          <div role="status">
            {failure ? (
              <p className={styles.warning}>
                {failure.error}{" "}
                {failure.code === "staleActivity" && (
                  <button type="button" onClick={() => void onReload()}>
                    Discard edits and reload
                  </button>
                )}
              </p>
            ) : (
              <p>
                {saving
                  ? "Saving…"
                  : dirty
                    ? "Unsaved changes"
                    : activity.revision > 1
                      ? "Saved in Forma"
                      : "Imported from Garmin"}
              </p>
            )}
          </div>
          <button
            type="submit"
            className={styles.primary}
            disabled={!name.trim() || saving || !dirty}
          >
            Save run
          </button>
        </div>
      </form>
    </section>
  );
}
