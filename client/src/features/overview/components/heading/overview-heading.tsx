import { SyncIndicator } from "@/shared/components/sync/sync-indicator";
import { type PeriodKey, shortDate } from "../../utils/format";
import shared from "../overview.module.css";
import styles from "./heading.module.css";

const part = (date: string, options: Intl.DateTimeFormatOptions) =>
  date && new Date(date).toLocaleDateString("en-GB", { timeZone: "UTC", ...options });

/** Today, or the week or month whose activities are listed. */
export function OverviewHeading({ date, period }: { date: string; period?: PeriodKey }) {
  return (
    <header className={`${shared.line} ${styles.hero}`}>
      <div>
        <div className={`${shared.mono} ${styles.kicker}`}>
          Training journal <span>/</span> {date.slice(0, 4)}
        </div>
        <h1>
          {period ? (
            <>
              {period === "week" ? "Weekly" : part(date, { month: "long" })} <span>activities</span>
            </>
          ) : (
            <>
              {part(date, { weekday: "long" })}
              <b>,</b> <span>{date && shortDate(date)}</span>
            </>
          )}
        </h1>
      </div>
      <SyncIndicator compact />
    </header>
  );
}
