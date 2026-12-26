import type { Period } from "@forma/contracts";
import Link from "next/link";
import { duration, number, shortDate, sportColor, volume } from "./format";
import styles from "./overview.module.css";

export type PeriodKey = "week" | "month";

export function ActivityLink({ period, count }: { period: PeriodKey; count: number }) {
  return (
    <Link href={`/?activities=${period}#journal`}>
      View {count} {count === 1 ? "activity" : "activities"} ↗
    </Link>
  );
}

export function ActivityLog({
  period,
  data,
  sport,
}: {
  period: PeriodKey;
  data: Period;
  sport?: string;
}) {
  const selected = data.sports.find((s) => s.sport === sport);
  const items = data.activities.filter((a) => !selected || a.sport === selected.sport).reverse();
  return (
    <>
      <nav className={styles.filters} aria-label="Filter by sport">
        <Link
          replace
          scroll={false}
          href={{ query: { activities: period } }}
          aria-current={!selected ? "true" : undefined}
        >
          All sports<span className={styles.wide}>&nbsp;({data.activities.length})</span>
        </Link>
        {data.sports.map((s) => (
          <Link
            key={s.sport}
            replace
            scroll={false}
            href={{ query: { activities: period, sport: s.sport } }}
            aria-current={s === selected ? "true" : undefined}
          >
            {s.sport}
            <span className={styles.wide}>&nbsp;({s.count})</span>
          </Link>
        ))}
      </nav>
      <div className={styles.logTitle}>
        <h2>
          {items.length} {items.length === 1 ? "activity" : "activities"}
        </h2>
        <span>
          {selected && <>{volume(selected)} · </>}
          {duration(selected ? selected.durationS : data.durationS)}
        </span>
      </div>
      {!items.length ? (
        <p>No completed activities this {period}.</p>
      ) : (
        <table
          className={styles.log}
          aria-label={`Completed activities this ${period}, newest first`}
        >
          <thead>
            <tr>
              <th>Date</th>
              <th>Activity</th>
              <th className={styles.wide}>Sport</th>
              <th>Distance</th>
              <th>Time</th>
              <th className={styles.wide}>Gain</th>
              <th>Load</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <time dateTime={item.startLocal}>
                    {shortDate(item.startLocal.slice(0, 10))}
                    <small>{item.startLocal.slice(11, 16)}</small>
                  </time>
                </td>
                <th scope="row">
                  {item.name}
                  <small className={styles.narrow}>
                    {item.sport}
                    {item.elevationM !== null && ` · ↑ ${number(item.elevationM)} m`}
                  </small>
                </th>
                <td className={styles.wide}>
                  <i style={{ background: sportColor(item.sport) }} />
                  {item.sport}
                </td>
                <td>{item.unit === "sessions" ? "—" : volume(item)}</td>
                <td>{duration(item.durationS)}</td>
                <td className={styles.wide}>
                  {item.elevationM === null ? "—" : `${number(item.elevationM)} m`}
                </td>
                <td>{number(item.load)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className={styles.foot}>
        <Link href="/#journal">← Back to Overview</Link>
        <a href="#journal">Back to top ↑</a>
      </div>
    </>
  );
}
