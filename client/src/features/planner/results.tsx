import type { DayResult, PlanDay } from "@forma/contracts";
import Link from "next/link";
import { formatPace } from "@/features/workouts";
import { formatTime } from "@/shared/race-time";
import { dayDate } from "./format";
import styles from "./planner.module.css";

/** Each result has its own sign, so it never depends on colour. */
export const resultLabels: Record<DayResult["status"], { sign: string; name: string }> = {
  done: { sign: "✓", name: "Done" },
  short: { sign: "◐", name: "Cut short" },
  changed: { sign: "≠", name: "Changed" },
  missed: { sign: "×", name: "Missed" },
};

export function ResultKey() {
  return (
    <p className={styles.key}>
      {Object.values(resultLabels).map(({ sign, name }) => (
        <span key={name}>
          <b aria-hidden="true">{sign}</b> {name}
        </span>
      ))}
    </p>
  );
}

const pace = (seconds: number) => `${formatPace(Math.round(seconds))}/km`;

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
    timerS !== null && formatTime(Math.round(timerS)),
    paceSPerKm !== null &&
      `${pace(paceSPerKm)}${plannedPaceSPerKm ? `, planned ${pace(plannedPaceSPerKm)}` : ""}`,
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
        <Link href={{ pathname: "/workouts", query: { activity: activityId } }}>Open the run ↗</Link>
      )}
    </div>
  );
}
