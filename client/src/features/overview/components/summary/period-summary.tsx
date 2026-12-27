import type { Period } from "@forma/contracts";
import { duration, shortDate, sportColor, volume } from "../../utils/format";
import { ActivityLink } from "../activity-log/activity-link";
import shared from "../overview.module.css";
import { Durations } from "./durations";
import styles from "./summary.module.css";
import { Totals } from "./totals";

export function PeriodSummary({ period, weekly = false }: { period: Period; weekly?: boolean }) {
  const count = period.activities.length;
  return (
    <section>
      <div className={shared.row}>
        <h2>{weekly ? "Weekly" : "Monthly"} totals</h2>
        <span>Since {shortDate(period.start)}</span>
      </div>
      <Totals period={period} />
      {count === 0 ? (
        <p>No completed activities.</p>
      ) : (
        <>
          <Durations period={period} weekly={weekly} />
          {period.sports.map((sport) => (
            <div className={`${shared.line} ${styles.sport}`} key={sport.sport}>
              <strong>
                <i style={{ background: sportColor(sport.sport) }} />
                {sport.sport}
              </strong>
              <span>{volume(sport)}</span>
              <b>{duration(sport.durationS)}</b>
            </div>
          ))}
          {period.incomplete && (
            <p className={shared.note}>
              Some measurements are missing. Totals include available values only.
            </p>
          )}
          <div className={shared.foot}>
            <ActivityLink period={weekly ? "week" : "month"} count={count} />
          </div>
        </>
      )}
    </section>
  );
}
