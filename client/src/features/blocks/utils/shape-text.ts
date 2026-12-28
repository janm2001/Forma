import type { Block, BlockShape, ShapeTest } from "@forma/contracts";
import { day } from "@/features/library";
import { formatTime, paceLabels } from "@/shared/utils/race-time";

export function basisText({ basis }: BlockShape) {
  if (basis.kind === "race")
    return `From your ${paceLabels[basis.race]} on ${day(basis.localDate, true)}.`;
  const kind = basis.kind === "threshold" ? "threshold" : "race pace";
  return `From ${basis.workouts} ${kind} workouts in the six weeks before.`;
}

/** The result next to the prediction. */
export function resultText({ timeS }: Pick<Block, "timeS">, shape: BlockShape) {
  if (!timeS) return null;
  const slowerS = timeS - shape.timeS;
  if (!slowerS) return "You ran exactly that.";
  return `You ran ${formatTime(timeS)}, ${formatTime(Math.abs(slowerS))} ${slowerS > 0 ? "slower" : "faster"}.`;
}

/** How far off the predictions were on finished races, and whether to trust them. */
export function testText(
  { races, leastRaces, error, passed }: ShapeTest,
  { timeS }: Pick<Block, "timeS">,
) {
  if (error === null || races < leastRaces) return "Not tested on enough races yet.";
  // Time in this race is easier to picture than a percent.
  const off = timeS ? formatTime(error * timeS) : `${(error * 100).toFixed(1)}%`;
  return `${passed ? "Usually" : "Rough guess, usually"} ${off} off.`;
}
