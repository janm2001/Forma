"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { LoadStatus } from "@/shared/components/feedback/load-status";
import { usePlans } from "../../api/queries";
import styles from "./plan-sheet.module.css";
import { Sheet } from "./sheet";

/** The whole plan on paper. The browser saves it as a PDF. */
export function PlanSheet() {
  const { data, error, refetch } = usePlans();
  const wanted = useSearchParams().get("plan");
  if (!data)
    return (
      <LoadStatus
        className={styles.empty}
        loading="Loading your plan…"
        error={error}
        onRetry={refetch}
      />
    );
  const { draft, approved } = data;
  const plan = wanted === "approved" ? approved : (draft ?? approved);
  if (!plan)
    return (
      <p className={styles.empty}>
        There is no plan to export yet. <Link href="/planner">Build one in the planner</Link>
      </p>
    );
  return <Sheet plan={plan} />;
}
