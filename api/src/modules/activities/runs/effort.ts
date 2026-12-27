import type { Intent, Length, WorkSet } from "@forma/contracts";

const isShort = (length: Length) =>
  "distanceM" in length ? length.distanceM <= 1000 : length.durationS <= 180;

/**
 * The athlete's own rule. Garmin has RPE 2 for nearly every run, so the type of run decides. A run
 * without a rule keeps what it has.
 */
export function effortOf(intent: Intent | null, main: WorkSet | undefined): number | null {
  switch (intent) {
    case "threshold":
      return main?.parts.every(({ work }) => isShort(work)) ? 8 : 7;
    case "hills":
    case "fartlek":
      return 9;
    case "race":
      return 10;
    default:
      return null;
  }
}
