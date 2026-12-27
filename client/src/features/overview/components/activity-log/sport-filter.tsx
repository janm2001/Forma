import type { Period } from "@forma/contracts";
import Link from "next/link";
import type { PeriodKey } from "../../utils/format";
import styles from "./activity-log.module.css";

export function SportFilter({
  period,
  data: { activities, sports },
  selected,
}: {
  period: PeriodKey;
  data: Period;
  selected?: string;
}) {
  return (
    <nav className={styles.filters} aria-label="Filter by sport">
      <Link
        replace
        scroll={false}
        href={{ query: { activities: period } }}
        aria-current={!selected ? "true" : undefined}
      >
        All sports<span className={styles.wide}>&nbsp;({activities.length})</span>
      </Link>
      {sports.map(({ sport, count }) => (
        <Link
          key={sport}
          replace
          scroll={false}
          href={{ query: { activities: period, sport } }}
          aria-current={sport === selected ? "true" : undefined}
        >
          {sport}
          <span className={styles.wide}>&nbsp;({count})</span>
        </Link>
      ))}
    </nav>
  );
}
