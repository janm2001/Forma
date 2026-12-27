import type { ActivitySummary } from "@forma/contracts";

const progression =
  /\d{1,2}[:.]\d\d(?:\s*(?:min)?\s*\/\s*km)?\s*(?:-+>?|–|→|to|do)\s*\d{1,2}[:.]\d\d(?:\s*(?:min)?\s*\/\s*km)?/gi;
// In English or Croatian.
const average =
  /\b(?:avg|ave|average|prosjek|prosje[cč]n\w*)\b[^\d\n]{0,30}(\d{1,2}):([0-5]\d)(?![:\d])/i;
const perKm = /(?<![\d:.])(\d{1,2})[:.]([0-5]\d)\s*(?:min)?\s*\/\s*km\b/gi;

/** The one average pace a note gives, such as 3:20/km or avg 4:05. Two different paces give none. */
export function notedPace(notes: string | null) {
  // A progression such as 3:35 -> 3:26/km is no average.
  const text = notes?.replace(progression, " ") ?? "";
  const named = average.exec(text);
  const paces = (named ? [named] : [...text.matchAll(perKm)]).map(
    ([, minutes, seconds]) => Number(minutes) * 60 + Number(seconds),
  );
  const [pace, ...others] = new Set(paces);
  if (!pace || others.length || pace < 120 || pace > 900) return null;
  return { pace, isAverage: !!named };
}

interface Lap {
  distanceM: number | null;
  timerS: number | null;
}
interface Run<L extends Lap> {
  surface: string | null;
  notes: string | null;
  distanceM: number | null;
  timerS: number | null;
  laps: L[];
}
interface Real<L extends Lap> {
  distanceM: number | null;
  laps: L[];
  treadmill: ActivitySummary["treadmill"];
}

const sum = (laps: Lap[], key: keyof Lap) =>
  laps.reduce((total, lap) => total + (lap[key] ?? 0), 0);
const paceOf = (timerS: number, distanceM: number) =>
  distanceM > 0 && timerS > 0 ? (1000 * timerS) / distanceM : null;

/**
 * Corrects the distances of a treadmill run. A pace in the notes comes first, then a distance that
 * was corrected in Garmin, which leaves the laps as they were. The record itself never changes.
 */
export function realDistances<L extends Lap>(
  run: Run<L>,
  isRep: (index: number) => boolean,
): Real<L> {
  const { laps, distanceM, timerS } = run;
  const asRecorded: Real<L> = { distanceM, laps, treadmill: null };
  if (run.surface !== "treadmill") return asRecorded;
  const recordedM = sum(laps, "distanceM");
  const totalS = timerS ?? sum(laps, "timerS");
  const setInGarmin =
    distanceM && recordedM && Math.abs(distanceM - recordedM) > recordedM * 0.005
      ? distanceM
      : null;
  const scaled = (factor: (index: number) => number) =>
    laps.map((lap, i) => ({
      ...lap,
      distanceM: lap.distanceM === null ? null : lap.distanceM * factor(i),
    }));

  const note = notedPace(run.notes);
  const runPace = paceOf(totalS, distanceM ?? recordedM);
  if (note && totalS) {
    const noted = note.pace;
    const reps = laps.filter((lap, i) => isRep(i) && lap.distanceM && lap.timerS);
    const repsM = sum(reps, "distanceM");
    const repPace = paceOf(sum(reps, "timerS"), repsM);
    const apart = (pace: number) => Math.abs(Math.log(noted / pace));
    // A pace in the notes of a workout usually means its reps. The recorded paces tell.
    if (repPace && (!runPace || apart(repPace) <= apart(runPace))) {
      const inReps = repPace / noted;
      const restM = recordedM - repsM;
      // The rest of the run keeps the distance that was set in Garmin.
      const left = setInGarmin && restM > 0 ? (setInGarmin - repsM * inReps) / restM : 1;
      const keepsTotal = left >= 0.5 && left <= 2;
      const inRest = keepsTotal ? left : 1;
      const real = scaled((i) => (isRep(i) ? inReps : inRest));
      return {
        laps: real,
        distanceM: sum(real, "distanceM"),
        treadmill: { source: "note", of: "reps", paceSPerKm: noted },
      };
    }
    // Far from the whole run, a pace without “average” is only about a part of it.
    if (note.isAverage || (runPace && apart(runPace) <= 0.15)) {
      const realM = (1000 * totalS) / noted;
      return {
        laps: recordedM ? scaled(() => realM / recordedM) : laps,
        distanceM: realM,
        treadmill: { source: "note", of: "run", paceSPerKm: noted },
      };
    }
  }
  if (setInGarmin && runPace)
    return {
      laps: scaled(() => setInGarmin / recordedM),
      distanceM,
      treadmill: { source: "garmin", of: "run", paceSPerKm: runPace },
    };
  return asRecorded;
}
