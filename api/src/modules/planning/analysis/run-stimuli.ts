import {
  type ActivitySummary,
  type PlannedRace,
  raceDistanceM,
  type Stimulus,
} from "@forma/contracts";
import { raceAt } from "../../activities/races/races";

/** How far a pace can be from race pace. */
const closeToPace = 0.03;

/** What a finished run trained, for a race and its pace. Without a type nobody knows. */
export function stimuliOfRun(
  { intent, leftOut, distanceM, sets }: ActivitySummary,
  goalRace: PlannedRace,
  // Null when the time of the race is not known.
  goalPaceSPerKm: number | null,
): Stimulus[] {
  if (leftOut || !intent) return [];
  const goalM = raceDistanceM[goalRace];
  if (intent === "race") {
    const race = raceAt(distanceM);
    if (race === goalRace) return ["racePace"];
    return distanceM && distanceM < goalM ? ["speed"] : [];
  }
  if (intent === "threshold") return ["threshold"];
  if (intent === "hills" || intent === "fartlek") return ["speed"];
  const pace = sets.find(({ main }) => main)?.work.paceSPerKm;
  if (
    intent === goalRace ||
    (pace && goalPaceSPerKm && Math.abs(pace / goalPaceSPerKm - 1) <= closeToPace)
  )
    return ["racePace"];
  const isFaster =
    intent === "speed" || (intent === "5k" && goalM > 5000) || (intent === "10k" && goalM > 10000);
  return isFaster ? ["speed"] : [];
}
