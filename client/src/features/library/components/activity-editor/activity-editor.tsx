"use client";

// The styles that several areas share load first, so an area can change them.
import "../library.module.css";

import type { ActivityDetail } from "@forma/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useActivity } from "../../api/queries";
import styles from "../library.module.css";
import { RunEditor } from "./run-editor";

export function ActivityEditor({ id }: { id: string }) {
  const { data, error, refetch } = useActivity(id);
  // Keep the first response. Later reads must never reset unsaved edits.
  const [loaded, setLoaded] = useState<ActivityDetail>();
  useEffect(() => {
    if (data) setLoaded((current) => current ?? data);
  }, [data]);
  if (loaded)
    return (
      <RunEditor
        key={loaded.activity.revision}
        detail={loaded}
        onSaved={setLoaded}
        onReload={async () => {
          const latest = await refetch();
          if (latest.data) setLoaded(latest.data);
        }}
      />
    );
  return (
    <section className={styles.library}>
      <Link href="/workouts">← Workout library</Link>
      <p role="status" className={styles.empty}>
        {error?.message ?? "Loading run…"}
      </p>
      {error && (
        <button type="button" onClick={() => void refetch()}>
          Retry
        </button>
      )}
    </section>
  );
}
