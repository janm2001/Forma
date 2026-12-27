"use client";

import { LoadStatus } from "@/shared/components/feedback/load-status";
import { useSettings } from "../api/queries";
import styles from "./settings.module.css";
import { SettingsForm } from "./settings-form";

export function Settings() {
  const { data, error, refetch } = useSettings();
  if (data) return <SettingsForm initial={data} />;
  return (
    <LoadStatus
      className={styles.empty}
      loading="Loading your settings…"
      error={error}
      onRetry={refetch}
    />
  );
}
