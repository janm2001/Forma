import type { Intent, RaceTimes, Surface } from "@forma/contracts";
import type { PrismaClient } from "../../../generated/prisma/client";
import { intentFromName, interpret } from "../../activities/laps/interpret";
import { behindBest, surelyRace } from "../../activities/races/races";
import { effortOf } from "../../activities/runs/effort";
import { hasSlowReps, mainOf } from "../../activities/runs/summary";
import type { DecodedActivity } from "../files/fit";
import type { GarminActivity } from "../services/garmin.service";
import { prescribedIntent } from "./prescribed-intent";

const surfaces: Record<string, Surface> = {
  treadmill_running: "treadmill",
  track_running: "track",
  trail_running: "trail",
};

export type ClassifiedRun = Awaited<ReturnType<typeof classifyRun>>;

/** Reps, type, effort and surface of a new run. Without laps only the summary is known. */
export async function classifyRun(
  db: PrismaClient,
  run: GarminActivity,
  decoded: DecodedActivity | undefined,
  { localDate, note, bests }: { localDate: string; note: string | null; bests: RaceTimes },
) {
  const laps = decoded?.laps ?? [];
  const { sets, intervals } = interpret(laps);
  const sport = run.activityType.typeKey;
  const measured = { distanceM: run.distance ?? null, timerS: run.duration ?? null };
  const isRace =
    run.eventType?.typeKey === "race" ||
    (behindBest({ sport, ...measured }, bests) ?? Infinity) <= surelyRace;
  const surface = surfaces[sport] ?? null;
  const isSlow = hasSlowReps({ sets, intervals, laps, surface, notes: note, ...measured });
  // Without laps nobody knows whether the run had reps. Slow reps get no type, so they stay out.
  const intent: Intent | null = sets.length
    ? isSlow
      ? null
      : (intentFromName(decoded?.workoutName ?? null) ??
        intentFromName(run.activityName) ??
        (await prescribedIntent(db, localDate, sets)))
    : laps.length && isRace
      ? "race"
      : null;
  const rpe = effortOf(intent, mainOf(sets)) ?? decoded?.rpe;
  return { laps, sets, intervals, sport, surface, intent, rpe };
}
