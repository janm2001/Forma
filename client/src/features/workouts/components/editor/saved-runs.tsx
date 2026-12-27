import type { SavedRun } from "@forma/contracts";
import shared from "../workouts.module.css";
import styles from "./editor.module.css";

const states: Record<SavedRun["state"], string> = {
  POSTED: "Posted to Intervals.icu",
  FAILED: "Send failed",
  POSTING: "Check delivery",
  UNCERTAIN: "Check delivery",
};

/** The workouts of today that Forma saved. */
export function SavedRuns({
  runs,
  disabled,
  onLoad,
}: {
  runs: SavedRun[];
  disabled: boolean;
  onLoad: (run: SavedRun) => void;
}) {
  return (
    <section className={styles.saved}>
      <h3>Today in Forma</h3>
      {runs.map((run) => (
        <div key={run.id} className={shared.row}>
          <div>
            <strong>{run.name}</strong>
            <p>{run.workout.rawText}</p>
            <p>
              Revision {run.revision} · {states[run.state]}
            </p>
          </div>
          <button type="button" disabled={disabled} onClick={() => onLoad(run)}>
            Load
          </button>
        </div>
      ))}
    </section>
  );
}
