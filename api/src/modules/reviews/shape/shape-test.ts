import type { ActivitySummary, RaceTimes, ShapeTest } from "@forma/contracts";
import { raceAt } from "../../activities/races/races";
import { median } from "../../planning/analysis/fitness";
import { predictShape, usualTimeS } from "./predict-shape";

/** With fewer races one lucky guess decides the test. */
const leastRaces = 5;

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/**
 * Predicts every finished race from the runs before it. The guess it has to beat is always the same
 * shape, the one in the middle of these races. That is strict, because it already knows them.
 */
export function testShape(runs: ActivitySummary[], timesS: RaceTimes): ShapeTest {
  const tested = runs.flatMap(({ intent, distanceM, timerS, localDate }) => {
    const race = intent === "race" ? raceAt(distanceM) : null;
    const predicted = race && predictShape(runs, timesS, { race, raceOn: localDate });
    if (!predicted || !timerS) return [];
    return [{ timerS, predictedS: predicted.timeS, usualS: usualTimeS(race, timesS) }];
  });
  if (!tested.length) return { races: 0, leastRaces, error: null, guessError: null, passed: false };
  const usual = median(tested.map(({ timerS, usualS }) => timerS / usualS));
  const error = average(tested.map(({ timerS, predictedS }) => Math.abs(predictedS / timerS - 1)));
  const guessError = average(
    tested.map(({ timerS, usualS }) => Math.abs((usualS * usual) / timerS - 1)),
  );
  const passed = tested.length >= leastRaces && error < guessError;
  return { races: tested.length, leastRaces, error, guessError, passed };
}
