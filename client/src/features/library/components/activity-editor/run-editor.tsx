import type { ActivityDetail } from "@forma/contracts";
import Link from "next/link";
import styles from "../library.module.css";
import { RunForm } from "./run-form";
import { RunHeading } from "./run-heading";
import { RunLaps } from "./run-laps";

export function RunEditor({
  detail: { activity, segments },
  onSaved,
  onReload,
}: {
  detail: ActivityDetail;
  onSaved: (detail: ActivityDetail) => void;
  onReload: () => Promise<void>;
}) {
  const { variationKey } = activity;
  return (
    <section className={styles.library} aria-label="Edit run">
      <div className={styles.back}>
        <Link
          href={{
            pathname: "/workouts",
            query: variationKey ? { variation: variationKey } : { tab: "runs" },
          }}
        >
          ← {variationKey ? "Session history" : "All runs"}
        </Link>
      </div>
      <RunHeading activity={activity} />
      {segments.length ? (
        <RunLaps activity={activity} segments={segments} />
      ) : (
        <p className={styles.empty}>
          Only the summary was available for this run. Import runs again to retry the laps.
        </p>
      )}
      <RunForm activity={activity} onSaved={onSaved} onReload={onReload} />
    </section>
  );
}
