import type { Activity, PlanDay } from "@forma/contracts";
import Link from "next/link";
import type { CalendarWorkout } from "../../utils/format";
import shared from "../overview.module.css";
import styles from "./agenda.module.css";
import { CalendarSession } from "./calendar-session";
import { CompletedToday } from "./completed-today";
import { PlannedSession } from "./planned-session";
import { Runner } from "./runner";

export function Today({
  workouts,
  planned,
  completed,
}: {
  // Null while the calendar can't be read.
  workouts?: CalendarWorkout[] | null;
  planned: PlanDay[];
  completed?: Activity[];
}) {
  const isEmpty = !workouts?.length && (workouts === null || !planned.length);
  return (
    <section className={styles.session}>
      <div className={shared.row}>
        <span className={shared.mono}>Today’s session</span>
        <Link href="/workouts?view=create">＋ Create workout</Link>
      </div>
      {isEmpty && (
        <div className={styles.featured}>
          {workouts === null ? (
            <p>Calendar unavailable. Check Intervals.icu before adding a run.</p>
          ) : (
            workouts && <h2>No workout planned</h2>
          )}
          <Runner />
        </div>
      )}
      {workouts?.map((workout, index) => (
        <CalendarSession key={workout.id} workout={workout} withRunner={index === 0} />
      ))}
      {planned.map((day, index) => (
        <PlannedSession
          key={day.part}
          day={day}
          when={planned.length > 1 ? (day.part === 2 ? ", evening" : ", morning") : ""}
          withRunner={!workouts?.length && !index}
        />
      ))}
      {completed && <CompletedToday activities={completed} />}
    </section>
  );
}
