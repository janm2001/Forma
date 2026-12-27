import type { ApiFailure } from "@/shared/api/local-api";
import shared from "../library.module.css";
import styles from "./activity-editor.module.css";

/** Says what is saved, next to the button that saves it. */
export function SaveBar({
  failure,
  saving,
  dirty,
  disabled,
  isImported,
  onReload,
}: {
  failure?: ApiFailure;
  saving: boolean;
  dirty: boolean;
  disabled: boolean;
  // Nothing was saved in Forma yet.
  isImported: boolean;
  onReload: () => Promise<void>;
}) {
  const saved = isImported ? "Imported from Garmin" : "Saved in Forma";
  return (
    <div className={styles.saveBar}>
      <div role="status">
        {failure ? (
          <p className={shared.warning}>
            {failure.error}{" "}
            {failure.code === "staleActivity" && (
              <button type="button" onClick={() => void onReload()}>
                Discard edits and reload
              </button>
            )}
          </p>
        ) : (
          <p>{saving ? "Saving…" : dirty ? "Unsaved changes" : saved}</p>
        )}
      </div>
      <button type="submit" className={styles.primary} disabled={disabled}>
        Save run
      </button>
    </div>
  );
}
