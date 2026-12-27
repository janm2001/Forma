import { type FitnessCheck, type Plan, paceRaceSchema } from "@forma/contracts";
import { useState } from "react";
import { formatPace } from "@/features/workouts";
import { formatTime, paceLabels } from "@/shared/utils/race-time";
import shared from "../planner.module.css";
import { Evidence } from "../suggestions/evidence";
import styles from "./paces.module.css";
import { TimesForm } from "./times-form";

/** The paces behind the plan. New times change every coming workout. */
export function Paces({ plan, fitness }: { plan: Plan; fitness: FitnessCheck | null }) {
  const { settings, pacesSPerKm, goalPaceSPerKm } = plan;
  const [editing, setEditing] = useState(false);
  const goal = settings.races.find((race) => race.priority === "A");
  return (
    <section className={shared.section}>
      <h2>Your paces</h2>
      {editing ? (
        <TimesForm plan={plan} onClose={() => setEditing(false)} />
      ) : (
        <>
          <dl className={styles.paces}>
            <div>
              <dt>Goal {goal && paceLabels[goal.race]}</dt>
              <dd>{formatPace(goalPaceSPerKm)}/km</dd>
              <dd>{formatTime(settings.goalTimeS)}</dd>
            </div>
            {paceRaceSchema.options.map((race) => {
              const timeS = settings.timesS[race];
              return (
                <div key={race}>
                  <dt>{paceLabels[race]}</dt>
                  <dd>{formatPace(pacesSPerKm[race])}/km</dd>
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
