import type { Phase, Presence, PrincipleRule, RuleFor } from "@forma/contracts";
import { NumberField } from "./fields";
import {
  blankRule,
  phaseLabels,
  phases,
  type Subject,
  subjectHints,
  subjectLabels,
  subjectOf,
} from "./format";
import styles from "./principles.module.css";

const presence: { label: string; value: Presence }[] = [
  { label: "Not decided", value: null },
  { label: "Leave out", value: 0 },
  { label: "Include", value: "include" },
  ...[1, 2, 3, 4, 5, 6, 7].map((days) => ({
    label: days === 1 ? "1 day a week" : `${days} days a week`,
    value: days,
  })),
];

function Cell({
  rule,
  phase,
  onChange,
}: {
  rule: PrincipleRule;
  phase: Phase;
  onChange: (rule: PrincipleRule) => void;
}) {
  const name = phaseLabels[phase];
  switch (rule.affects) {
    case "training": {
      const value = rule.phases[phase];
      return (
        <select
          aria-label={name}
          data-state={value === null ? "unset" : value === 0 ? "out" : "in"}
          value={String(value)}
          onChange={(event) => {
            const next = presence.find((option) => String(option.value) === event.target.value);
            onChange({ ...rule, phases: { ...rule.phases, [phase]: next?.value ?? null } });
          }}
        >
          {presence.map((option) => (
            <option key={option.label} value={String(option.value)}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }
    case "mileage": {
      const value = rule.phases[phase];
      const set = (change: Partial<RuleFor<"mileage">["phases"][Phase]>) =>
        onChange({ ...rule, phases: { ...rule.phases, [phase]: { ...value, ...change } } });
      return (
        <span className={styles.ramp}>
          <NumberField
            label={`${name}, first week`}
            min={10}
            max={150}
            value={value.startPercent}
            onChange={(startPercent) => set({ startPercent })}
          />
          <span aria-hidden="true">→</span>
          <NumberField
            label={`${name}, last week`}
            suffix="%"
            min={10}
            max={150}
            value={value.endPercent}
            onChange={(endPercent) => set({ endPercent })}
          />
        </span>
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
          suffix={rule.affects === "easyDays" ? "days" : "weeks"}
          min={0}
          max={rule.affects === "easyDays" ? 7 : 30}
          value={rule.phases[phase]}
          onChange={(value) => onChange({ ...rule, phases: { ...rule.phases, [phase]: value } })}
        />
      );
  }
}

export function RuleEditor({
  rule,
  onChange,
}: {
  rule: PrincipleRule | null;
  onChange: (rule: PrincipleRule | null) => void;
}) {
  const subject = rule && subjectOf(rule);
  return (
    <>
      <label className={styles.subject}>
        <span className={styles.mono}>What it decides</span>
        <select
          value={subject ?? ""}
          onChange={(event) => {
            const next = event.target.value as Subject | "";
            if (!next) return onChange(null);
            const blank = blankRule(next);
            // Another training type keeps the choices per phase.
            onChange(
              rule?.affects === "training" && blank.affects === "training"
                ? { ...rule, training: blank.training }
                : blank,
            );
          }}
        >
          <option value="">Nothing yet, keep it as a note</option>
          {(Object.keys(subjectLabels) as Subject[]).map((key) => (
            <option key={key} value={key}>
              {subjectLabels[key]}
            </option>
          ))}
        </select>
      </label>
      {rule && subject && (
        <>
          {/* A different kind of rule starts with fresh fields. */}
          <div className={styles.phases} data-wide={rule.affects === "workouts"} key={rule.affects}>
            {phases.map((phase) => (
              <div key={phase}>
                <p aria-hidden="true">{phaseLabels[phase]}</p>
                <Cell rule={rule} phase={phase} onChange={onChange} />
              </div>
            ))}
          </div>
          {subjectHints[subject] && <p className={styles.hint}>{subjectHints[subject]}</p>}
        </>
      )}
    </>
  );
}
