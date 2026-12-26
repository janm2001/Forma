import type { Intent, LapRole, Length, WorkSet } from "@forma/contracts";

export type SourceLap = {
  sequence: number;
  distanceM: number | null;
  timerS: number | null;
  avgHrBpm: number | null;
  intensity: string | null;
  trigger: string | null;
  stepIndex: number | null;
  repeatIndex: number | null;
  plannedCount: number | null;
  plannedDistanceM: number | null;
  plannedDurationS: number | null;
};
/** Consecutive source laps that belong together. Set numbers start at 1. */
export type Interval = {
  role: LapRole;
  setIndex: number | null;
  firstLap: number;
  lastLap: number;
};

const roles: Record<string, LapRole> = {
  warmup: "warmup",
  active: "work",
  interval: "work",
  rest: "recovery",
  recovery: "recovery",
  cooldown: "cooldown",
};
const commonDistancesM = [
  60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 600, 800, 1000, 1200, 1500, 1600, 2000, 2400,
  2500, 3000, 4000, 5000, 6000, 8000, 10000,
];
const commonDurationsS = [
  10, 15, 20, 30, 40, 45, 60, 75, 90, 120, 150, 180, 240, 300, 360, 420, 480, 600, 720, 900, 1200,
  1500, 1800, 2400, 2700, 3600,
];

function total(laps: SourceLap[], key: "distanceM" | "timerS") {
  return laps.reduce((sum, lap) => sum + (lap[key] ?? 0), 0);
}
function nearest(values: number[], value: number) {
  return values.reduce((best, v) => (Math.abs(v - value) < Math.abs(best - value) ? v : best));
}
// Without a prescription, prefer whichever measurement sits closer to a usual rep length.
function commonLength(distanceM: number, timerS: number): Length {
  const metres = nearest(commonDistancesM, distanceM);
  const seconds = nearest(commonDurationsS, timerS);
  const byDistance = distanceM > 0 ? Math.abs(distanceM - metres) / metres : Infinity;
  const byTime = timerS > 0 ? Math.abs(timerS - seconds) / seconds : Infinity;
  return byDistance < byTime ? { distanceM: metres } : { durationS: seconds };
}
function plannedLength(lap: SourceLap | undefined): Length | null {
  if (lap?.plannedDistanceM && lap.plannedDistanceM >= 1)
    return { distanceM: Math.round(lap.plannedDistanceM) };
  if (lap?.plannedDurationS && lap.plannedDurationS >= 1)
    return { durationS: Math.round(lap.plannedDurationS) };
  return null;
}
function repLength(laps: SourceLap[]): Length {
  const last = laps.at(-1);
  const planned = plannedLength(last);
  if (planned) return planned;
  const distanceM = total(laps, "distanceM");
  const timerS = total(laps, "timerS");
  if (last?.trigger === "time" && timerS >= 1) return { durationS: Math.round(timerS) };
  if (last?.trigger === "distance" && distanceM >= 1) return { distanceM: Math.round(distanceM) };
  return commonLength(distanceM, timerS);
}

/** Share of the intended length that was recorded. A missing measurement is null. */
export function coverage(length: Length, laps: SourceLap[]) {
  const key = "distanceM" in length ? "distanceM" : "timerS";
  if (laps.some((lap) => lap[key] === null)) return null;
  return total(laps, key) / ("distanceM" in length ? length.distanceM : length.durationS);
}

type Rep = { laps: SourceLap[]; length: Length; rest: SourceLap[] };
const same = (a: Length | undefined, b: Length | undefined) =>
  JSON.stringify(a) === JSON.stringify(b);

function median(values: number[]) {
  const sorted = values.sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}
