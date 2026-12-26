import type { Length } from "@forma/contracts";

export function lengthLabel(length: Length, recovery = false) {
  if ("distanceM" in length)
    return length.distanceM >= 1000 ? `${length.distanceM / 1000} km` : `${length.distanceM} m`;
  const { durationS } = length;
  if (durationS % 60 || (recovery && durationS < 120)) {
    if (durationS < 120) return `${durationS} s`;
    return `${Math.floor(durationS / 60)}:${String(durationS % 60).padStart(2, "0")} min`;
  }
  return `${durationS / 60} min`;
}

// Distances count as time at 3:20/km, so 1 km sits with 3 min and 3 km with 10 min.
const equivalentS = (length: Length) =>
  "distanceM" in length ? length.distanceM / 5 : length.durationS;

// Upper limits fall between the usual rep lengths the athlete treats as the same session.
const bands = [
  { key: "strides", below: 21 }, // 15 s, 100 m
  { key: "30s", below: 41 }, // 30 s, 200 m
  { key: "1min", below: 105 }, // 45 s, 1 min, 400 m
  { key: "3min", below: 270 }, // 3 min, 1 km
  { key: "6min", below: 540 }, // 5 to 8 min, 2 km
  { key: "10min", below: 850 }, // 10 min, 3 km
] as const;

/** Groups reps of similar length. The number of reps and the recovery do not matter. */
export function groupKey(works: Length[]) {
  const [only, ...others] = works;
  // Mixed reps such as 2 min + 1 min only match the same mix.
  if (!only || others.length) return works.map((work) => lengthLabel(work)).join("+");
  const seconds = equivalentS(only);
  return bands.find((band) => seconds < band.below)?.key ?? "long";
}

function range(lengths: Length[]) {
  const sorted = [...lengths].sort((a, b) => equivalentS(a) - equivalentS(b));
  const [first, last] = [sorted[0], sorted.at(-1)];
  if (!first || !last) return [];
  const [from, to] = [lengthLabel(first), lengthLabel(last)];
  if (from === to) return [from];
  const [value, unit] = from.split(" ");
  return [to.endsWith(` ${unit}`) ? `${value}–${to}` : `${from}–${to}`];
}
/** Names a group after the reps it really contains, such as 5–8 min / 2 km. */
export function groupLabel(sessions: Length[][]) {
  const [first] = sessions;
  if (first && first.length > 1) return first.map((work) => lengthLabel(work)).join(" + ");
  const lengths = sessions.flat();
  return [
    ...range(lengths.filter((length) => "durationS" in length)),
    ...range(lengths.filter((length) => "distanceM" in length)),
  ].join(" / ");
}
