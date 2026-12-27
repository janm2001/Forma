import {
  type ActivitySummary,
  type Intent,
  intentSchema,
  type Length,
  ratingSchema,
  type Segment,
  surfaceSchema,
  type Variation,
  type WorkSet,
  workSetSchema,
} from "@forma/contracts";
import { z } from "zod";
import type { Prisma } from "../../../generated/prisma/client";
import { groupKey, groupLabel, lengthLabel } from "../laps/groups";
import { coverage, type Interval, isStride, type SourceLap } from "../laps/interpret";
import { realDistances } from "../laps/treadmill";

export const include = {
  laps: { orderBy: { sequence: "asc" } },
  intervals: { orderBy: { sequence: "asc" } },
} as const;
export type Row = Prisma.ImportedActivityGetPayload<{ include: typeof include }>;

function setLabel({ count, parts }: WorkSet) {
  const text = parts.map((part) => lengthLabel(part.work)).join(" + ");
  if (count === 1) return text;
  return `${count} × ${parts.length > 1 ? `(${text})` : text}`;
}
function recoveryLabel({ count, parts }: WorkSet) {
  const gaps = (count === 1 ? parts.slice(0, -1) : parts).flatMap((part) =>
    part.recovery ? [lengthLabel(part.recovery, true)] : [],
  );
  return [...new Set(gaps)].join(" / ") || null;
}
// Ranks sets of one workout by planned volume. Never displayed.
function volume({ count, parts }: WorkSet) {
  const metres = parts.reduce(
    (sum, { work }) => sum + ("distanceM" in work ? work.distanceM : work.durationS * 5),
    0,
  );
  return count * metres;
}
function code(length: Length | null) {
  if (!length) return "0";
  return "distanceM" in length ? `${length.distanceM}m` : `${length.durationS}s`;
}

function measureWork(reps: SourceLap[][]) {
  // A rep needs both measurements in every lap before it can contribute to pace.
  const measured = reps.filter(
    (laps) =>
      laps.every((lap) => lap.timerS !== null && lap.distanceM !== null && lap.timerS > 0) &&
      laps.some((lap) => (lap.distanceM ?? 0) > 0),
  );
  const laps = measured.flat();
  const timerS = laps.reduce((sum, lap) => sum + (lap.timerS ?? 0), 0);
  const distanceM = laps.reduce((sum, lap) => sum + (lap.distanceM ?? 0), 0);
  const heart = reps.flat().filter((lap) => lap.avgHrBpm && lap.timerS);
  const heartS = heart.reduce((sum, lap) => sum + (lap.timerS ?? 0), 0);
  return {
    reps: reps.length,
    measuredReps: measured.length,
    timerS: measured.length ? timerS : null,
    distanceM: measured.length ? distanceM : null,
    paceSPerKm: distanceM > 0 ? (1000 * timerS) / distanceM : null,
    avgHrBpm: heartS
      ? heart.reduce((sum, lap) => sum + (lap.avgHrBpm ?? 0) * (lap.timerS ?? 0), 0) / heartS
      : null,
  };
}

function variationKey(intent: Intent | null, set: WorkSet) {
  if (intent) return `${intent}_${groupKey(set.parts.map((part) => part.work))}`;
  // Keep unreviewed workouts exact, so one answer never covers different efforts.
  const parts = set.parts.map((part, i) => {
    const last = set.count === 1 && i === set.parts.length - 1;
    return `${code(part.work)}-${last ? 0 : code(part.recovery)}`;
  });
  return ["review", set.count, ...parts].join("_");
}
/** The workout a run belongs to. It needs no laps. */
export function variationOf(row: { sets: unknown; intent: string | null }) {
  const sets = z.array(workSetSchema).parse(row.sets);
  const main = sets[mainIndex(sets)];
  return main ? variationKey(intentSchema.nullable().parse(row.intent), main) : null;
}
/** The set with the most work. */
export const mainOf = (sets: WorkSet[]) => sets[mainIndex(sets)];
function strideCount(laps: SourceLap[]) {
  const count = laps.filter(isStride).length;
  return count >= 3 ? count : 0;
}

function mainIndex(sets: WorkSet[]) {
  return sets.reduce((best, set, i) => (volume(set) > volume(sets[best] ?? set) ? i : best), 0);
}
type Recorded = Pick<Row, "sets" | "surface" | "notes" | "distanceM" | "timerS"> & {
  laps: SourceLap[];
  intervals: Interval[];
};
/** The run with its real treadmill distances. Every other run stays as it was recorded. */
function corrected(row: Recorded) {
  const main = mainIndex(z.array(workSetSchema).parse(row.sets)) + 1;
  const reps = row.intervals.filter(({ role, setIndex }) => role === "work" && setIndex === main);
  return realDistances(row, (lap) =>
    reps.some(({ firstLap, lastLap }) => lap >= firstLap && lap <= lastLap),
  );
}

// 4:00/km, the athlete's own limit.
const slowestRepSPerKm = 240;
/**
 * Reps slower than the athlete trains were run with a slower group. The middle rep decides, because
 * a cool-down that was recorded as a rep can spoil an average.
 */
