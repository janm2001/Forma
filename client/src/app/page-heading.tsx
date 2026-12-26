import styles from "./page-heading.module.css";
import type { pages } from "./pages";

const viewBoxes = {
  athlete: "92 8 534 504",
  shoes: "782 110 680 314",
  coach: "1120 565 410 390",
  runners: "0 580 764 354",
};

export function PageHeading({
  page,
  compact,
}: {
  compact?: boolean;
  page: (typeof pages)[keyof typeof pages];
}) {
  const { title, illustration } = page;
  return (
    <div className={compact ? `${styles.heading} ${styles.compact}` : styles.heading}>
      <h1>
        {title}
        <span>.</span>
      </h1>
      <div className={styles.art}>
        <svg aria-hidden="true" viewBox={viewBoxes[illustration]} className={styles[illustration]}>
          <image href="/assets/athletics.png" width="1536" height="1024" />
        </svg>
      </div>
    </div>
  );
}
