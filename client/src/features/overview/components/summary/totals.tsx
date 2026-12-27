import type { Period } from "@forma/contracts";
import { duration, number } from "../../utils/format";
import styles from "./summary.module.css";

export function Totals({
  period: { durationS, activities, load, elevationM },
}: {
  period: Period;
}) {
  return (
    <dl className={styles.totals}>
      <div>
        <dt>Time</dt>
        <dd>{duration(durationS)}</dd>
      </div>
      <div>
        <dt>Activities</dt>
        <dd>{activities.length}</dd>
      </div>
      <div>
        <dt>Load</dt>
        <dd>{number(load)}</dd>
      </div>
      <div>
        <dt>Gain</dt>
        <dd>
          {number(elevationM)}
          {elevationM !== null && " m"}
        </dd>
      </div>
    </dl>
  );
}
