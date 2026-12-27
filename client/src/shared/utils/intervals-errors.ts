import type { Connection } from "@forma/contracts";

export type IntervalsFailure = Exclude<Connection["status"], "connected"> | "offline";

/** Why Intervals.icu can't be read, and what to do about it. */
export const intervalsErrors: Record<IntervalsFailure, string> = {
  missing: "Add INTERVALS_API_KEY to api/.env and restart Forma.",
  rejected: "Access denied. Check your Intervals.icu key and permissions.",
  limited: "Intervals.icu rate limit reached. Try again later.",
  unavailable: "Couldn’t read Intervals.icu. Check your connection and retry.",
  offline: "Can’t reach the local API. Restart Forma and retry.",
};
