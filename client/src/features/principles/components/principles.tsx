"use client";

// The styles that several areas share load first, so an area can change them.
import "./principles.module.css";

import { LoadStatus } from "@/shared/components/feedback/load-status";
import { useJournal } from "../api/queries";
import { Journal } from "./journal/journal";
import styles from "./principles.module.css";

export function Principles({ item }: { item?: string }) {
  const { data, error, refetch } = useJournal();
  if (data) return <Journal journal={data} item={item} onRefresh={refetch} />;
  return (
    <LoadStatus
      className={styles.empty}
      loading="Loading your principles…"
      error={error}
      onRetry={refetch}
    />
  );
}
