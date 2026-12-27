import type { RecoveryDays, RuleFor } from "@forma/contracts";
import { recoveryLabels } from "../../utils/labels";
import { NumberField } from "./number-field";
import styles from "./rule.module.css";

/** The same in every phase, so it has one field per kind of workout. */
export function RecoveryFields({
  rule,
  onChange,
}: {
  rule: RuleFor<"recovery">;
  onChange: (rule: RuleFor<"recovery">) => void;
}) {
  return (
    <div className={styles.recovery}>
      {(Object.keys(recoveryLabels) as (keyof RecoveryDays)[]).map((key) => (
        <div key={key}>
          <p aria-hidden="true">{recoveryLabels[key]}</p>
          <NumberField
            label={recoveryLabels[key]}
            suffix="days"
            min={0}
            max={7}
            value={rule.easyDays[key]}
            onChange={(days) => onChange({ ...rule, easyDays: { ...rule.easyDays, [key]: days } })}
          />
        </div>
      ))}
    </div>
  );
}
