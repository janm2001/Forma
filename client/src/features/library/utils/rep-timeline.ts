import type { Segment } from "@forma/contracts";
import { pace, segmentPace } from "./format";

export type Part = Segment & { startS: number; endS: number };

/** From the first rep to the last one, with their average pace. */
export interface WorkSpan {
  startS: number;
  endS: number;
  paceSPerKm: number | null;
}

export function readablePace(part: Part) {
  const value = segmentPace(part);
  return value === null ? "Walking or standing" : pace(value);
}

export function timeline(segments: Segment[]): Part[] {
  let startS = 0;
  return segments.map((segment) => {
    const endS = startS + (segment.timerS ?? 0);
    const part = { ...segment, startS, endS };
    startS = endS;
    return part;
  });
}

/** Paces from fastest to slowest, so the bars use the full height for the running parts. */
export function paceScale(parts: Part[]) {
  const running = parts.flatMap((part) => {
    const value = segmentPace(part);
    // Recoveries and a lap button pressed twice would flatten the reps.
    const counts = part.kind !== "recovery" && part.endS - part.startS >= 10;
    return value !== null && counts ? [value] : [];
  });
  if (!running.length) return null;
  const fastest = Math.min(...running);
  const slowest = Math.min(Math.max(...running, fastest + 20), fastest + 180);
  const step = [10, 15, 30, 60].find((s) => (slowest - fastest) / s <= 4) ?? 60;
  const top = fastest - step / 3;
  const bottom = slowest + step / 2;
  const ticks = [];
  for (let value = Math.ceil(top / step) * step; value < bottom; value += step) ticks.push(value);
  const height = (value: number | null) =>
    value === null ? 0 : Math.max(2, Math.min(100, (100 * (bottom - value)) / (bottom - top)));
  return { ticks, height };
}
