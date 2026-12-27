import type { BlockWeek } from "@forma/contracts";
import Link from "next/link";
import { plural } from "@/features/library";
import shared from "../blocks.module.css";
import styles from "./detail.module.css";
import { WeekRow } from "./week-row";

/** Every week with its kilometres and workouts. */
export function Weeks({ weeks: all, runsFrom }: { weeks: BlockWeek[]; runsFrom: string }) {
  // A week before the first run in Forma is unknown, not a week without running.
  const weeks = all.filter(
    ({ startsOn }) => Date.parse(startsOn) + 7 * 86400000 > Date.parse(runsFrom),
  );
  const mostM = Math.max(...weeks.map(({ distanceM }) => distanceM));
  const untyped = weeks.flatMap(({ workouts }) => workouts).filter(({ intent }) => !intent).length;
  return (
    <>
      <h2>Weeks and workouts</h2>
      <p>
        Rate the workouts you remember. Open one to add a note.
        {untyped > 0 && (
          <>
            {" "}
            {plural(untyped, "workout")} without a type {untyped === 1 ? "is" : "are"} not counted.{" "}
            <Link href="/workouts?tab=review">Choose types ↗</Link>
          </>
        )}
      </p>
      <table className={`${shared.table} ${styles.weeks}`}>
        <thead>
          <tr>
            <th>Week</th>
            <th>Km</th>
            <th>Workouts</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week) => (
            <WeekRow key={week.startsOn} week={week} mostM={mostM} />
          ))}
        </tbody>
      </table>
    </>
  );
}
