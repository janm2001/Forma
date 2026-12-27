"use client";

import type { Plan, PlanDay, Plans } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useTransition } from "react";
import { request } from "@/shared/api/request";
import type { PlansResult } from "./actions";

const queryKey = ["plans"];

export function usePlans() {
  return useQuery<Plans>({
    queryKey,
    queryFn: ({ signal }) => request("/api/planning/plans", "refresh", { signal }),
    refetchInterval: false,
  });
}

/** Runs one change and shows the plans that come back. */
export function usePlanChange() {
  const client = useQueryClient();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  function run(
    action: () => Promise<PlansResult>,
    done?: (plans: Plans) => void,
    failed?: () => void,
  ) {
    setError(undefined);
    start(async () => {
      const result = await action().catch(() => ({
        error: "Couldn’t confirm the change. Reload the page to check.",
        code: undefined,
      }));
      if ("data" in result) {
        client.setQueryData(queryKey, result.data);
        done?.(result.data);
        return;
      }
      setError(result.error);
      failed?.();
      if (result.code === "stalePlan") await client.invalidateQueries({ queryKey });
    });
  }
  /** The page can be a moment behind when one change follows another. */
  const revisionOf = ({ id, revision }: Plan) => {
    const plans = client.getQueryData<Plans>(queryKey);
    return [plans?.draft, plans?.approved].find((plan) => plan?.id === id)?.revision ?? revision;
  };
  return { pending, error, run, revisionOf };
}
export type PlanChange = ReturnType<typeof usePlanChange>;

/** What the approved plan has for today. Some days have two runs. */
export function plannedToday({ approved, localDate }: Plans): PlanDay[] {
  return approved?.days.filter((day) => day.localDate === localDate) ?? [];
}
