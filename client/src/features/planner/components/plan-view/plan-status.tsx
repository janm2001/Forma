import type { Plan, Plans } from "@forma/contracts";
import Link from "next/link";
import { useState } from "react";
import { formatTime } from "@/shared/utils/race-time";
import { usePlanChange } from "../../api/queries";
import shared from "../planner.module.css";
import { ApprovedActions } from "./approved-actions";
import { DraftActions } from "./draft-actions";
import styles from "./plan-view.module.css";
import { SickForm } from "./sick-form";

function describe({ state, settings: { sick, goalTimeS } }: Plan, { draft }: Plans) {
  if (state === "DRAFT") {
    const before = sick.find(({ goalBeforeS }) => goalBeforeS)?.goalBeforeS;
    return before
      ? `Draft. Goal ${formatTime(goalTimeS)} instead of ${formatTime(before)}.`
      : "Draft";
  }
  return draft ? "Approved plan. A draft is open." : "Approved plan";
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
  const [isSick, setIsSick] = useState(false);
  const isDraft = plan.state === "DRAFT";
  const today = plans.localDate;
  const isOver = plan.settings.races.every(({ localDate }) => localDate < today);
  // One draft at a time, and a plan that is over has no days left.
  const canBeSick = !isOver && (isDraft || !plans.draft);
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
      {canBeSick && (
        <button
          type="button"
          className={shared.quiet}
          aria-expanded={isSick}
          disabled={dirty}
          onClick={() => setIsSick(!isSick)}
        >
          I’m sick
        </button>
      )}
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
          isOver={isOver}
          hasDraft={!!plans.draft}
          date={date}
          change={change}
          onSetup={onSetup}
        />
      )}
      {isSick && canBeSick && (
        <SickForm plan={plan} today={today} onClose={() => setIsSick(false)} />
      )}
    </div>
  );
}
