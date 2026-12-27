import type { Presence } from "@forma/contracts";

const presence: { label: string; value: Presence }[] = [
  { label: "Not decided", value: null },
  { label: "Leave out", value: 0 },
  { label: "Include", value: "include" },
  ...[1, 2, 3, 4, 5, 6, 7].map((days) => ({
    label: days === 1 ? "1 day a week" : `${days} days a week`,
    value: days,
  })),
];

/** Whether one phase has this kind of training, and how often. */
export function TrainingCell({
  label,
  value,
  onChange,
}: {
  label: string;
  value: Presence;
  onChange: (value: Presence) => void;
}) {
  return (
    <select
      aria-label={label}
      data-state={value === null ? "unset" : value === 0 ? "out" : "in"}
      value={String(value)}
      onChange={(event) => {
        const next = presence.find((option) => String(option.value) === event.target.value);
        onChange(next?.value ?? null);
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
