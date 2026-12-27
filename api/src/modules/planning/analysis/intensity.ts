import type { ActivitySummary, Intensity, Segment } from "@forma/contracts";
import { type Paces, pacedSteps, pacesIn, readWorkout } from "../paces/paces";

type Zone = keyof Intensity;
interface Part {
  zone: Zone;
  seconds: number;
}
/** A finished run with its laps in order. */
export interface FinishedRun {
  activity: ActivitySummary;
  segments: Segment[];
}
export const noRunning = (): Intensity => ({ easy: 0, threshold: 0, racePace: 0, faster: 0 });
export const addTo = (sum: Intensity, more: Intensity): Intensity => ({
  easy: sum.easy + more.easy,
  threshold: sum.threshold + more.threshold,
  racePace: sum.racePace + more.racePace,
  faster: sum.faster + more.faster,
});

/** Threshold starts at 85% of 10K pace. Race pace has 2% on both sides. */
function zoneOf(paceSPerKm: number, { current, goal }: Paces, canBeRacePace = true): Zone {
  if (canBeRacePace && Math.abs(paceSPerKm / goal - 1) <= 0.02) return "racePace";
  const ten = current["10k"];
  if (paceSPerKm > ten * 1.15) return "easy";
  // Rounded paces such as 3:11/km still count as 10K pace.
  return paceSPerKm >= ten - 1 ? "threshold" : "faster";
}

/** Adds up seconds and rounds them, so the parts always make the whole. */
function collect(parts: Part[], total: number): Intensity {
  const sum = noRunning();
  for (const { zone, seconds } of parts) sum[zone] += seconds;
  const rounded: Intensity = {
    easy: 0,
    threshold: Math.round(sum.threshold),
    racePace: Math.round(sum.racePace),
    faster: Math.round(sum.faster),
  };
  // Pauses in the record and roundings end up here.
  rounded.easy = Math.max(
    0,
    Math.round(total) - rounded.threshold - rounded.racePace - rounded.faster,
  );
  return rounded;
}

export function plannedIntensity(text: string, paces: Paces): Intensity {
  const steps = pacedSteps(readWorkout(text, paces)?.definition.steps ?? [], paces);
  const uses = pacesIn(text, paces);
  const goalPaces = uses
    .filter(({ key, percent }) => key === "goal" && Math.abs(percent - 100) <= 2)
    .map((use) => use.paceSPerKm);
  const parts = steps.map(({ role, pace, seconds, byFeel }): Part => {
    if (role !== "work") return { zone: "easy", seconds };
    // Hills and strides have no pace.
    if (byFeel) return { zone: "faster", seconds };
    // The text says what race pace is. Past days only have the numbers.
    if (goalPaces.includes(pace)) return { zone: "racePace", seconds };
    return { zone: zoneOf(pace, paces, !uses.length), seconds };
  });
  return collect(
    parts,
    steps.reduce((sum, { seconds }) => sum + seconds, 0),
  );
}

export function raceIntensity(
  race: { paceSPerKm: number; seconds: number; isGoal: boolean },
  easyS: number,
  paces: Paces,
): Intensity {
  const zone = race.isGoal ? "racePace" : zoneOf(race.paceSPerKm, paces);
  return collect([{ zone, seconds: race.seconds }], race.seconds + easyS);
}

export function finishedIntensity({ activity, segments }: FinishedRun, paces: Paces): Intensity {
  const { timerS, distanceM, intent, leftOut, surface, treadmill } = activity;
  const total = timerS ?? segments.reduce((sum, segment) => sum + (segment.timerS ?? 0), 0);
  const isGuess = surface === "treadmill" && !treadmill;
  const byPace = (metres: number | null, seconds: number): Zone =>
    metres && !isGuess ? zoneOf((seconds * 1000) / metres, paces, intent !== "threshold") : "easy";
  // One pace says more about a race than its laps do.
  if (!segments.length || intent === "race")
    return collect([{ zone: byPace(distanceM, total), seconds: total }], total);
  const parts = segments.flatMap(({ kind, distanceM: metres, timerS: seconds }): Part[] => {
    if (!seconds) return [];
    if (kind === "stride") return [{ zone: "faster", seconds }];
    if (kind === "lap") return [{ zone: byPace(metres, seconds), seconds }];
    if (kind !== "work") return [];
    if (intent === "hills") return [{ zone: "faster", seconds }];
    const zone = byPace(metres, seconds);
    // Reps with a type are never easy running, even when their pace is missing.
    if (zone !== "easy" || !intent || leftOut) return [{ zone, seconds }];
    const isSteady = intent === "threshold" || intent === "half" || intent === "marathon";
    return [{ zone: isSteady ? "threshold" : "faster", seconds }];
  });
  return collect(parts, total);
}
