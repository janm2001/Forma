import styles from "./page-heading.module.css";
import type { pages } from "./pages";

const viewBoxes = {
  athlete: "92 8 534 504",
  shoes: "782 110 680 314",
  coach: "1120 565 410 390",
  coaching: "778 562 756 387",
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
  if ("label" in page)
    return (
      <div className={`${styles.heading} ${styles.labelled}`}>
        <div>
          <p className={styles.label}>{page.label}</p>
          <h1>
            {page.lead} <span>{title}</span>
          </h1>
        </div>
        <div className={styles.art}>
          <svg
            aria-hidden="true"
            viewBox={viewBoxes[illustration]}
            preserveAspectRatio="xMidYMax meet"
          >
            <image href="/assets/athletics.png" width="1536" height="1024" />
          </svg>
        </div>
      </div>
    );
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
