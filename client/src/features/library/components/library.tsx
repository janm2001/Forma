"use client";

// The styles that several areas share load first, so an area can change them.
import "./library.module.css";

import { useLibrary } from "../api/queries";
import { groupVariations } from "../utils/variations";
import { Catalog } from "./catalog/catalog";
import { ImportBar } from "./import/import-bar";
import { QuickEntry } from "./import/quick-entry";
import styles from "./library.module.css";
import { LibraryTabs } from "./library-tabs";
import { Races } from "./races/races";
import { Runs } from "./runs/runs";
import { Variations } from "./variations/variations";

export function WorkoutLibrary({ tab, year }: { tab?: string; year?: string }) {
  const { data: library, error, isPending, refetch } = useLibrary("all");
  const groups = groupVariations(library?.variations ?? []);
  const isKnown =
    tab === "runs" || tab === "races" || tab === "library" || (tab && groups.has(tab));
  const current =
    (isKnown ? tab : [...groups.keys()][0]) ?? (library?.total === 0 ? "library" : "runs");
  const items = groups.get(current);
  return (
    <section className={styles.library} aria-label="Workout library">
      <QuickEntry />
      <ImportBar library={library} />
      {error && (
        <p role="alert" className={styles.warning}>
          {library && "Showing the last loaded runs. "}
          {error.message}{" "}
          <button type="button" onClick={() => void refetch()}>
            Retry
          </button>
        </p>
      )}
      {isPending && <p className={styles.empty}>Loading your workouts…</p>}
      {library?.total === 0 && (
        <p className={styles.empty}>
          No runs yet. Import new runs reads the last 90 days from Garmin Connect. Import last year
          reads 12 months.
        </p>
      )}
      {library && (
        <>
          <LibraryTabs groups={groups} current={current} />
          {items ? (
            <Variations key={current} items={items} library={library} />
          ) : current === "races" ? (
            <Races />
          ) : current === "library" ? (
            <Catalog />
          ) : (
            <Runs year={year} />
          )}
        </>
      )}
    </section>
  );
}
