import styles from "../planner.module.css";

export function FormFoot({
  label,
  pending,
  error,
  disabled,
  onClose,
}: {
  label: string;
  pending: boolean;
  error?: string;
  disabled?: boolean;
  onClose: () => void;
}) {
  return (
    <div className={styles.foot}>
      <div role="status">
        {error && <p className={styles.warning}>{error}</p>}
        {pending && <p>Saving…</p>}
      </div>
      <button type="submit" disabled={pending || disabled}>
        {label}
      </button>
      <button type="button" className={styles.quiet} disabled={pending} onClick={onClose}>
        Cancel
      </button>
    </div>
  );
}
