import type { Plan, Plans } from "@forma/contracts";
import Link from "next/link";
import { usePlanChange } from "../../api/queries";
import shared from "../planner.module.css";
import { ApprovedActions } from "./approved-actions";
import { DraftActions } from "./draft-actions";
import styles from "./plan-view.module.css";

function describe(plan: Plan, { approved, draft }: Plans) {
  if (plan.state === "DRAFT")
    return approved
      ? "This is a draft. Your approved plan stays active until you approve this one."
      : "This is a draft. Change what you don’t like, then approve it.";
  return draft
    ? "This is your approved plan. It stays active until you approve the draft."
    : "This plan is approved and final. Adjust it to change days, kilometres or races.";
}

/** Says whether the plan counts already, and offers what can happen next. */
export function PlanStatus({
  plan,
  plans,
  date,
  dirty,
  onSetup,
}: {
  plan: Plan;
  plans: Plans;
  date: string;
  dirty: boolean;
  onSetup: () => void;
}) {
  const change = usePlanChange();
  const isDraft = plan.state === "DRAFT";
  return (
    <div className={styles.strip}>
      <p role="status">
        {change.error ? (
          <span className={shared.warning}>{change.error}</span>
        ) : (
          describe(plan, plans)
        )}
      </p>
      <Link
        className={shared.quiet}
        href={{ pathname: "/planner/print", query: isDraft ? {} : { plan: "approved" } }}
      >
        Export PDF
      </Link>
      {isDraft ? (
        <DraftActions
          plan={plan}
          hasApproved={!!plans.approved}
          dirty={dirty}
          change={change}
          onSetup={onSetup}
        />
      ) : (
        <ApprovedActions
          plan={plan}
          today={plans.localDate}
          hasDraft={!!plans.draft}
          date={date}
          change={change}
          onSetup={onSetup}
        />
      )}
    </div>
  );
}
