import type { Plan } from "@forma/contracts";
import { adjustPlan } from "../../api/actions";
import type { PlanChange } from "../../api/queries";
import { showPlanner } from "../../utils/address";

/** An approved plan is final. A copy of it can be changed as a draft. */
export function ApprovedActions({
  plan,
  isOver,
  hasDraft,
  date,
  change: { pending, run },
  onSetup,
}: {
  plan: Plan;
  isOver: boolean;
  hasDraft: boolean;
  date: string;
  change: PlanChange;
  onSetup: () => void;
}) {
  if (hasDraft)
    return (
      <button type="button" onClick={() => showPlanner()}>
        Back to the draft
      </button>
    );
  if (isOver)
    return (
      <button type="button" onClick={onSetup}>
        Build the next plan ↗
      </button>
    );
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        run(
          () => adjustPlan(plan.id, plan.revision),
          () => showPlanner({ day: date }),
        )
      }
    >
      {pending ? "Opening a draft…" : "Adjust plan ↗"}
    </button>
  );
}
