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
        {error ? (
          <p className={styles.warning}>{error}</p>
        ) : (
          <p>
            {pending
              ? "Building your plan…"
              : hasPlan
                ? "You get a new draft. Past days stay. Days you changed stay too, unless you pick another race distance."
                : "You get a draft. Nothing counts until you approve it."}
          </p>
        )}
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
