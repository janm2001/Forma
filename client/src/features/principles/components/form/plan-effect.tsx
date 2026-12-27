import type { JournalEntry } from "@forma/contracts";
import { usePrincipleEffect } from "../../hooks/use-principle-effect";
import type { PrincipleFormState } from "../../schemas/principle-form";
import { describeEffect, shortDate, shownChanges } from "../../utils/effect";
import shared from "../principles.module.css";
import styles from "./form.module.css";

/** Shows what a principle does to the plan before it is saved. */
export function PlanEffect({ entry, form }: { entry: JournalEntry; form: PrincipleFormState }) {
  const { step, races, isShown, effect, error, pending } = usePrincipleEffect(entry, form);
  if (!isShown) return null;
  function describe() {
    if (error) return error.message;
    if (effect === undefined) return "Comparing plans…";
    return effect
      ? describeEffect(effect, step, races)
      : "Create a plan to see what this principle changes.";
  }
  return (
    <section className={styles.effect} aria-label="What this changes" aria-busy={pending}>
      <h3 className={shared.mono}>What this changes</h3>
      <p role="status">{describe()}</p>
      {!error && effect && effect.changes.length > 0 && (
        <ul>
          {shownChanges(effect).map(({ localDate, before, after }) => (
            <li key={localDate}>
              <span>{shortDate(localDate)}</span>
              <span>
                {before || "Nothing"} → {after || "Nothing"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
