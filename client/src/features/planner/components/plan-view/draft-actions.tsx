import type { Plan } from "@forma/contracts";
import { approvePlan, discardDraft } from "../../api/actions";
import type { PlanChange } from "../../api/queries";
import { showPlanner } from "../../utils/address";
import styles from "../planner.module.css";

export function DraftActions({
  plan,
  hasApproved,
  dirty,
  change: { pending, run },
  onSetup,
}: {
  plan: Plan;
  hasApproved: boolean;
  dirty: boolean;
  change: PlanChange;
  onSetup: () => void;
}) {
  function discard() {
    if (!window.confirm("Discard this draft and everything you changed in it?")) return;
    run(
      () => discardDraft(plan.id),
      () => showPlanner(),
    );
  }
  function approve() {
    run(
      () => approvePlan(plan.id, plan.revision),
      () => showPlanner(),
    );
  }
  return (
    <>
      <button type="button" className={styles.quiet} onClick={onSetup}>
        Races and kilometres
      </button>
      {hasApproved && (
        <button
          type="button"
          className={styles.quiet}
          onClick={() => showPlanner({ plan: "approved" })}
        >
          See approved plan
        </button>
      )}
      <button type="button" className={styles.quiet} disabled={pending} onClick={discard}>
        Discard
      </button>
      <button type="button" disabled={pending || dirty} onClick={approve}>
        {pending ? "Saving…" : "Approve plan ↗"}
      </button>
    </>
  );
}
