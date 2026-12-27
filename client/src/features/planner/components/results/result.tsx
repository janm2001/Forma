import type { DayResult, PlanDay } from "@forma/contracts";
import Link from "next/link";
import { formatPace } from "@/features/workouts";
import { formatTime } from "@/shared/utils/race-time";
import { dayDate } from "../../utils/dates";
import { resultLabels } from "../../utils/results";
import styles from "./results.module.css";

/** What was planned on a past day, next to what was run. */
export function Result({ result, parts }: { result: DayResult; parts: PlanDay[] }) {
  const { status, activityId, doneOn, distanceM, label, reps, timerS } = result;
  const { paceSPerKm, plannedPaceSPerKm } = result;
  const { sign, name } = resultLabels[status];
  const planned = parts.reduce((sum, part) => sum + part.distanceM, 0);
  const km = (metres: number) => Math.round(metres / 100) / 10;
  const facts = [
    label && `You ran ${label}`,
    reps && `${reps.completed} of ${reps.planned} reps`,
    timerS !== null && formatTime(timerS),
    paceSPerKm !== null &&
      `${formatPace(paceSPerKm)}/km${plannedPaceSPerKm ? `, planned ${formatPace(plannedPaceSPerKm)}/km` : ""}`,
    distanceM > 0 && `${km(distanceM)} of ${km(planned)} km`,
  ].filter(Boolean);
  return (
    <div className={styles.result}>
      <p>
        <b>
          <span aria-hidden="true">{sign}</span> {name}
          {doneOn && ` on ${dayDate(doneOn)}`}
        </b>
      </p>
      {facts.length > 0 && <p>{facts.join(" · ")}</p>}
      {activityId && (
        <Link href={{ pathname: "/workouts", query: { activity: activityId } }}>
          Open the run ↗
        </Link>
      )}
    </div>
  );
}
