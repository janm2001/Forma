import styles from "../planner.module.css";

export function SetupFoot({
  error,
  pending,
  hasPlan,
  onCancel,
}: {
  error?: string;
  pending: boolean;
  hasPlan: boolean;
  onCancel: () => void;
}) {
  return (
    <div className={styles.foot}>
      <div role="status">
        {error ? <p className={styles.warning}>{error}</p> : pending && <p>Building your plan…</p>}
      </div>
      <button type="submit" disabled={pending}>
        Build plan ↗
      </button>
      {hasPlan && (
        <button type="button" className={styles.quiet} disabled={pending} onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
