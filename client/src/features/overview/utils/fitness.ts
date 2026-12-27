export const fitnessSeries = [
  { key: "fitness", label: "Fitness", color: "var(--blue)" },
  { key: "fatigue", label: "Fatigue", color: "var(--purple)" },
  { key: "form", label: "Form", color: "var(--green)" },
  { key: "load", label: "Load", color: "var(--secondary)" },
] as const;
export type FitnessMetric = (typeof fitnessSeries)[number]["key"];
