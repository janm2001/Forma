import type { Health } from "@forma/contracts";
import { useSync } from "@/shared/hooks/use-sync";
import { intervalsErrors } from "@/shared/utils/intervals-errors";
import { Connection } from "./connection";
import { KeySteps } from "./key-steps";

export function IntervalsConnection({ health }: { health: Health | null }) {
  const { today, refresh } = useSync();
  const problem = !health ? "offline" : today.error?.status;
  const needsKey = problem === "missing" || problem === "rejected";
  return (
    <Connection
      name="Intervals.icu"
      purpose="Gets the workouts you send. Reads your activities, notes and fitness."
      state={problem ? "problem" : today.data ? "ok" : "unknown"}
      status={
        today.isFetching
          ? "Checking…"
          : problem
            ? intervalsErrors[problem]
            : today.data
              ? `Connected as ${today.data.athlete}`
              : "Not checked"
      }
      help={
        needsKey && (
          <KeySteps
            name="Intervals.icu settings"
            href="https://intervals.icu/settings"
            setting="INTERVALS_API_KEY"
          />
        )
      }
    >
      <button type="button" onClick={() => void refresh()} disabled={today.isFetching}>
        Check
      </button>
    </Connection>
  );
}
