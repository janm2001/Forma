import type { ActivitySummary } from "@forma/contracts";
import { pace } from "../../utils/format";

/** Says where the distance of a treadmill run comes from, and how to correct it. */
export function TreadmillHint({ activity: { treadmill, sets } }: { activity: ActivitySummary }) {
  const source = !treadmill
    ? "The watch only estimates this distance."
    : treadmill.source === "garmin"
      ? "The laps follow the distance you set in Garmin."
      : treadmill.of === "reps"
        ? `Your note sets the reps to ${pace(treadmill.paceSPerKm)}.`
        : `Your note sets this run to ${pace(treadmill.paceSPerKm)} on average.`;
  return (
    <small>
      {source}{" "}
      {treadmill?.source !== "note" &&
        `Write your real average pace here, such as ${sets.length ? "3:20/km for the reps, or " : ""}avg 4:10/km for the whole run.`}
    </small>
  );
}
