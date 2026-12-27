import type { ApiFailure } from "@/shared/api/local-api";
import styles from "../principles.module.css";

/** Why a save failed, or else what the principle does for the plans. */
export function SaveStatus({
  failure,
  pending,
  dirty,
  onlyText,
  active,
  hasRule,
  onReload,
}: {
  failure?: ApiFailure;
  pending: boolean;
  dirty: boolean;
  onlyText: boolean;
  active: boolean;
  hasRule: boolean;
  onReload: () => Promise<void>;
}) {
  function describe() {
    if (pending) return "Saving…";
    if (dirty)
      return onlyText
        ? "Unsaved changes. Plans follow the numbers, not the text."
        : "Unsaved changes.";
    if (active) return "On. Your plans will follow this.";
    return hasRule
      ? "Drafts stay out of your plans."
      : "A note. Choose what it decides if a plan should follow it.";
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
