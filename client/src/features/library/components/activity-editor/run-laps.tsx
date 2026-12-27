import type { ActivitySummary, Segment } from "@forma/contracts";
import { mainSet } from "../../utils/format";
import { RepChart } from "../charts/rep-chart";
import { Laps } from "./laps";
import { RepSummary } from "./rep-summary";

/** What was run: the average rep, a chart and every lap. */
export function RunLaps({
  activity,
  segments,
}: {
  activity: ActivitySummary;
  segments: Segment[];
}) {
  const main = mainSet(activity);
  return (
    <>
      {main && <RepSummary main={main} />}
      {activity.leftOut && (
        <p>
          {activity.intent
            ? "You ran this with a slower group, so only the kilometres count. Choose another type"
            : "These reps are slower than 4:00/km, so only the kilometres count. Choose a type"}{" "}
          below to keep the workout in your history.
        </p>
      )}
      {main && <RepChart activity={activity} main={main} segments={segments} />}
      <Laps
        segments={segments}
        reps={main ? segments.filter(({ kind }) => kind === "work").length : 0}
      />
    </>
  );
}
