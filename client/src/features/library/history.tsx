"use client";

import type { ActivitySummary, LibraryRange } from "@forma/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clock,
  day,
  effort,
  heart,
  intentLabels,
  isPartial,
  mainSet,
  pace,
  surfaceLabels,
} from "./format";
import { HistoryChart, type Metric, metrics } from "./history-chart";
import styles from "./library.module.css";
import { useLibrary } from "./queries";

function change(metric: Metric, first: number, latest: number) {
  const difference = Math.round(latest) - Math.round(first);
  if (!difference) return "Same as";
  const size = Math.abs(difference);
  if (metric === "pace") return `${size} s/km ${difference < 0 ? "faster" : "slower"} than`;
  return `${size}${metric === "heart" ? " bpm" : ""} ${difference < 0 ? "lower" : "higher"} than`;
}

function Latest({ sessions, metric }: { sessions: ActivitySummary[]; metric: Metric }) {
  const { latest: title, read, format } = metrics[metric];
  const measured = sessions.flatMap((session) => {
    const value = read(session);
    return value === null ? [] : [{ session, value }];
  });
  const first = measured[0];
  const latest = measured.at(-1);
  const [value = "—", unit] = latest ? format(latest.value).split(/(?=\/)|\s/) : [];
  return (
    <aside className={styles.latest}>
      <h2 className={styles.mono}>{title}</h2>
      <p>
        <strong>{value}</strong> {unit}
      </p>
      {latest && (
        <p>
          {day(latest.session.localDate)}
          {first && first !== latest
            ? ` · ${change(metric, first.value, latest.value)} ${day(first.session.localDate)}`
            : " · One session, nothing to compare yet"}
        </p>
      )}
      <p>
        {measured.length} of {sessions.length} {sessions.length === 1 ? "session" : "sessions"}{" "}
        measured
      </p>
    </aside>
  );
}

export function History({
  variation: key,
  metric,
  range,
  partials,
}: {
  variation: string;
  metric: Metric;
  range: LibraryRange;
  partials: boolean;
}) {
  const router = useRouter();
  const { data, error, isPending, refetch } = useLibrary(range);
  const variation = data?.variations.find((v) => v.key === key);
  const link = (next: { metric?: Metric; range?: LibraryRange; partials?: boolean }) => {
    const query = { metric, range, partials, ...next };
    const params = new URLSearchParams({ variation: key, metric: query.metric });
    if (query.range === "all") params.set("range", "all");
    if (query.partials) params.set("partials", "1");
    return `/workouts?${params}`;
  };
  const back = (
    <Link
      href={{ pathname: "/workouts", query: variation && { tab: variation.intent ?? "review" } }}
    >
      ← Workout library
    </Link>
  );
  if (!data || !variation)
    return (
      <section className={styles.library}>
        {back}
        <p role="status" className={styles.empty}>
          {error?.message ??
            (isPending
              ? "Loading sessions…"
              : "No sessions of this workout in this period. It may have been reclassified.")}
        </p>
        {error && (
          <button type="button" onClick={() => void refetch()}>
            Retry
          </button>
        )}
        {!isPending && !error && range === "recent" && (
          <Link href={link({ range: "all" })}>Search all imported runs</Link>
        )}
      </section>
    );
  const all = data.activities.filter((a) => a.variationKey === key);
  const shown = all.filter((a) => partials || !isPartial(a));
  const oldestFirst = [...shown].reverse();
  const surfaces = new Set(shown.map((a) => a.surface));
  const others = shown.some((a) => a.sets.length > 1);
  const open = (id: string) => router.push(`/workouts?activity=${id}`);
  return (
    <section className={styles.library} aria-label="Session history">
      <div className={styles.back}>{back}</div>
      <header className={styles.heading}>
        <h1>
          {variation.label}{" "}
          <span>{variation.intent ? intentLabels[variation.intent] : "Needs review"}</span>
        </h1>
        <div className={styles.controls}>
          <label>
            <span className={styles.hidden}>Period</span>
            <select
              value={range}
              onChange={(event) =>
                router.replace(link({ range: event.target.value as LibraryRange }), {
                  scroll: false,
                })
              }
            >
              <option value="recent">Last 90 days</option>
              <option value="all">All imported</option>
            </select>
          </label>
          <p>
            {variation.recovery ? `${variation.recovery} recovery` : "No recovery"} ·{" "}
            {variation.completions} full · {variation.partials} partial
          </p>
          {variation.partials > 0 && (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={partials}
                onChange={(event) =>
                  router.replace(link({ partials: event.target.checked }), { scroll: false })
                }
              />
              Include partial sessions
            </label>
          )}
        </div>
      </header>
      {error && (
        <p role="alert" className={styles.warning}>
          Showing the last loaded sessions. {error.message}
        </p>
      )}
      <nav className={styles.tabs} aria-label="Measure">
        {(Object.keys(metrics) as Metric[]).map((name) => (
          <Link
            key={name}
            replace
            scroll={false}
            href={link({ metric: name })}
            aria-current={name === metric ? "true" : undefined}
          >
            {metrics[name].label}
          </Link>
        ))}
      </nav>
      {shown.length ? (
        <>
          <div className={styles.split}>
            <HistoryChart sessions={oldestFirst} metric={metric} onSelect={open} />
            <Latest sessions={oldestFirst} metric={metric} />
          </div>
          {(surfaces.size > 1 || others) && (
            <p className={styles.caution}>
              {surfaces.size > 1 && "These sessions mix surfaces, or some have none set. "}
              {others && "Some include other sets, which are left out of the pace and heart rate."}
            </p>
          )}
          <h2>Session history</h2>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Workout</th>
                <th>Rep pace</th>
                <th className={styles.wide}>Work time</th>
                <th>Avg HR</th>
                <th>RPE</th>
                <th className={styles.wide}>Surface</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((session) => {
                const main = mainSet(session);
                if (!main) return null;
                return (
                  <tr key={session.id}>
                    <th scope="row">
                      <Link href={{ pathname: "/workouts", query: { activity: session.id } }}>
                        {day(session.localDate)} ↗
                      </Link>
                    </th>
                    <td>
                      {main.label}
                      <small>
                        {main.recovery ?? "No recovery"}
                        {main.completedReps < main.plannedReps &&
                          ` · ${main.completedReps}/${main.plannedReps} reps`}
                        {main.work.measuredReps < main.work.reps &&
                          ` · ${main.work.measuredReps} measured`}
                      </small>
                    </td>
                    <td>{pace(main.work.paceSPerKm)}</td>
                    <td className={styles.wide}>{clock(main.work.timerS)}</td>
                    <td>{heart(main.work.avgHrBpm)}</td>
                    <td>{effort(session.rpe)}</td>
                    <td className={styles.wide}>
                      {session.surface ? surfaceLabels[session.surface] : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      ) : (
        <p className={styles.empty}>
          No full completions yet. Include partial sessions to see them.
        </p>
      )}
    </section>
  );
}
