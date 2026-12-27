import styles from "../principles.module.css";

/** Saving keeps a principle on or off. The other button saves it and changes that. */
export function SaveActions({
  active,
  hasRule,
  dirty,
  pending,
  onSave,
  onRemove,
}: {
  active: boolean;
  hasRule: boolean;
  dirty: boolean;
  pending: boolean;
  onSave: (active: boolean) => Promise<void>;
  // Missing until the first save.
  onRemove?: () => void;
}) {
  return (
    <>
      {(active || hasRule) && (
        <button
          type={active ? "submit" : "button"}
          disabled={pending || (active && !dirty)}
          onClick={active ? undefined : () => void onSave(true)}
        >
          {active ? "Save changes" : "Turn on ↗"}
        </button>
      )}
      <button
        type={active ? "button" : "submit"}
        className={styles.quiet}
        disabled={pending || (!active && !dirty)}
        onClick={active ? () => void onSave(false) : undefined}
      >
        {active ? "Turn off" : hasRule ? "Save draft" : "Save note"}
      </button>
      {onRemove && (
        <button type="button" className={styles.quiet} disabled={pending} onClick={onRemove}>
          Delete
        </button>
      )}
    </>
  );
}
