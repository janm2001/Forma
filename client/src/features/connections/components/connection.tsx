import type { ReactNode } from "react";
import styles from "./connections.module.css";

type State = "ok" | "problem" | "unknown";

export function Connection({
  name,
  purpose,
  state,
  status,
  help,
  children,
}: {
  name: string;
  purpose: string;
  state: State;
  status: string;
  // Only shown while something needs fixing.
  help?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className={styles.item} aria-label={name}>
      <div>
        <div className={styles.name}>
          <h2>{name}</h2>
          <span className={styles.status} data-state={state} role="status">
            {status}
          </span>
        </div>
        <p>{purpose}</p>
      </div>
      {children}
      {state === "problem" && help && <div className={styles.help}>{help}</div>}
    </section>
  );
}
