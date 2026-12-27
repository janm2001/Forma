import type { EditDay, Plan, PlanDay } from "@forma/contracts";
import { editDay } from "../../api/actions";
import type { PlanChange } from "../../api/queries";
import { oneRunKm } from "../../utils/amounts";
import styles from "../planner.module.css";

const eveningKm = 8;

/** Adds or removes the evening run, or makes one run of two easy ones. */
export function EveningRunButton({
  plan,
  day,
  second,
  change,
}: {
  plan: Plan;
  day: PlanDay;
  second?: PlanDay;
  change: PlanChange;
}) {
  const { localDate } = day;
  const oneKm = oneRunKm(second ? [day, second] : [day], plan);
  const save = (edit: Omit<EditDay, "revision" | "localDate">) =>
    change.run(() => editDay(plan.id, { revision: change.revisionOf(plan), localDate, ...edit }));
  function press() {
    if (oneKm) {
      // Strides after the morning run stay.
      const text = day.text.replace(/\d+(\.\d+)?\s*km(?=\s+easy)/i, `${oneKm}km`);
      save({
        part: 1,
        kind: "easy",
        text: text === day.text ? `${oneKm}km easy` : text,
        onlyRun: true,
      });
    } else if (second) save({ part: 2, kind: "rest", text: "" });
    else save({ part: 2, kind: "easy", text: `${eveningKm}km easy` });
  }
  return (
    <button type="button" className={styles.quiet} disabled={change.pending} onClick={press}>
      {oneKm ? `Make it one ${oneKm} km run` : second ? "Remove evening run" : "Add evening run"}
    </button>
  );
}
