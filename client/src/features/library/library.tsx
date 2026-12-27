"use client";

import { type Intent, intentSchema, type Library, type Variation } from "@forma/contracts";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { classify } from "./actions";
import { clock, day, distance, effort, intentLabels, mainSet, pace, surfaceLabels } from "./format";
import styles from "./library.module.css";
import { useImport, useLibrary, useRefreshLibrary } from "./queries";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
// Non-breaking spaces keep labels such as 10 × 1 km on one line.
const workoutList = ({ workouts }: Variation) =>
  workouts.map((label) => label.replaceAll(" ", "\u00a0")).join(" · ");
const historyLink = (key: string) => ({ pathname: "/workouts", query: { variation: key } });

function QuickEntry() {
  return (
    <form className={styles.entry} action="/workouts">
      <label className={styles.mono} htmlFor="quick">
        Quick entry
      </label>
      <input type="hidden" name="view" value="create" />
      <input
        id="quick"
        name="text"
        maxLength={1500}
        autoComplete="off"
        spellCheck={false}
        placeholder="15min WU, 10x1km @threshold 60s jog, 10 CD"
      />
      <button type="submit">Create workout ↗</button>
    </form>
  );
}

function ImportBar({ library }: { library?: Library }) {
  const run = useImport();
  const result = run.data;
  return (
    <div className={styles.importBar}>
      <div role="status">
        {run.isPending ? (
          <p>Importing runs from Garmin. This can take a minute…</p>
        ) : run.error ? (
          <p className={styles.warning}>{run.error.message}</p>
        ) : result ? (
          <p>
            {result.imported} imported · {result.existing} already present · {result.summaryOnly}{" "}
            summary only · {result.failed} failed
            {result.notes > 0 && ` · ${plural(result.notes, "note")} added`}
          </p>
        ) : (
          <p>
            {library
              ? `${day(library.start)} – ${day(library.end)} · ${plural(library.activities.length, "run")}`
              : "Last 90 days"}
            {library?.lastPullAt &&
              ` · Imported ${new Date(library.lastPullAt).toLocaleString("en-GB", {
                timeZone: "Europe/Zagreb",
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              })}`}
          </p>
        )}
        {!run.isPending && !!result?.failures.length && (
          <details>
            <summary>{plural(result.failures.length, "run")} to retry</summary>
            <ul>
              {result.failures.map((failure) => (
                <li key={`${failure.localDate}-${failure.name}-${failure.message}`}>
                  {failure.localDate} · {failure.name}. {failure.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <button type="button" onClick={() => run.mutate()} disabled={run.isPending}>
        {run.isPending
          ? "Importing…"
          : result?.failures.length || run.error
            ? "Retry import"
            : "Import runs"}{" "}
        ↓
      </button>
    </div>
  );
}

function Classify({ variation, library }: { variation: Variation; library: Library }) {
  const refresh = useRefreshLibrary();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const sessions = library.activities.filter((a) => a.variationKey === variation.key);
  function choose(intent: Intent) {
    setError("");
    start(async () => {
      const result = await classify({
        intent,
        activities: sessions.map(({ id, revision }) => ({ id, revision })),
      });
      if ("error" in result) setError(result.error);
      await refresh();
    });
  }
  return (
    <div className={styles.classify}>
      <h3 className={styles.mono} id="effort">
        What was the intended effort?
      </h3>
      <p>
        Garmin recorded the reps but no target. Your choice applies to{" "}
        {sessions.length === 1 ? "this session" : `all ${sessions.length} sessions`}.
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a wrapping flex row in Safari */}
      <div role="group" aria-labelledby="effort">
        {intentSchema.options.map((intent) => (
          <button type="button" key={intent} disabled={pending} onClick={() => choose(intent)}>
            {intentLabels[intent]}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className={styles.warning}>
          {error}
        </p>
      )}
    </div>
  );
}

function Detail({ variation, library }: { variation: Variation; library: Library }) {
  const count = variation.completions + variation.partials;
  return (
    <aside className={styles.detail} aria-label="Selected workout">
      <p className={styles.crumb}>
        {variation.intent ? intentLabels[variation.intent] : "Needs review"}
        {variation.surface && ` / ${surfaceLabels[variation.surface]}`}
      </p>
      <h2>{variation.label}</h2>
      {variation.intent && <p>{workoutList(variation)}</p>}
      <p>{variation.recovery ? `${variation.recovery} recovery` : "No recorded recovery"}</p>
      <Link className={styles.view} href={historyLink(variation.key)}>
        View {plural(count, "session")} ↗
      </Link>
      {!variation.intent && (
        <Classify key={variation.key} variation={variation} library={library} />
      )}
      <div className={styles.note}>
        <h3 className={styles.mono}>Last note</h3>
        <p>{variation.lastNote ?? "No notes yet. Open a session to add one."}</p>
      </div>
      {variation.partials > 0 && (
        <p>
          {plural(variation.partials, "partial session")} counted separately from{" "}
          {plural(variation.completions, "completion")}.
        </p>
      )}
    </aside>
  );
}

function Variations({ items, library }: { items: Variation[]; library: Library }) {
  const [selectedKey, setSelected] = useState<string>();
  const detail = useRef<HTMLDivElement>(null);
  function select(key: string) {
    setSelected(key);
    // On phones the details sit below the list.
    if (window.matchMedia("(max-width: 960px)").matches)
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start" }));
  }
  const selected = items.find((v) => v.key === selectedKey) ?? items[0];
  if (!selected) return <p className={styles.empty}>No workouts here yet.</p>;
  return (
    <div className={styles.split}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Workout</th>
            <th>Done</th>
            <th>Last run</th>
            <th>Pace</th>
            <th>RPE</th>
          </tr>
        </thead>
        <tbody>
          {items.map((v) => (
            <tr key={v.key} data-selected={v === selected}>
              <th scope="row">
                <button type="button" aria-pressed={v === selected} onClick={() => select(v.key)}>
                  {v.label}
                  <small>
                    {workoutList(v)}
                    {v.partials > 0 && ` · ${v.partials} partial`}
                  </small>
                </button>
              </th>
              <td>{v.completions}</td>
              <td>{day(v.lastDate)}</td>
              <td>{pace(v.paceSPerKm)}</td>
              <td>{effort(v.rpe)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div ref={detail}>
        <Detail variation={selected} library={library} />
      </div>
    </div>
  );
}

function Runs({ library }: { library: Library }) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Run</th>
          <th>Distance</th>
          <th>Time</th>
          <th className={styles.wide}>Avg HR</th>
          <th className={styles.wide}>RPE</th>
        </tr>
      </thead>
      <tbody>
        {library.activities.map((run) => (
          <tr key={run.id}>
            <td>{day(run.localDate)}</td>
            <th scope="row">
              <Link href={{ pathname: "/workouts", query: { activity: run.id } }}>
                {run.name}
                <small>
                  {run.summaryOnly
                    ? "Summary only"
                    : (mainSet(run)?.label ??
                      (run.strides ? plural(run.strides, "stride") : "No reps"))}
                </small>
              </Link>
            </th>
            <td>{distance(run.distanceM)}</td>
            <td>{clock(run.timerS)}</td>
            <td className={styles.wide}>{run.avgHrBpm ? Math.round(run.avgHrBpm) : "—"}</td>
            <td className={styles.wide}>{effort(run.rpe)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function WorkoutLibrary({ tab }: { tab?: string }) {
  const query = useLibrary("recent");
  const library = query.data;
  const groups = new Map<string, Variation[]>();
  for (const intent of intentSchema.options) {
    const items = library?.variations.filter((v) => v.intent === intent);
    if (items?.length) groups.set(intent, items);
  }
  const review = library?.variations.filter((v) => !v.intent) ?? [];
  if (review.length) groups.set("review", review);
  const current = tab === "runs" || (tab && groups.has(tab)) ? tab : [...groups.keys()][0];
  const items = current ? groups.get(current) : undefined;
  const title = (key: string) =>
    key === "review"
      ? `Needs review (${review.length})`
      : key === "runs"
        ? "All runs"
        : intentLabels[key as Intent];
  return (
    <section className={styles.library} aria-label="Workout library">
      <QuickEntry />
      <ImportBar library={library} />
      {query.error && (
        <p role="alert" className={styles.warning}>
          {library && "Showing the last loaded runs. "}
          {query.error.message}{" "}
          <button type="button" onClick={() => void query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {query.isPending && <p className={styles.empty}>Loading your workouts…</p>}
      {library &&
        (library.activities.length ? (
          <>
            <nav className={styles.tabs} aria-label="Workout categories">
              {[...groups.keys(), "runs"].map((key) => (
                <Link
                  key={key}
                  replace
                  scroll={false}
                  href={{ pathname: "/workouts", query: { tab: key } }}
                  aria-current={(current ?? "runs") === key ? "true" : undefined}
                >
                  {title(key)}
                </Link>
              ))}
            </nav>
            {items ? (
              <Variations key={current} items={items} library={library} />
            ) : (
              <Runs library={library} />
            )}
          </>
        ) : (
          <p className={styles.empty}>
            No runs yet. Select Import runs to read the last 90 days from Garmin Connect.
          </p>
        ))}
    </section>
  );
}
