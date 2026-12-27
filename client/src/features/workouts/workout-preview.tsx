import { expandSteps, type WorkoutPreview, type WorkoutStep } from "@forma/contracts";
import { describeRecovery, describeTarget, measure } from "./format";
import styles from "./workouts.module.css";

const labels = {
  warmup: "Warm-up",
  cooldown: "Cool-down",
  easy: "Easy run",
  work: "Work",
  recovery: "Recovery",
};

export function Steps({ steps }: { steps: WorkoutStep[] }) {
  return (
    <ol className={styles.steps}>
      {steps.map((step) => {
        if (step.role !== "repeat") {
          return (
            <li key={step.position} className={styles.row}>
              <span>{labels[step.role]}</span>
              <strong>
                {measure(step.duration)}
                {step.inferredMinutes && <small> (inferred)</small>}
              </strong>
            </li>
          );
        }
        const { count, work, recovery, recoverAfterLast } = step;
        const target = work.target;
        const recoveries = count - (recoverAfterLast ? 0 : 1);
        return (
          <li key={step.position} className={styles.group}>
            <div className={styles.row}>
              <strong>
                {count > 1 && `${count} × `}
                {measure(work.duration)}
              </strong>
              {target && <strong>{describeTarget(target)}</strong>}
            </div>
            {recovery && (
              <div className={styles.row}>
                <span>
                  {recoveries > 1 && `${recoveries} × `}
                  {recovery.kind === "float" ? "Float" : "Recovery"}
                </span>
                <span>{describeRecovery(recovery)}</span>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function WorkoutChart({ steps }: { steps: WorkoutStep[] }) {
  const bars = expandSteps(steps);
  return (
    <div aria-hidden="true" className={styles.chart}>
      {bars.map(({ id, step: bar }) => (
        <span
          key={id}
          className={styles[bar.role]}
          title={`${labels[bar.role]} · ${measure(bar.duration)}`}
        />
      ))}
    </div>
  );
}

export function Summary({ totals }: { totals: WorkoutPreview["totals"] }) {
  return (
    <dl className={styles.summary}>
      <div className={styles.row}>
        <dt>Work</dt>
        <dd>{measure(totals.work)}</dd>
      </div>
      <div className={styles.row}>
        <dt>Recovery</dt>
        <dd>{measure(totals.recovery)}</dd>
      </div>
      <div className={styles.row}>
        <dt>Reps</dt>
        <dd>{totals.reps || "—"}</dd>
      </div>
    </dl>
  );
}
