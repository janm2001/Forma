import type { ActivitySummary } from "@forma/contracts";
import Link from "next/link";
import { clock, day, distance, effort, mainSet, plural } from "../../utils/format";
import styles from "../library.module.css";

export function RunRow({ run }: { run: ActivitySummary }) {
  return (
    <tr>
      <td>{day(run.localDate, true)}</td>
      <th scope="row">
        <Link href={{ pathname: "/workouts", query: { activity: run.id } }}>
          {run.name}
          <small>
            {run.summaryOnly
              ? "Summary only"
              : run.intent === "race"
                ? "Race"
                : (mainSet(run)?.label ??
                  (run.strides ? plural(run.strides, "stride") : "No reps"))}
            {run.leftOut && " · slower group"}
          </small>
        </Link>
      </th>
      <td>{distance(run.distanceM)}</td>
      <td>{clock(run.timerS)}</td>
      <td className={styles.wide}>{run.avgHrBpm ? Math.round(run.avgHrBpm) : "—"}</td>
      <td className={styles.wide}>{effort(run.rpe)}</td>
    </tr>
  );
}
