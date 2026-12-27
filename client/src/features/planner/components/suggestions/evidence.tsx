import type { FitnessCheck } from "@forma/contracts";
import Link from "next/link";
import { formatTime } from "@/shared/utils/race-time";
import { shortDate } from "../../utils/dates";
import styles from "./suggestions.module.css";

/** The runs behind the numbers. */
export function Evidence({ fitness }: { fitness: FitnessCheck }) {
  if (!fitness.evidence.length)
    return (
      <p>No race in the last 8 weeks and no full threshold workout outside in the last 6 weeks.</p>
    );
  return (
    <table className={styles.evidence}>
      <thead>
        <tr>
          <th>Run</th>
          <th>Date</th>
          <th>10K it points to</th>
        </tr>
      </thead>
      <tbody>
        {fitness.evidence.map(({ activityId, localDate, kind, label, tenKS }) => (
          <tr key={activityId}>
            <th scope="row">
              <Link href={{ pathname: "/workouts", query: { activity: activityId } }}>
                {kind === "race" ? "Race" : "Threshold"} · {label}
              </Link>
            </th>
            <td>{shortDate(localDate)}</td>
            <td>{formatTime(tenKS)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
