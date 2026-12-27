import type { Period } from "@forma/contracts";
import Link from "next/link";
import { duration, number, type PeriodKey } from "../../utils/format";
import { ActivityLink } from "../activity-log/activity-link";
import shared from "../overview.module.css";
import styles from "./heading.module.css";

/** This month in one line, or the way to the other list of activities. */
export function OverviewStrip({ month, period }: { month?: Period; period?: PeriodKey }) {
  const other = period === "month" ? "week" : "month";
  return (
    <div className={`${shared.line} ${styles.strip}`}>
      {period ? (
        <>
          <Link href="/#journal">← Overview</Link>
          <Link href={`/?activities=${other}#journal`}>This {other} →</Link>
        </>
      ) : (
        <>
          <span className={shared.mono}>This month</span>
          {month && (
            <>
              <code>
                <b>›</b> {duration(month.durationS)} <span>· Load {number(month.load)}</span>
              </code>
              <ActivityLink period="month" count={month.activities.length} />
            </>
          )}
        </>
      )}
    </div>
  );
}
