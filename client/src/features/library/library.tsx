"use client";

import {
  type ActivitySummary,
  type ImportStatus,
  type Intent,
  intentSchema,
  type Library,
  type RaceRun,
  type Variation,
} from "@forma/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useRef, useState, useTransition } from "react";
import { classify } from "./actions";
import {
  clock,
  day,
  distance,
  effort,
  intentLabels,
  mainSet,
  pace,
  raceName,
  surfaceLabels,
} from "./format";
import styles from "./library.module.css";
import { useImport, useLibrary, useRaces, useRefreshLibrary, useRuns } from "./queries";

const number = (value: number) => value.toLocaleString("en-GB");
const plural = (count: number, word: string) => `${number(count)} ${word}${count === 1 ? "" : "s"}`;
// Runs with reps have their own types. A race has none.
const workoutIntents = intentSchema.exclude(["race"]).options;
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

const countsOf = (status: ImportStatus) =>
  [
    `${number(status.imported)} imported`,
    `${number(status.existing)} already present`,
    status.races > 0 && plural(status.races, "race"),
    status.summaryOnly > 0 && `${number(status.summaryOnly)} summary only`,
    status.duplicates > 0 && plural(status.duplicates, "duplicate"),
    status.failed > 0 && `${number(status.failed)} failed`,
    status.notes > 0 && `${plural(status.notes, "note")} added`,
  ]
    .filter(Boolean)
    .join(" · ");

function ImportText({ status, library }: { status?: ImportStatus; library?: Library }) {
  if (status?.state === "listing") return <p>Reading the list of runs from Garmin…</p>;
  if (status?.state === "saving" || status?.state === "waiting")
    return (
      <>
        <p>
          {number(status.checked)} of {plural(status.total ?? 0, "run")} · {countsOf(status)}
        </p>
        <progress max={status.total ?? 1} value={status.checked} aria-label="Imported runs" />
        {status.range === "year" && !status.message && (
          <p>
            Forma downloads about 80 runs a minute, so a year takes a few minutes. You can leave
            this page.
          </p>
        )}
        {status.message && <p className={styles.warning}>{status.message}</p>}
      </>
    );
  if (status && status.state !== "idle")
    return (
      <p className={status.state === "failed" ? styles.warning : undefined}>
        {status.message && `${status.message} `}
        {countsOf(status)}
      </p>
    );
  if (!library) return <p>Loading…</p>;
  return (
    <p>
      {plural(library.total, "run")} imported
      {library.lastPullAt &&
        ` · Last import ${new Date(library.lastPullAt).toLocaleString("en-GB", {
          timeZone: "Europe/Zagreb",
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
        })}`}
    </p>
  );
}

