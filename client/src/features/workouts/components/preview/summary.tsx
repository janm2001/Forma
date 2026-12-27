import type { WorkoutPreview } from "@forma/contracts";
import { measure } from "../../utils/format";
import shared from "../workouts.module.css";
import styles from "./preview.module.css";

export function Summary({ totals }: { totals: WorkoutPreview["totals"] }) {
  return (
    <dl className={styles.summary}>
      <div className={shared.row}>
        <dt>Work</dt>
        <dd>{measure(totals.work)}</dd>
      </div>
      <div className={shared.row}>
        <dt>Recovery</dt>
        <dd>{measure(totals.recovery)}</dd>
      </div>
      <div className={shared.row}>
        <dt>Reps</dt>
        <dd>{totals.reps || "—"}</dd>
      </div>
    </dl>
  );
}
