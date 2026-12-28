import type { DayResult } from "@forma/contracts";

/** Each result has its own sign, so it never depends on colour. */
export const resultLabels: Record<DayResult["status"], { sign: string; name: string }> = {
  done: { sign: "✓", name: "Done" },
  short: { sign: "◐", name: "Cut short" },
  changed: { sign: "≠", name: "Changed" },
  missed: { sign: "×", name: "Missed" },
  sick: { sign: "+", name: "Sick" },
};
