import { type RaceLength, raceDistanceM } from "@forma/contracts";
import { formatTime, readTime } from "@/shared/utils/race-time";

const mileM = 1609.344;

const named: [number, string][] = [
  [mileM, "Mile"],
  [raceDistanceM.half, "Half"],
  [42195, "Marathon"],
];

/** A race as runners write it, such as 800 m, 10K, 10 miles or 1 h. It can be typed back in. */
export function lengthText(length: RaceLength): string {
  if ("durationS" in length) {
    const { durationS } = length;
    if (durationS % 3600 === 0) return `${durationS / 3600} h`;
    return durationS % 60 === 0 ? `${durationS / 60} min` : formatTime(durationS);
  }
  const { distanceM } = length;
  const name = named.find(([metres]) => Math.abs(metres - distanceM) < 1)?.[1];
  if (name) return name;
  if (distanceM >= 3000 && distanceM % 100 === 0) return `${distanceM / 1000}K`;
  const miles = distanceM / mileM;
  if (miles > 1 && Math.abs(miles - Math.round(miles * 10) / 10) < 0.001)
    return `${Math.round(miles * 10) / 10} miles`;
  return `${distanceM} m`;
}

const units: [RegExp, (value: number) => RaceLength][] = [
  [/^(m|met(er|re)s?)$/, (value) => ({ distanceM: value })],
  [/^(k|km)$/, (value) => ({ distanceM: Math.round(value * 1000) })],
  [/^(mi|miles?)$/, (value) => ({ distanceM: value * mileM })],
  [/^(h|hrs?|hours?)$/, (value) => ({ durationS: Math.round(value * 3600) })],
  [/^(min|mins|minutes?)$/, (value) => ({ durationS: Math.round(value * 60) })],
];

/** Reads 800, 400 m, 10 miles, half, 1 h or 1:00:00. A small number needs its unit. */
export function readLength(text: string): RaceLength | undefined {
  const clean = text.trim().toLowerCase().replace(",", ".");
  if (/^mile$/.test(clean)) return { distanceM: mileM };
  if (/^(half([ -]?marathon)?|hm)$/.test(clean)) return { distanceM: raceDistanceM.half };
  if (/^marathon$/.test(clean)) return { distanceM: 42195 };
  const time = /^\d+:\d\d:\d\d$/.test(clean) ? readTime(clean) : undefined;
  if (time) return inRange({ durationS: time });
  const [, amount, unit = ""] = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/.exec(clean) ?? [];
  const value = Number(amount);
  if (!value) return undefined;
  if (!unit) return value >= 100 ? inRange({ distanceM: value }) : undefined;
  const length = units.find(([name]) => name.test(unit))?.[1](value);
  return length && inRange(length);
}

/** The same limits as the API. */
const inRange = (length: RaceLength) =>
  "distanceM" in length
    ? length.distanceM >= 60 && length.distanceM <= 200000
      ? length
      : undefined
    : length.durationS >= 60 && length.durationS <= 86400
      ? length
      : undefined;
