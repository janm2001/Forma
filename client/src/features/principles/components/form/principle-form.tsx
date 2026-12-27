import type { JournalEntry, Principle } from "@forma/contracts";
import { useEffect } from "react";
import { usePrincipleForm } from "../../hooks/use-principle-form";
import { state } from "../../utils/labels";
import styles from "../principles.module.css";
import { RuleEditor } from "../rule/rule-editor";
import { Disagreements } from "./disagreements";
import { PlanEffect } from "./plan-effect";
import { RacesField } from "./races-field";
import { SaveActions } from "./save-actions";
import { SaveStatus } from "./save-status";
import { SourceFields } from "./source-fields";
import { TitleField } from "./title-field";

export function PrincipleForm({
  entry,
  onDirty,
  onSaved,
  onRemoved,
  onReload,
}: {
  entry: JournalEntry;
  onDirty: (dirty: boolean) => void;
  onSaved: (principle: Principle) => Promise<void>;
  onRemoved: () => Promise<void>;
  onReload: () => Promise<void>;
}) {
  const { active, revision } = entry;
  const { form, failure, pending, save, remove } = usePrincipleForm({ entry, onSaved, onRemoved });
  const { isDirty, dirtyFields } = form.formState;
  const hasRule = !!form.watch("rule");
  useEffect(() => {
    onDirty(isDirty);
    return () => onDirty(false);
  }, [isDirty, onDirty]);

  return (
    <form
      className={styles.entry}
      noValidate
      aria-label={entry.title || "New principle"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) void save(active);
      }}
    >
      <p className={styles.crumb}>
        {revision ? `Version ${revision} / ${state(entry)}` : "Not saved yet"}
      </p>
      <TitleField control={form.control} />
      <textarea
        {...form.register("text")}
        className={styles.text}
        aria-label="Principle"
        rows={3}
        maxLength={6000}
        placeholder="Write what you want in your training, and why."
      />
      <RacesField control={form.control} />
      <RuleEditor control={form.control} />
      <Disagreements entry={entry} />
      <PlanEffect entry={entry} form={form} />
      <SourceFields form={form} />
      <div className={styles.foot}>
        <SaveStatus
          failure={failure}
          pending={pending}
          dirty={isDirty}
          // Only the rule reaches a plan, so new numbers in the text alone would change nothing.
          onlyText={hasRule && !!dirtyFields.text && !dirtyFields.rule}
          active={active}
          hasRule={hasRule}
          onReload={onReload}
        />
        <SaveActions
          active={active}
          hasRule={hasRule}
          dirty={isDirty}
          pending={pending}
          onSave={save}
          onRemove={revision > 0 ? remove : undefined}
        />
      </div>
    </form>
  );
}
