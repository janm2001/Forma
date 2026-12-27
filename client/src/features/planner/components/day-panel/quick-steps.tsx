import type { Plan, PlanDay } from "@forma/contracts";
import type { PlanChange } from "../../api/queries";
import { useQuickSteps } from "../../hooks/use-quick-steps";
import { amount, type Unit } from "../../utils/amounts";
import { stepsOf } from "../../utils/steps";
import shared from "../planner.module.css";
import styles from "./day-panel.module.css";

/** Adds or removes a rep or a kilometre with one press. */
export function QuickSteps({
  plan,
  part,
  name,
  unit,
  change,
}: {
  plan: Plan;
  part: PlanDay;
  name?: string;
  unit: Unit;
  change: PlanChange;
}) {
  const [text, setText] = useQuickSteps(plan, part, change);
  const { kind } = part;
  // Before the answer arrives, an easy run takes as long per kilometre as it did.
  const time = (km: string) =>
    amount(
      [{ distanceM: 0, durationS: (part.durationS * parseInt(km, 10) * 1000) / part.distanceM }],
      unit,
    );
  return stepsOf({ kind, text }).map(({ id, name: step, label, less, more }) => (
    <fieldset key={id} className={styles.step} aria-label={name ?? "Workout"}>
      {name && <span className={shared.mono}>{name}</span>}
      <button
        type="button"
        aria-label={`One ${step} less`}
        disabled={!less}
        onClick={() => less && setText(less)}
      >
        −
      </button>
      <strong aria-live="polite">{kind === "easy" && unit === "min" ? time(label) : label}</strong>
      <button
        type="button"
        aria-label={`One ${step} more`}
        disabled={!more}
        onClick={() => more && setText(more)}
      >
        +
      </button>
    </fieldset>
  ));
}
