import type { ImportRange, ImportStatus } from "@forma/contracts";
import { ServiceUnavailableException } from "@nestjs/common";
import type { GarminActivity } from "../services/garmin.service";

const mostFailures = 50;

export const blankStatus = (range: ImportRange, state: ImportStatus["state"]): ImportStatus => ({
  state,
  range,
  total: null,
  checked: 0,
  imported: 0,
  existing: 0,
  summaryOnly: 0,
  duplicates: 0,
  races: 0,
  notes: 0,
  failed: 0,
  failures: [],
  message: null,
});

export function addFailure({ failures }: ImportStatus, run: GarminActivity, message: string) {
  if (failures.length < mostFailures)
    failures.push({
      name: run.activityName,
      localDate: run.startTimeLocal.slice(0, 10),
      message,
    });
}

export const codeOf = (error: unknown) =>
  error instanceof ServiceUnavailableException
    ? (error.getResponse() as { code?: string }).code
    : undefined;
/** These would fail for every other run too. */
export const stopsImport = (error: unknown) =>
  ["limited", "rejected", "missing"].includes(codeOf(error) ?? "");
