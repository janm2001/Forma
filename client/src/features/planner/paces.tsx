import { type Plan, plannedRaceSchema } from "@forma/contracts";
import { useState } from "react";
import { raceLabels } from "@/features/principles";
import { formatPace } from "@/features/workouts";
import { useUnsavedWarning } from "@/shared/unsaved";
import { editTimes } from "./actions";
import { formatTime, readTime } from "./format";
import styles from "./planner.module.css";
import { usePlanChange } from "./queries";
import { readTimes, TimeField, TimesFields, timeTexts } from "./times-fields";

/** The paces behind the plan. New times change every coming workout. */
export function Paces({ plan }: { plan: Plan }) {
  const { settings, pacesSPerKm, goalPaceSPerKm } = plan;
  const [editing, setEditing] = useState(false);
  const goal = settings.races.find(({ priority }) => priority === "A");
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
              <dt>Goal {goal && raceLabels[goal.race]}</dt>
              <dd>{pace(goalPaceSPerKm)}</dd>
              <dd>{formatTime(settings.goalTimeS)}</dd>
            </div>
            {plannedRaceSchema.options.map((race) => {
              const timeS = settings.timesS[race];
              return (
                <div key={race}>
                  <dt>{raceLabels[race]}</dt>
                  <dd>{pace(pacesSPerKm[race])}</dd>
                  <dd>{timeS ? formatTime(timeS) : "Calculated"}</dd>
                </div>
              );
            })}
          </dl>
          <button type="button" onClick={() => setEditing(true)}>
            New race times
          </button>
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
  return (
    <form
      onChange={() => setDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const marked = event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]');
        const goalTimeS = readTime(goalTime);
        if (marked || !goalTimeS) return marked?.focus();
        const timesS = readTimes(times);
        run(() => editTimes(plan.id, { revision: plan.revision, timesS, goalTimeS }), onClose);
      }}
    >
      <p>Every coming workout gets new paces. Past days stay as they were.</p>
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
