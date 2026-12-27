import { useController } from "react-hook-form";
import type { PrincipleControl } from "../../schemas/principle-form";
import { subjectHints } from "../../utils/labels";
import { subjectOf } from "../../utils/rules";
import { PhaseFields } from "./phase-fields";
import { RecoveryFields } from "./recovery-fields";
import styles from "./rule.module.css";
import { SubjectField } from "./subject-field";
import { WorkoutListField } from "./workout-list-field";

export function RuleEditor({ control }: { control: PrincipleControl }) {
  const { value: rule, onChange, ref } = useController({ control, name: "rule" }).field;
  const hint = rule && subjectHints[subjectOf(rule)];
  return (
    <>
      <SubjectField
        rule={rule}
        onChange={onChange}
        // A wrong number is somewhere below, so that field gets the focus.
        inputRef={(select) =>
          ref(
            select && {
              focus: () =>
                select.form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
            },
          )
        }
      />
      {rule?.affects === "workouts" && <WorkoutListField rule={rule} onChange={onChange} />}
      {rule?.affects === "recovery" && <RecoveryFields rule={rule} onChange={onChange} />}
      {rule && rule.affects !== "recovery" && (
        // A different kind of rule starts with fresh fields.
        <PhaseFields key={rule.affects} rule={rule} onChange={onChange} />
      )}
      {hint && <p className={styles.hint}>{hint}</p>}
    </>
  );
}
