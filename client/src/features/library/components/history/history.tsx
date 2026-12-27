"use client";

// The styles that several areas share load first, so an area can change them.
import "../library.module.css";

import type { LibraryRange } from "@forma/contracts";
import Link from "next/link";
import { useLibrary } from "../../api/queries";
import { isPartial } from "../../utils/format";
import { type HistoryView, historyLink } from "../../utils/history-view";
import type { Metric } from "../../utils/metrics";
import styles from "../library.module.css";
import { HistoryHeading } from "./history-heading";
import { MetricTabs } from "./metric-tabs";
import { Sessions } from "./sessions";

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
  const { data, error, isPending, refetch } = useLibrary(range, key);
  const variation = data?.variations.find((item) => item.key === key);
  const view: HistoryView = { metric, range, partials };
  const link = (next: Partial<HistoryView>) => historyLink(key, { ...view, ...next });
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
  const shown = data.activities.filter((session) => partials || !isPartial(session));
  return (
    <section className={styles.library} aria-label="Session history">
      <div className={styles.back}>{back}</div>
      <HistoryHeading variation={variation} view={view} link={link} />
      {error && (
        <p role="alert" className={styles.warning}>
          Showing the last loaded sessions. {error.message}
        </p>
      )}
      <MetricTabs metric={metric} link={link} />
      {shown.length ? (
        <Sessions sessions={shown} metric={metric} />
      ) : (
        <p className={styles.empty}>
          No full completions yet. Include partial sessions to see them.
        </p>
      )}
    </section>
  );
}
