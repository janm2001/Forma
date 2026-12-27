import type { ActivitySummary } from "@forma/contracts";
import Link from "next/link";
import { clock, day, effort, heart, mainSet, pace, surfaceLabels } from "../../utils/format";
import styles from "../library.module.css";

export function HistoryRow({ session }: { session: ActivitySummary }) {
  const main = mainSet(session);
  if (!main) return null;
  const { label, recovery, completedReps, plannedReps, work } = main;
  return (
    <tr>
      <th scope="row">
        <Link href={{ pathname: "/workouts", query: { activity: session.id } }}>
          {day(session.localDate)} ↗
        </Link>
      </th>
      <td>
        {label}
        <small>
          {recovery ?? "No recovery"}
          {completedReps < plannedReps && ` · ${completedReps}/${plannedReps} reps`}
          {work.measuredReps < work.reps && ` · ${work.measuredReps} measured`}
        </small>
      </td>
      <td>{pace(work.paceSPerKm)}</td>
      <td className={styles.wide}>{clock(work.timerS)}</td>
      <td>{heart(work.avgHrBpm)}</td>
      <td>{effort(session.rpe)}</td>
      <td className={styles.wide}>{session.surface ? surfaceLabels[session.surface] : "—"}</td>
    </tr>
  );
}
