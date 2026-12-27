import type { Phase, PrincipleRule, RuleFor } from "@forma/contracts";
import { phaseLabels } from "../../utils/labels";
import { NumberField } from "./number-field";
import { RangeCell } from "./range-cell";
import { TrainingCell } from "./training-cell";

const numbers = {
  easyDays: { suffix: "days", min: 0, max: 7 },
  easyRun: { suffix: "min", min: 20, max: 180 },
  phaseWeeks: { suffix: "weeks", min: 0, max: 30 },
};

/** What a rule says about one phase. Every kind of rule has its own fields. */
export function PhaseCell({
  rule,
  phase,
  onChange,
}: {
  rule: Exclude<PrincipleRule, RuleFor<"recovery">>;
  phase: Phase;
  onChange: (rule: PrincipleRule) => void;
}) {
  const name = phaseLabels[phase];
  switch (rule.affects) {
    case "training":
      return (
        <TrainingCell
          label={name}
          value={rule.phases[phase]}
          onChange={(value) => onChange({ ...rule, phases: { ...rule.phases, [phase]: value } })}
        />
      );
    case "mileage": {
      const { startPercent, endPercent } = rule.phases[phase];
      return (
        <RangeCell
          labels={[`${name}, first week`, `${name}, last week`]}
          separator="→"
          suffix="%"
          min={10}
          max={150}
          value={[startPercent, endPercent]}
          onChange={([startPercent, endPercent]) =>
            onChange({ ...rule, phases: { ...rule.phases, [phase]: { startPercent, endPercent } } })
          }
        />
      );
    }
    case "workoutsPerWeek": {
      const { least, most } = rule.phases[phase];
      return (
        <RangeCell
          labels={[`${name}, at least`, `${name}, at most`]}
          separator="to"
          min={0}
          max={7}
          value={[least, most]}
          onChange={([least, most]) =>
            onChange({ ...rule, phases: { ...rule.phases, [phase]: { least, most } } })
          }
        />
      );
    }
    case "workouts":
      return (
        <textarea
          aria-label={name}
          rows={2}
          maxLength={2000}
          spellCheck={false}
          value={rule.phases[phase]}
          onChange={(event) =>
            onChange({ ...rule, phases: { ...rule.phases, [phase]: event.target.value } })
          }
        />
      );
    default:
      return (
        <NumberField
          label={name}
          {...numbers[rule.affects]}
          value={rule.phases[phase]}
          onChange={(value) => onChange({ ...rule, phases: { ...rule.phases, [phase]: value } })}
        />
      );
  }
}
