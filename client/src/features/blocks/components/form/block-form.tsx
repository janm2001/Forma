import type { BlockEdit } from "@forma/contracts";
import { useBlockForm } from "../../hooks/use-block-form";
import shared from "../blocks.module.css";
import { BlockFields } from "./block-fields";
import styles from "./form.module.css";

/** The conclusion of the athlete, and the race and dates of the block. */
export function BlockForm({ id, initial }: { id: string; initial: BlockEdit }) {
  const { form, failure, isNew, pending, save, remove, reload } = useBlockForm(id, initial);
  const { isDirty, isSubmitting } = form.formState;
  return (
    <form className={styles.form} aria-label="Block" onSubmit={save}>
      <label className={styles.conclusion}>
        What went well, and what went wrong?
        <textarea
          {...form.register("conclusion")}
          rows={5}
          maxLength={6000}
          placeholder="What would you do again, and what would you change?"
        />
      </label>
      <BlockFields form={form} />
      <div className={styles.foot}>
        <button type="submit" className={styles.primary} disabled={pending || !isDirty}>
          {isNew ? "Add block" : "Save block"}
        </button>
        {!isNew && (
          <button type="button" className={styles.quiet} disabled={pending} onClick={remove}>
            Delete block
          </button>
        )}
        <div role="status">
          {failure ? (
            <p className={shared.warning}>
              {failure.error}{" "}
              {failure.code === "staleBlock" && (
                <button type="button" onClick={() => void reload()}>
                  Discard edits and reload
                </button>
              )}
            </p>
          ) : (
            <p>{isSubmitting ? "Saving…" : isDirty ? "Unsaved changes" : !isNew && "Saved"}</p>
          )}
        </div>
      </div>
    </form>
  );
}
