import type { Period } from "@forma/contracts";
import Link from "next/link";
import { duration, type PeriodKey, volume } from "../../utils/format";
import shared from "../overview.module.css";
import styles from "./activity-log.module.css";
import { ActivityTable } from "./activity-table";
import { SportFilter } from "./sport-filter";

/** Every activity of a week or month, for one sport or for all of them. */
export function ActivityLog({
  period,
  data,
  sport,
}: {
  period: PeriodKey;
  data: Period;
  sport?: string;
}) {
  const selected = data.sports.find((item) => item.sport === sport);
  const items = data.activities
    .filter((item) => !selected || item.sport === selected.sport)
    .reverse();
  return (
    <>
      <SportFilter period={period} data={data} selected={selected?.sport} />
      <div className={`${shared.line} ${styles.logTitle}`}>
        <h2>
          {items.length} {items.length === 1 ? "activity" : "activities"}
        </h2>
        <span>
          {selected && <>{volume(selected)} · </>}
          {duration((selected ?? data).durationS)}
        </span>
      </div>
      {items.length ? (
        <ActivityTable activities={items} period={period} />
      ) : (
        <p>No completed activities this {period}.</p>
      )}
      <div className={shared.foot}>
        <Link href="/#journal">← Back to Overview</Link>
        <a href="#journal">Back to top ↑</a>
      </div>
    </>
  );
}
