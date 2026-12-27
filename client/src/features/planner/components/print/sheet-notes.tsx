import type { Plan } from "@forma/contracts";
import styles from "./plan-sheet.module.css";

export function SheetNotes({ plan: { days } }: { plan: Plan }) {
  const hasCross = days.some(({ kind }) => kind === "cross");
  return (
    <section className={styles.notes}>
      <h2>Notes</h2>
      <ul>
        <li>
          Warm-up and cool-down are not written in the schedule, but they count toward the
          kilometres. Usually that is 3 km before a workout and 2 km after it.
        </li>
        <li>AM is the morning run and PM the evening run.</li>
        <li>
          Running counts only the kilometres you run. Total is the time of all training
          {hasCross && ", with cross-training"}.
        </li>
        <li>The paces are explained on the last page.</li>
        <li>New race times change these paces. Export the plan again after you change them.</li>
      </ul>
    </section>
  );
}