function restLength(rests: SourceLap[][]): Length | null {
  const recorded = rests.filter((rest) => rest.length);
  if (!recorded.length) return null;
  return (
    plannedLength(recorded[0]?.[0]) ??
    commonLength(
      median(recorded.map((rest) => total(rest, "distanceM"))),
      median(recorded.map((rest) => total(rest, "timerS"))),
    )
  );
}
function build(reps: Rep[], works: Length[], count: number): WorkSet {
  return {
    count: Math.min(100, count),
    parts: works.map((work, part) => ({
      work,
      // The gap after a set belongs to neither set.
      recovery: restLength(
        reps.flatMap((rep, i) =>
          i % works.length === part && i < reps.length - 1 ? [rep.rest] : [],
        ),
      ),
    })),
  };
}
/** Smallest repeating pattern that starts the list, with the number of complete cycles. */
function pattern(reps: Rep[]) {
  let best = { size: 1, cycles: 1 };
  for (let size = 1; size <= 4 && size <= reps.length; size++) {
    let matched = size;
    while (matched < reps.length && same(reps[matched]?.length, reps[matched - size]?.length))
      matched++;
    const cycles = Math.floor(matched / size);
    if (cycles > 1 && cycles * size > best.size * best.cycles) best = { size, cycles };
  }
  return best;
}
function describe(reps: Rep[]): WorkSet {
  const [lap] = reps[0]?.laps ?? [];
  if (
    lap?.plannedCount &&
    reps.every((rep) => rep.laps[0]?.repeatIndex === lap.repeatIndex) &&
    lap.repeatIndex !== null
  ) {
    const steps = new Map(reps.map((rep) => [rep.laps[0]?.stepIndex, rep.length]));
    if (reps.length <= lap.plannedCount * steps.size)
      return build(reps, Array.from(steps.values()), lap.plannedCount);
  }
  const { size, cycles } = pattern(reps);
  if (size * cycles === reps.length)
    return build(
      reps,
      reps.slice(0, size).map((rep) => rep.length),
      cycles,
    );
  // One rep cut short should not turn a regular set into a list of different reps.
  const usual = reps.find(
    (rep) => reps.filter((r) => same(r.length, rep.length)).length > reps.length * 0.6,
  );
  if (usual) return build(reps, [usual.length], reps.length);
  return build(
    reps,
    reps.slice(0, 40).map((rep) => rep.length),
    1,
  );
}
function split(reps: Rep[]): Rep[][] {
  const sets: Rep[][] = [];
  let singles: Rep[] = [];
  const flush = () => {
    if (singles.length) sets.push(singles);
    singles = [];
  };
  for (let i = 0; i < reps.length; ) {
    const repeat = reps[i]?.laps[0]?.repeatIndex ?? null;
    let size = 0;
    if (repeat !== null) {
      while (i + size < reps.length && reps[i + size]?.laps[0]?.repeatIndex === repeat) size++;
    } else {
      const free = reps.slice(i);
      const next = free.findIndex((rep) => (rep.laps[0]?.repeatIndex ?? null) !== null);
      const found = pattern(next < 0 ? free : free.slice(0, next));
      size = found.cycles > 1 ? found.size * found.cycles : 0;
    }
    if (size) {
      flush();
      sets.push(reps.slice(i, i + size));
      i += size;
    } else {
      singles.push(...reps.slice(i, i + 1));
      i++;
    }
  }
  flush();
  return sets;
}

/** Garmin labels every lap of an ordinary run as an interval, so those stay unknown. */
export function interpret(source: SourceLap[]): { intervals: Interval[]; sets: WorkSet[] } {
  const structured = source.some((lap) =>
    /^(warmup|rest|recovery|cooldown)$/.test(lap.intensity ?? ""),
  );
  const intervals: Interval[] = [];
  source.forEach((lap, i) => {
    const role = structured ? (roles[lap.intensity ?? ""] ?? "unknown") : "unknown";
    const current = intervals.at(-1);
    let joined = role !== "unknown" && current?.role === role;
    if (joined && current && role === "work") {
      // Auto Lap splits a long rep. Two finished steps in a row are separate reps.
      const planned = plannedLength(source[i - 1]);
      const recorded = source.slice(current.firstLap, i);
      joined =
        source[i - 1]?.stepIndex === lap.stepIndex &&
        !(planned && (coverage(planned, recorded) ?? 0) >= 0.99);
    }
    if (joined && current) current.lastLap = i;
    else intervals.push({ role, setIndex: null, firstLap: i, lastLap: i });
  });
  const lapsOf = (row: Interval) => source.slice(row.firstLap, row.lastLap + 1);
  const reps = intervals.flatMap((interval, i) => {
    if (interval.role !== "work") return [];
    const next = intervals[i + 1];
    const laps = lapsOf(interval);
    const rest = next?.role === "recovery" ? lapsOf(next) : [];
    return [{ interval, laps, rest, length: repLength(laps) }];
  });
  const groups = split(reps);
  let rep = 0;
  groups.forEach((group, i) => {
    for (const _ of group) {
      const interval = reps[rep++]?.interval;
      if (interval) interval.setIndex = i + 1;
    }
  });
  return { intervals, sets: groups.map(describe) };
}

// Strides added to an easy run are short, fast laps marked by hand.
export function isStride(lap: SourceLap) {
  const { trigger, timerS, distanceM } = lap;
  if (trigger !== "manual" || !timerS || !distanceM) return false;
  return timerS >= 8 && timerS <= 20 && timerS / distanceM <= 0.2;
}

/** Only an explicit name establishes the intended effort. Pace never does. */
export function intentFromName(name: string | null): Intent | null {
  if (!name) return null;
  const found = (
    [
      ["threshold", /\b(threshold|tempo)\b/i],
      ["fartlek", /\bfartlek\b/i],
      ["half", /\b(half[ -]?marathon|hm pace)\b/i],
      ["marathon", /(?<!half[ -]?)\bmarathon (pace|specific)\b/i],
      ["10k", /\b10k (pace|specific)\b/i],
      ["5k", /\b5k (pace|specific)\b/i],
      ["hills", /\bhills?\b/i],
    ] as const
  ).filter(([, words]) => words.test(name));
  return found.length === 1 && found[0] ? found[0][0] : null;
}
