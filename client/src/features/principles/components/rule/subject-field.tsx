import type { PrincipleRule } from "@forma/contracts";
import type { RefCallback } from "react";
import { type Subject, subjectLabels } from "../../utils/labels";
import { blankRule, subjectOf } from "../../utils/rules";
import shared from "../principles.module.css";
import styles from "./rule.module.css";

/** What a principle decides. Another choice starts with a new rule. */
export function SubjectField({
  rule,
  onChange,
  inputRef,
}: {
  rule: PrincipleRule | null;
  onChange: (rule: PrincipleRule | null) => void;
  inputRef: RefCallback<HTMLSelectElement>;
}) {
  function choose(subject: Subject | "") {
    if (!subject) return onChange(null);
    const blank = blankRule(subject);
    // Another training type keeps the choices per phase.
    onChange(
      rule?.affects === "training" && blank.affects === "training"
        ? { ...rule, training: blank.training }
        : blank,
    );
  }
  return (
    <label className={styles.subject}>
      <span className={shared.mono}>What it decides</span>
      <select
        ref={inputRef}
        value={rule ? subjectOf(rule) : ""}
        onChange={(event) => choose(event.target.value as Subject | "")}
      >
        <option value="">Nothing yet, keep it as a note</option>
        {(Object.keys(subjectLabels) as Subject[]).map((key) => (
          <option key={key} value={key}>
            {subjectLabels[key]}
          </option>
        ))}
      </select>
    </label>
  );
}
