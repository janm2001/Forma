import Link from "next/link";
import type { ApiFailure } from "@/shared/api/local-api";
import styles from "./settings.module.css";

/** Says what is saved, next to the button that saves it. */
export function SettingsStatus({
  failure,
  saving,
  dirty,
  isSaved,
  hasValues,
  onReload,
}: {
  failure?: ApiFailure;
  saving: boolean;
  dirty: boolean;
  isSaved: boolean;
  hasValues: boolean;
  onReload: () => Promise<void>;
}) {
  return (
    <div role="status">
      {failure ? (
        <p className={styles.warning}>
          {failure.error}{" "}
          {failure.code === "staleSettings" && (
            <button type="button" onClick={() => void onReload()}>
              Discard edits and reload
            </button>
          )}
        </p>
      ) : saving ? (
        <p>Saving…</p>
      ) : dirty ? (
        <p>Unsaved changes</p>
      ) : isSaved ? (
        <p>
          Saved. The next plan you build uses this.{" "}
          <Link href="/planner?view=setup">Build a new draft ↗</Link>
        </p>
      ) : (
        hasValues && <p>Filled in from what Forma knows. Save to keep it.</p>
      )}
    </div>
  );
}
