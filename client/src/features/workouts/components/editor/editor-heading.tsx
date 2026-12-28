import type { SessionRef } from "@forma/contracts";
import styles from "../workouts.module.css";

export function EditorHeading({
  today,
  session,
  onNew,
}: {
  today: string;
  session?: SessionRef;
  onNew: () => void;
}) {
  return (
    <>
      <div className={styles.row}>
        <h2>{session ? "Edit workout" : "Create workout"}</h2>
        <span className={styles.hint}>Today, {today}</span>
      </div>
      {session && (
        <div className={styles.row}>
          <p>Revision {session.revision}</p>
          <button type="button" onClick={onNew}>
            New workout
          </button>
        </div>
      )}
    </>
  );
}
