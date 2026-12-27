import type { PlanPace, PlanSettings } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { easyPace, type PaceUse, pacesIn, pacesOf } from "./paces";

const races = {
  "800m": "800 m",
  "1500m": "1500 m",
  "3k": "3K",
  "5k": "5K",
  "10k": "10K",
  half: "half marathon",
};

/** The effort of a percent of 10K pace, after John Davis. Each effort goes up to its percent. */
const efforts: [number, string][] = [
  [68, "Easy running"],
  [82.5, "Moderate running"],
  [88, "Steady running, relaxed but not easy"],
  [91, "Strong running, about marathon pace"],
  [94, "Just below threshold"],
  [96, "About half marathon pace"],
  [98, "Threshold"],
  [101, "About 10K pace"],
  [103.5, "Between 10K and 5K pace"],
  [106.5, "About 5K pace"],
  [109, "Between 5K and 3K pace"],
  [112, "About 3K pace"],
  [117, "About 1500 m pace"],
  [Infinity, "About 800 m pace"],
];

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
/** The name matches how a workout is written, such as “6 × 1 km at threshold”. */
function nameOf({ key, percent, length }: PaceUse) {
  const share = percent === 100 ? "" : `${percent}% `;
  const name =
    key === "threshold"
      ? `threshold${length ? `, ${length} reps` : ""}`
      : `${key === "goal" ? "goal" : races[key]}${share ? "" : " pace"}`;
  return capital(share + name);
}

/** Explains every pace the workouts use, from the slowest to the fastest. */
export function planLegend(days: StoredDay[], settings: PlanSettings): PlanPace[] {
  const paces = pacesOf(settings);
  const ten = paces.current["10k"];
  const percentOf = (pace: number) => (2 - pace / ten) * 100;
  const effortOf = (pace: number) =>
    efforts.find(([most]) => percentOf(pace) < most)?.[1] ?? "Fast running";

  function meaningOf({ key, percent, paceSPerKm }: PaceUse) {
    if (percent !== 100) return effortOf(paceSPerKm);
    if (key === "goal") return `The pace of your ${races[paces.race]} goal`;
    if (key === "threshold") return "Controlled threshold. Shorter reps are a little faster";
    const isKnown = settings.timesS[key] !== undefined;
    return `What you can run now over ${key === "half" ? "a half marathon" : races[key]}${isKnown ? "" : ", calculated from your other times"}`;
  }

  const rows = new Map<string, PlanPace>();
  const add = (name: string, pace: number, meaning: string) =>
    rows.set(name, { name, paceSPerKm: pace, percentOf10k: Math.round(percentOf(pace)), meaning });
  if (days.some(({ text }) => /\beasy\b/i.test(text)))
    add("Easy", Math.round(easyPace(paces)), "Relaxed running. You can talk the whole time");
  for (const use of days.flatMap(({ text }) => pacesIn(text, paces)))
    add(nameOf(use), use.paceSPerKm, meaningOf(use));
  const sorted = [...rows.values()].sort((a, b) => (b.paceSPerKm ?? 0) - (a.paceSPerKm ?? 0));

  // Reps without a pace are hills, hill sprints and strides.
  const byFeel = days.some(({ text }) =>
    text.split(/[,\n]/).some((part) => /\d\s*[x×]\s*\d/.test(part) && !part.includes("@")),
  );
  return byFeel
    ? [
        ...sorted,
        {
          name: "Hills and strides",
          paceSPerKm: null,
          percentOf10k: null,
          meaning: "Fast but relaxed, by feel",
        },
      ]
    : sorted;
}
