import type { BlockWeek } from "@forma/contracts";
import { day, plural } from "@/features/library";
import styles from "./detail.module.css";
import { WorkoutItem } from "./workout-item";

export function WeekRow({
  week: { startsOn, toRace, distanceM, workouts },
  mostM,
}: {
  week: BlockWeek;
  // The highest week, which has the longest bar.
  mostM: number;
}) {
  return (
    <tr>
      <th scope="row">
        {day(startsOn)}
        <small>{toRace ? `${plural(toRace, "week")} to go` : "Race week"}</small>
      </th>
      <td className={styles.km}>
        {Math.round(distanceM / 1000)}
        <span aria-hidden="true" style={{ width: `${(100 * distanceM) / (mostM || 1)}%` }} />
      </td>
      <td>
        {workouts.length > 0 && (
          <ul className={styles.workouts}>
            {workouts.map((workout) => (
              <WorkoutItem key={workout.id} workout={workout} />
            ))}
          </ul>
        )}
      </td>
    </tr>
  );
}
