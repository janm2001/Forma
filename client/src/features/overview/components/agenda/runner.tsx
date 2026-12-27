import styles from "./agenda.module.css";

export function Runner() {
  return (
    <div className={styles.runner} aria-hidden="true">
      <svg
        aria-hidden="true"
        viewBox="0 0 500 230"
        fill="none"
        stroke="var(--secondary)"
        opacity=".4"
      >
        <path d="M16 132Q76 105 165 116M84 94Q104 87 159 88M327 172Q403 158 492 168" />
      </svg>
      <svg aria-hidden="true" viewBox="92 8 534 504">
        <image href="/assets/athletics.png" width="1536" height="1024" />
      </svg>
    </div>
  );
}
