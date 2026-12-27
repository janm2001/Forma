import { type FitnessCheck, type Plan, paceRaceSchema } from "@forma/contracts";
import { useState } from "react";
import {
  readTimes,
  TimeField,
  TimesFields,
  timeTexts,
  useRefreshSettings,
} from "@/features/settings";
import { formatPace } from "@/features/workouts";
import { formatTime, paceLabels, readTime } from "@/shared/race-time";
import { useUnsavedWarning } from "@/shared/unsaved";
import { editTimes } from "./actions";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";
import { Evidence } from "./suggestions";

/** The paces behind the plan. New times change every coming workout. */
export function Paces({ plan, fitness }: { plan: Plan; fitness: FitnessCheck | null }) {
  const { settings, pacesSPerKm, goalPaceSPerKm } = plan;
  const [editing, setEditing] = useState(false);
  const goal = settings.races.find((race) => race.priority === "A");
  const pace = (seconds: number) => `${formatPace(Math.round(seconds))}/km`;
  return (
    <section className={styles.section}>
      <h2>Your paces</h2>
      {editing ? (
        <TimesForm plan={plan} onClose={() => setEditing(false)} />
      ) : (
        <>
          <dl className={styles.paces}>
            <div>
              <dt>Goal {goal && paceLabels[goal.race]}</dt>
              <dd>{pace(goalPaceSPerKm)}</dd>
              <dd>{formatTime(settings.goalTimeS)}</dd>
            </div>
            {paceRaceSchema.options.map((race) => {
              const timeS = settings.timesS[race];
              return (
                <div key={race}>
                  <dt>{paceLabels[race]}</dt>
                  <dd>{pace(pacesSPerKm[race])}</dd>
                  <dd>{timeS ? formatTime(timeS) : "Calculated"}</dd>
                </div>
              );
            })}
          </dl>
          {plan.state === "DRAFT" && (
            <button type="button" onClick={() => setEditing(true)}>
              New race times
            </button>
          )}
          {fitness && (
            <details className={styles.evidenceList}>
              <summary>What your recent runs say</summary>
              <Evidence fitness={fitness} />
            </details>
          )}
        </>
      )}
    </section>
  );
}

function TimesForm({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { settings } = plan;
  const [times, setTimes] = useState(() => timeTexts(settings.timesS));
  const [goalTime, setGoalTime] = useState(formatTime(settings.goalTimeS));
  const [dirty, setDirty] = useState(false);
  const [discard] = useState(() => () => setDirty(false));
  useUnsavedWarning(dirty, discard);
  const { pending, error, run } = usePlanChange();
  const refreshSettings = useRefreshSettings();
  return (
    <form
      onChange={() => setDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const marked = event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]');
        const goalTimeS = readTime(goalTime);
        if (marked || !goalTimeS) return marked?.focus();
        const timesS = readTimes(times);
        run(
          () => editTimes(plan.id, { revision: plan.revision, timesS, goalTimeS }),
          () => {
            void refreshSettings();
            onClose();
          },
        );
      }}
    >
      <p>
        Every coming workout gets new paces. Past days stay as they were. Settings keeps these times
        too.
      </p>
      <div className={styles.fields}>
        <TimeField label="Goal time" value={goalTime} required onChange={setGoalTime} />
        <TimesFields times={times} onChange={setTimes} />
      </div>
      <div className={styles.foot}>
        <div role="status">{error && <p className={styles.warning}>{error}</p>}</div>
        <button type="submit" disabled={pending || !dirty}>
          {pending ? "Saving…" : "Save times"}
        </button>
        <button type="button" className={styles.quiet} disabled={pending} onClick={onClose}>
          Cancel
        </button>
      </div>
    </form>
  );
}
