import type { Intent, Variation } from "@forma/contracts";
import Link from "next/link";
import { intentLabels } from "../utils/format";
import styles from "./library.module.css";

/** One tab per kind of workout, then races, all runs and the workouts of the planner. */
export function LibraryTabs({
  groups,
  current,
}: {
  groups: Map<string, Variation[]>;
  current: string;
}) {
  const titles: Record<string, string> = {
    review: `Needs review (${groups.get("review")?.length})`,
    runs: "All runs",
    races: "Races",
    library: "Library",
  };
  return (
    <nav className={styles.tabs} aria-label="Workout categories">
      {[...groups.keys(), "races", "runs", "library"].map((key) => (
        <Link
          key={key}
          replace
          scroll={false}
          href={{ pathname: "/workouts", query: { tab: key } }}
          aria-current={current === key ? "true" : undefined}
        >
          {titles[key] ?? intentLabels[key as Intent]}
        </Link>
      ))}
    </nav>
  );
}