export function hasSlowReps(row: Recorded) {
  const { laps, treadmill } = corrected(row);
  // Without a correction the pace on a treadmill is only a guess.
  if (row.surface === "treadmill" && !treadmill) return false;
  const main = mainIndex(z.array(workSetSchema).parse(row.sets)) + 1;
  const paces = row.intervals
    .filter(({ role, setIndex }) => role === "work" && setIndex === main)
    .flatMap(
      ({ firstLap, lastLap }) => measureWork([laps.slice(firstLap, lastLap + 1)]).paceSPerKm ?? [],
    )
    .sort((a, b) => a - b);
  return (paces[Math.floor((paces.length - 1) / 2)] ?? 0) > slowestRepSPerKm;
}

/** Reps, recoveries and easy running in order, without Auto Lap splits. */
export function segments(row: Row): Segment[] {
  const strides = !row.intervals.some((i) => i.role === "work") ? strideCount(row.laps) : 0;
  const real = corrected(row).laps;
  let number = 0;
  return row.intervals.map(({ role, firstLap, lastLap }) => {
    const laps = real.slice(firstLap, lastLap + 1);
    const lap = row.laps[firstLap];
    const kind =
      role !== "unknown"
        ? role
        : strides && lap && laps.length === 1 && isStride(lap)
          ? "stride"
          : "lap";
    const heart = laps.filter((l) => l.avgHrBpm && l.timerS);
    const heartS = heart.reduce((sum, l) => sum + (l.timerS ?? 0), 0);
    const total = (key: "distanceM" | "timerS") =>
      laps.some((l) => l[key] === null) ? null : laps.reduce((sum, l) => sum + (l[key] ?? 0), 0);
    return {
      kind,
      number: kind === "work" || kind === "stride" ? ++number : null,
      distanceM: total("distanceM"),
      timerS: total("timerS"),
      avgHrBpm: heartS
        ? heart.reduce((sum, l) => sum + (l.avgHrBpm ?? 0) * (l.timerS ?? 0), 0) / heartS
        : null,
    };
  });
}

export function summarize(row: Row): ActivitySummary {
  const sets = z.array(workSetSchema).parse(row.sets);
  const main = mainIndex(sets);
  const { laps: real, distanceM, treadmill } = corrected(row);
  const mainSet = sets[main];
  const intent = intentSchema.nullable().parse(row.intent);
  // A type the athlete chose always decides.
  const leftOut = intent === "group" || (!intent && hasSlowReps(row));
  return {
    id: row.id,
    revision: row.revision,
    name: row.name,
    startedAt: row.startedAt.toISOString(),
    localDate: row.localDate.toISOString().slice(0, 10),
    distanceM,
    timerS: row.timerS,
    avgHrBpm: row.avgHrBpm,
    intent,
    surface: surfaceSchema.nullable().parse(row.surface),
    rpe: row.rpe,
    rating: ratingSchema.nullable().parse(row.rating),
    notes: row.notes || null,
    summaryOnly: row.detailState === "SUMMARY",
    treadmill,
    strides: sets.length ? 0 : strideCount(row.laps),
    leftOut,
    variationKey: mainSet && !leftOut ? variationKey(intent, mainSet) : null,
    sets: sets.map((set, i) => {
      const intervals = row.intervals.filter(
        (interval) => interval.role === "work" && interval.setIndex === i + 1,
      );
      const lapsOf = (laps: SourceLap[]) =>
        intervals.map(({ firstLap, lastLap }) => laps.slice(firstLap, lastLap + 1));
      return {
        label: setLabel(set),
        repLengths: set.parts.map((part) => part.work),
        recovery: recoveryLabel(set),
        main: i === main,
        plannedReps: set.count * set.parts.length,
        // The watch ended each rep by its own distance, so a corrected one says nothing here.
        completedReps: lapsOf(row.laps).filter((laps, rep) => {
          const part = set.parts[rep % set.parts.length];
          // Allow for GPS and button-press error. An unmeasured rep is never a completion.
          return part && (coverage(part.work, laps) ?? 0) >= 0.95;
        }).length,
        work: measureWork(lapsOf(real)),
      };
    }),
  };
}

export function isComplete(activity: ActivitySummary) {
  const main = activity.sets.find((set) => set.main);
  return !!main && main.completedReps >= main.plannedReps;
}

/** Expects activities newest first. */
export function variations(activities: ActivitySummary[]): Variation[] {
  const groups = new Map<string, ActivitySummary[]>();
  for (const activity of activities) {
    if (!activity.variationKey) continue;
    const group = groups.get(activity.variationKey) ?? [];
    group.push(activity);
    groups.set(activity.variationKey, group);
  }
  return Array.from(groups, ([key, sessions]) => {
    const latest = sessions.find(isComplete) ?? sessions[0];
    const main = latest?.sets.find((set) => set.main);
    if (!latest || !main) return [];
    const completions = sessions.filter(isComplete).length;
    const mains = sessions.flatMap((session) => session.sets.filter((set) => set.main));
    const recoveries = [...new Set(mains.flatMap((set) => set.recovery ?? []))];
    return [
      {
        key,
        intent: latest.intent,
        label: latest.intent ? groupLabel(mains.map((set) => set.repLengths)) : main.label,
        workouts: [...new Set(mains.map((set) => set.label))],
        recovery: recoveries.join(" / ") || null,
        completions,
        partials: sessions.length - completions,
        lastDate: latest.localDate,
        paceSPerKm: main.work.paceSPerKm,
        rpe: latest.rpe,
        surface: latest.surface,
        lastNote: sessions.find((session) => session.notes)?.notes ?? null,
      },
    ];
  })
    .flat()
    .sort((a, b) => b.completions - a.completions || b.lastDate.localeCompare(a.lastDate));
}
