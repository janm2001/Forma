import type { ActivitySummary, Intent } from "@forma/contracts";
import { useState, useTransition } from "react";
import { classify } from "../api/actions";
import { useRefreshLibrary } from "../api/queries";

/** Sets the type of one or more runs. */
export function useClassify() {
  const refresh = useRefreshLibrary();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function choose(intent: Intent, runs: Pick<ActivitySummary, "id" | "revision">[]) {
    setError("");
    start(async () => {
      const result = await classify({
        intent,
        activities: runs.map(({ id, revision }) => ({ id, revision })),
      });
      if ("error" in result) setError(result.error);
      await refresh();
    });
  }
  return { pending, error, choose };
}
