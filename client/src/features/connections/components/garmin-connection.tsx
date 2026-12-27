import type { Health } from "@forma/contracts";
import { intervalsErrors } from "@/shared/utils/intervals-errors";
import { useGarminCheck } from "../api/queries";
import { Connection } from "./connection";
import { KeySteps } from "./key-steps";

export function GarminConnection({ health }: { health: Health | null }) {
  const check = useGarminCheck();
  const configured = health?.garminConfigured;
  const problem = !health
    ? intervalsErrors.offline
    : !configured
      ? "No key yet"
      : check.error?.message;
  return (
    <Connection
      name="Garmin Connect"
      purpose="Imports your runs with their laps. Forma never writes to Garmin."
      state={problem ? "problem" : check.isSuccess ? "ok" : "unknown"}
      status={
        check.isPending ? "Checking…" : (problem ?? (check.isSuccess ? "Connected" : "Not checked"))
      }
      help={
        health && (
          <KeySteps
            name="the Garmin Personal API"
            href="https://developer.garmin.com/gc-developer-program/personal/personal-faq/"
            setting="GARMIN_API_KEY"
          />
        )
      }
    >
      <button
        type="button"
        onClick={() => check.mutate()}
        disabled={check.isPending || !configured}
      >
        Check
      </button>
    </Connection>
  );
}
