import type { ActivitySummary } from "@forma/contracts";
import { effort, heart, mainSet, pace } from "./format";

export type Metric = "pace" | "heart" | "effort";

export const metrics = {
  pace: {
    label: "Pace",
    latest: "Latest rep pace",
    read: (a: ActivitySummary) => mainSet(a)?.work.paceSPerKm ?? null,
    format: pace,
  },
  heart: {
    label: "Heart rate",
    latest: "Latest work heart rate",
    read: (a: ActivitySummary) => mainSet(a)?.work.avgHrBpm ?? null,
    format: heart,
  },
  effort: {
    label: "Effort",
    latest: "Latest effort",
    read: (a: ActivitySummary) => a.rpe,
    format: effort,
  },
};

/** One session in the chart. */
export interface HistoryPoint {
  id: string;
  time: number;
  value: number | null;
  session: ActivitySummary;
}

export const dayMs = 86400000;

/** Round values for the vertical axis. */
export function ticks(values: number[], metric: Metric) {
  if (metric === "effort") return [2, 4, 6, 8, 10];
  const low = Math.min(...values);
  const high = Math.max(...values);
  const steps = [1, 2, 5, 10, 15, 30, 60, 120];
  const step = steps.find((s) => (high - low) / s <= 4) ?? 300;
  const first = Math.floor(low / step) * step;
  const result = [];
  for (let value = first; value < high + step; value += step) result.push(value);
  if (result.length < 3) result.unshift(first - step);
  return result;
}
