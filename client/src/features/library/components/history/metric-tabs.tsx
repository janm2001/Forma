import Link from "next/link";
import { type Metric, metrics } from "../../utils/metrics";
import styles from "../library.module.css";

export function MetricTabs({
  metric,
  link,
}: {
  metric: Metric;
  link: (next: { metric: Metric }) => string;
}) {
  return (
    <nav className={styles.tabs} aria-label="Measure">
      {(Object.keys(metrics) as Metric[]).map((name) => (
        <Link
          key={name}
          replace
          scroll={false}
          href={link({ metric: name })}
          aria-current={name === metric ? "true" : undefined}
        >
          {metrics[name].label}
        </Link>
      ))}
    </nav>
  );
}
