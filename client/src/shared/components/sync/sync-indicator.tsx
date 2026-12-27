"use client";

import { useEffect, useState } from "react";
import { useSync } from "../../hooks/use-sync";
import { trainingZone } from "../../hooks/use-training-date";
import styles from "./sync-indicator.module.css";

const clock = (time: number) =>
  new Date(time).toLocaleTimeString("en-GB", {
    timeZone: trainingZone,
    hour: "2-digit",
    minute: "2-digit",
  });

export function SyncIndicator({ compact = false }: { compact?: boolean }) {
  const { today, overview, fitness, refresh } = useSync();
  const queries = [today, overview, fitness];
  const pending = queries.some((query) => query.isFetching);
  const failed =
    queries.some((query) => query.isError || query.isPaused) ||
    today.data?.workouts === null ||
    today.data?.garminTraining === null;
  const [last, setLast] = useState(0);
  const updated = Math.max(...queries.map((query) => query.dataUpdatedAt));
  useEffect(() => {
    if (!pending && !failed && updated) setLast(updated);
  }, [pending, failed, updated]);
  const status = failed
    ? queries.every((query) => query.isError || query.isPaused)
      ? "Disconnected"
      : "Partial sync"
    : pending || !last
      ? "Syncing…"
      : "Synced";
  return (
    <div className={styles.sync} data-compact={compact}>
      <span role="status" data-failed={failed}>
        Intervals.icu{compact ? <br /> : " · "}
        {status}
        {last > 0 && ` ${failed ? "· Last sync " : ""}${clock(last)}`}
      </span>
      <button type="button" onClick={() => void refresh()} disabled={pending}>
        ↻ Refresh
      </button>
    </div>
  );
}