function ImportBar({ library }: { library?: Library }) {
  const { status, running, change } = useImport();
  const failures = running ? [] : (status?.failures ?? []);
  return (
    <div className={styles.importBar}>
      <div role="status">
        {change.error ? (
          <p className={styles.warning}>{change.error.message}</p>
        ) : (
          <ImportText status={status} library={library} />
        )}
        {failures.length > 0 && (
          <details>
            <summary>{plural(failures.length, "run")} to retry</summary>
            <ul>
              {failures.map((failure) => (
                <li key={`${failure.localDate}-${failure.name}-${failure.message}`}>
                  {failure.localDate} · {failure.name}. {failure.message}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
      <div className={styles.importActions}>
        {running ? (
          <button type="button" onClick={() => change.mutate("stop")} disabled={change.isPending}>
            Stop
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => change.mutate("recent")}
              disabled={change.isPending}
            >
              Import new runs ↓
            </button>
            <button type="button" onClick={() => change.mutate("year")} disabled={change.isPending}>
              Import last year ↓
            </button>
          </>
        )}
      </div>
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
        {workoutIntents.map((intent) => (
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

function RunRow({ run }: { run: ActivitySummary }) {
  return (
    <tr>
      <td>{day(run.localDate, true)}</td>
      <th scope="row">
        <Link href={{ pathname: "/workouts", query: { activity: run.id } }}>
          {run.name}
          <small>
            {run.summaryOnly
              ? "Summary only"
              : run.intent === "race"
                ? "Race"
                : (mainSet(run)?.label ??
                  (run.strides ? plural(run.strides, "stride") : "No reps"))}
            {run.leftOut && " · slower group"}
          </small>
        </Link>
      </th>
      <td>{distance(run.distanceM)}</td>
      <td>{clock(run.timerS)}</td>
      <td className={styles.wide}>{run.avgHrBpm ? Math.round(run.avgHrBpm) : "—"}</td>
      <td className={styles.wide}>{effort(run.rpe)}</td>
    </tr>
  );
}

function Runs({ year }: { year?: string }) {
  const router = useRouter();
  const query = useRuns(year);
  const [first] = query.data?.pages ?? [];
  const runs = query.data?.pages.flatMap(({ activities }) => activities) ?? [];
  const show = (next: string) =>
    router.replace(`/workouts?tab=runs${next && `&year=${next}`}`, { scroll: false });
  return (
    <>
      <div className={styles.filter}>
        <label>
          Year{" "}
          <select value={year ?? ""} onChange={(event) => show(event.target.value)}>
            <option value="">All years</option>
            {(first?.years ?? (year ? [Number(year)] : [])).map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
        <p role="status">
          {first
            ? `${number(runs.length)} of ${plural(first.total, "run")}`
            : (query.error?.message ?? "Loading runs…")}
        </p>
      </div>
      {runs.length > 0 && (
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
            {runs.map((run) => (
              <RunRow key={run.id} run={run} />
            ))}
          </tbody>
        </table>
      )}
      {first && query.error && (
        <p role="alert" className={styles.warning}>
          {query.error.message}
        </p>
      )}
      {(query.hasNextPage || (query.error && !first)) && (
        <button
          type="button"
          className={styles.more}
          disabled={query.isFetching}
          onClick={() => void (first ? query.fetchNextPage() : query.refetch())}
        >
          {query.isFetching ? "Loading…" : first ? "Show more" : "Retry"}
        </button>
      )}
    </>
  );
}

function RaceTable({
  items,
  action,
}: {
  items: RaceRun[];
  action?: (run: ActivitySummary) => ReactNode;
}) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Date</th>
          <th>Race</th>
          <th>Time</th>
          <th className={styles.wide}>Measured</th>
          <th className={styles.wide}>Avg HR</th>
          {action && <th aria-label="Mark as a race" />}
        </tr>
      </thead>
      <tbody>
        {items.map(({ activity, race }) => (
          <tr key={activity.id}>
            <td>{day(activity.localDate, true)}</td>
            <th scope="row">
              <Link href={{ pathname: "/workouts", query: { activity: activity.id } }}>
                {raceName(race)}
                <small>{activity.name}</small>
              </Link>
            </th>
            <td>{clock(activity.timerS)}</td>
            <td className={styles.wide}>{distance(activity.distanceM)}</td>
            <td className={styles.wide}>
              {activity.avgHrBpm ? Math.round(activity.avgHrBpm) : "—"}
            </td>
            {action && <td>{action(activity)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Races() {
  const { data, error, refetch } = useRaces();
  const refresh = useRefreshLibrary();
  const [pending, start] = useTransition();
  const [failure, setFailure] = useState("");
  if (!data)
    return (
      <p role="status" className={styles.empty}>
        {error?.message ?? "Loading races…"}{" "}
        {error && (
          <button type="button" onClick={() => void refetch()}>
            Retry
          </button>
        )}
      </p>
    );
  function mark({ id, revision }: ActivitySummary) {
    setFailure("");
    start(async () => {
      const result = await classify({ intent: "race", activities: [{ id, revision }] });
      if ("error" in result) setFailure(result.error);
      await refresh();
    });
  }
  return (
    <>
      {data.races.length ? (
        <RaceTable items={data.races} />
      ) : (
        <p className={styles.empty}>
          No races yet. Forma finds them by comparing your runs with the times in Settings.
        </p>
      )}
      {failure && (
        <p role="alert" className={styles.warning}>
          {failure}
        </p>
      )}
      {data.possible.length > 0 && (
        <>
          <h2 className={styles.possible}>Were these races?</h2>
          <p>
            A race distance without reps, at most 10% slower than your time in Settings. Open a run
            to give it another type.
          </p>
          <RaceTable
            items={data.possible}
            action={(run) => (
              <button type="button" disabled={pending} onClick={() => mark(run)}>
                It was a race
              </button>
            )}
          />
        </>
      )}
    </>
  );
}

export function WorkoutLibrary({ tab, year }: { tab?: string; year?: string }) {
  const query = useLibrary("all");
  const library = query.data;
  const groups = new Map<string, Variation[]>();
  for (const intent of workoutIntents) {
    const items = library?.variations.filter((v) => v.intent === intent);
    if (items?.length) groups.set(intent, items);
  }
  const review = library?.variations.filter((v) => !v.intent) ?? [];
  if (review.length) groups.set("review", review);
  const isKnown = tab === "runs" || tab === "races" || (tab && groups.has(tab));
  const current = isKnown ? tab : [...groups.keys()][0];
  const items = current ? groups.get(current) : undefined;
  const title = (key: string) =>
    key === "review"
      ? `Needs review (${review.length})`
      : key === "runs"
        ? "All runs"
        : key === "races"
          ? "Races"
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
        (library.total ? (
          <>
            <nav className={styles.tabs} aria-label="Workout categories">
              {[...groups.keys(), "races", "runs"].map((key) => (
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
            ) : current === "races" ? (
              <Races />
            ) : (
              <Runs year={year} />
            )}
          </>
        ) : (
          <p className={styles.empty}>
            No runs yet. Import new runs reads the last 90 days from Garmin Connect. Import last
            year reads 12 months.
          </p>
        ))}
    </section>
  );
}
