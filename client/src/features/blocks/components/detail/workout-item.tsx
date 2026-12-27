import type { BlockWorkout } from "@forma/contracts";
import Link from "next/link";
import { intentLabels, pace } from "@/features/library";
import { RatingButtons } from "./rating-buttons";

export function WorkoutItem({ workout }: { workout: BlockWorkout }) {
  const { id, label, intent, paceSPerKm, notes } = workout;
  // Hills and fartleks are run by feel.
  const byFeel = intent === "hills" || intent === "fartlek";
  return (
    <li>
      <div>
        <Link href={{ pathname: "/workouts", query: { activity: id } }}>{label}</Link>
        <small>
          {intent ? intentLabels[intent] : "No type yet"}
          {paceSPerKm && !byFeel && ` · ${pace(paceSPerKm)}`}
        </small>
        {notes && <p>{notes}</p>}
      </div>
      <RatingButtons workout={workout} />
    </li>
  );
}
