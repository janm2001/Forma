"use client";

// The styles that several areas share load first, so an area can change them.
import "./planner.module.css";

import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { LoadStatus } from "@/shared/components/feedback/load-status";
import { usePlans } from "../api/queries";
import { showPlanner } from "../utils/address";
import { PlanView } from "./plan-view/plan-view";
import styles from "./planner.module.css";
import { Setup } from "./setup/setup";

export function Planner({ heading }: { heading: ReactNode }) {
  const { data: plans, error, refetch } = usePlans();
  const params = useSearchParams();
  if (!plans)
    return (
      <>
        {heading}
        <LoadStatus
          className={styles.empty}
          loading="Loading your plan…"
          error={error}
          onRetry={refetch}
        />
      </>
    );
  const { draft, approved } = plans;
  const plan = params.get("plan") === "approved" ? approved : (draft ?? approved);
  if (!plan || params.get("view") === "setup")
    return (
      <>
        {heading}
        <Setup plans={plans} onDone={() => showPlanner()} />
      </>
    );
  return <PlanView key={plan.id} plan={plan} plans={plans} day={params.get("day")} />;
}
