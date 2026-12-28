import type { ApiFailure } from "@/shared/api/local-api";
import styles from "../principles.module.css";

/** Why a save failed, or else what the principle does for the plans. */
export function SaveStatus({
  failure,
  pending,
  dirty,
  active,
  hasRule,
  onReload,
}: {
  failure?: ApiFailure;
  pending: boolean;
  dirty: boolean;
  active: boolean;
  hasRule: boolean;
  onReload: () => Promise<void>;
}) {
  function describe() {
    if (pending) return "Saving…";
    if (dirty) return "Unsaved changes";
    return active ? "On" : hasRule ? "Draft" : "Note";
  }
  return (
    <div role="status">
      {failure ? (
        <p className={styles.warning}>
          {failure.error}{" "}
          {failure.code === "stalePrinciple" && (
            <button type="button" onClick={() => void onReload()}>
              Discard edits and reload
            </button>
          )}
        </p>
      ) : (
        <p>{describe()}</p>
      )}
    </div>
  );
}
