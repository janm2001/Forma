import {
  type BlockNumbers,
  type BlockWeek,
  type PlannedRace,
  raceDistanceM,
  type Stimulus,
} from "@forma/contracts";
import {
  addTo,
  type FinishedRun,
  finishedIntensity,
  noRunning,
} from "../../planning/analysis/intensity";
import { stimuliOfRun } from "../../planning/analysis/run-stimuli";
import { currentPaces, type Paces } from "../../planning/paces/paces";
import type { BlockDates } from "./block-weeks";

/** Under this share of the average a week counts as light. */
const lightShare = 0.6;

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) / 2)] ?? null;
};
const oneDigit = (value: number) => Math.round(value * 10) / 10;

export interface RacedBlock extends BlockDates {
  race: PlannedRace;
  timeS: number | null;
}
/** The race shows what the athlete could run then, so every pace of the block comes from it. */
function pacesFrom({ race, timeS }: RacedBlock): Paces | null {
  if (!timeS) return null;
  return {
    current: currentPaces({ [race]: timeS }),
    goal: (timeS * 1000) / raceDistanceM[race],
  };
}

/** What a block was like. Null when Forma has too few of its weeks to say. */
export function blockNumbers(
  block: RacedBlock,
  weeks: BlockWeek[],
  runs: FinishedRun[],
): BlockNumbers | null {
  // The first weeks can be missing in Forma. A later week without runs is a week off.
  const firstWithRuns = weeks.findIndex(({ distanceM }) => distanceM > 0);
  // A race week and a part of a week would lower the average.
  const whole = weeks.filter(
    ({ startsOn, toRace }, i) => i >= firstWithRuns && toRace > 0 && startsOn >= block.startsOn,
  );
  if (firstWithRuns < 0 || whole.length * 2 < weeks.length - 1 || !whole.length) return null;

  const km = whole.map(({ distanceM }) => distanceM / 1000);
  const averageWeekKm = km.reduce((sum, value) => sum + value, 0) / km.length;
  const paces = pacesFrom(block);
  const training = runs.filter(({ activity }) => activity.intent !== "race");
  const from = whole[0]?.startsOn ?? block.startsOn;
  const to = whole.at(-1)?.startsOn ?? block.raceOn;
  const time = paces
    ? training
        .filter(
          ({ activity: { localDate } }) =>
            localDate >= from && Date.parse(localDate) < Date.parse(to) + 7 * 86400000,
        )
        .reduce((sum, run) => addTo(sum, finishedIntensity(run, paces)), noRunning())
    : null;
  const perWeek = (seconds: number | undefined) =>
    seconds === undefined ? null : Math.round(seconds / 60 / whole.length);
  const sessions = (stimulus: Stimulus) =>
    training.filter(({ activity }) =>
      stimuliOfRun(activity, block.race, paces?.goal ?? null).includes(stimulus),
    ).length;
  const thresholdReps = training.flatMap(({ activity: { intent, sets, leftOut } }) => {
    const work = sets.find(({ main }) => main)?.work;
    return intent === "threshold" && !leftOut && work?.distanceM && work.measuredReps
      ? [work.distanceM / work.measuredReps]
      : [];
  });
  return {
    averageWeekKm: oneDigit(averageWeekKm),
    highestWeekKm: oneDigit(Math.max(...km)),
    lightWeeks: km.filter((value) => value < averageWeekKm * lightShare).length,
    threshold: { sessions: sessions("threshold"), minutesPerWeek: perWeek(time?.threshold) },
    thresholdRepM: median(thresholdReps),
    racePace: { sessions: sessions("racePace"), minutesPerWeek: perWeek(time?.racePace) },
    faster: { sessions: sessions("speed"), minutesPerWeek: perWeek(time?.faster) },
    // The race of the block itself is not training.
    races: runs.filter(
      ({ activity: { intent, localDate } }) => intent === "race" && localDate < block.raceOn,
    ).length,
  };
}
