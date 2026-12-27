import type { CatalogWorkout } from "@forma/contracts";
import Link from "next/link";
import { openInWorkouts } from "@/features/planner";
import { day, distance, pace, plural } from "../../utils/format";
import styles from "./catalog.module.css";

export function WorkoutDetail({ workout }: { workout: CatalogWorkout }) {
  const { resolvedText, distanceM, durationS, sources, done, note } = workout;
  return (
    <dl className={styles.facts}>
      <div>
        <dt>With your paces now</dt>
        <dd>
          {resolvedText}
          <small>
            {distance(distanceM)}, about {Math.round(durationS / 60)} min
          </small>
          <Link href={openInWorkouts(workout)}>Open in Create workout ↗</Link>
        </dd>
      </div>
      <div>
        <dt>Your results</dt>
        <dd>
          {done ? (
            <>
              {plural(done.sessions, "run")} of this type with reps of similar length. The last one
              was on {day(done.lastDate, true)}
              {done.paceSPerKm !== null && ` at ${pace(done.paceSPerKm)}`}.
              <Link href={{ pathname: "/workouts", query: { variation: done.variationKey } }}>
                See your progress ↗
              </Link>
            </>
          ) : (
            "You haven’t done anything like this yet."
          )}
        </dd>
      </div>
      <div>
        <dt>Source</dt>
        <dd>
          {note}
          {sources.length === 0 && !note && "A standard workout of the planner."}
          {sources.map(({ name, href }) => (
            <Link key={href} href={href} target={href.startsWith("/") ? undefined : "_blank"}>
              {name} ↗
            </Link>
          ))}
        </dd>
      </div>
    </dl>
  );
}
