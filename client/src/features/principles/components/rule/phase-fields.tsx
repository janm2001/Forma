import { type PrincipleRule, phaseSchema, type RuleFor } from "@forma/contracts";
import { phaseLabels } from "../../utils/labels";
import { NumberField } from "./number-field";
import { PhaseCell } from "./phase-cell";
import styles from "./rule.module.css";

export function PhaseFields({
  rule,
  onChange,
}: {
  rule: Exclude<PrincipleRule, RuleFor<"recovery">>;
  onChange: (rule: PrincipleRule) => void;
}) {
  return (
    <div className={styles.phases} data-wide={rule.affects === "workouts"}>
      {phaseSchema.options.map((phase) => (
        <div key={phase}>
          <p aria-hidden="true">{phaseLabels[phase]}</p>
          <PhaseCell rule={rule} phase={phase} onChange={onChange} />
        </div>
      ))}
      {rule.affects === "mileage" && (
        <div data-last>
          <p aria-hidden="true">Race week</p>
          <NumberField
            label="Race week"
            suffix="%"
            min={10}
            max={150}
            value={rule.raceWeekPercent ?? null}
            onChange={(raceWeekPercent) => onChange({ ...rule, raceWeekPercent })}
          />
        </div>
      )}
    </div>
  );
}
