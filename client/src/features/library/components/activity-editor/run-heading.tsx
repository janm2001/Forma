import type { ActivitySummary } from "@forma/contracts";
import { clock, day, distance, heart, mainSet } from "../../utils/format";
import styles from "../library.module.css";

export function RunHeading({ activity }: { activity: ActivitySummary }) {
  return (
    <header className={styles.heading}>
      <h1>{mainSet(activity)?.label ?? "Run"}</h1>
      <div>
        <strong>{day(activity.localDate, true)}</strong>
        <p>
          {distance(activity.distanceM)} · {clock(activity.timerS)} · {heart(activity.avgHrBpm)}
        </p>
      </div>
    </header>
  );
}
