import {
  type ActivitySummary,
  type FitnessCheck,
  paceRaceSchema,
  type RaceTimes,
  raceDistanceM,
} from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import { raceAt } from "../../activities/races/races";
import { isComplete } from "../../activities/runs/summary";
import { currentPaces, thresholdPercent } from "../paces/paces";

const window = { raceDays: 56, thresholdDays: 42 };
const leastWorkouts = 3;
const leastChange = 0.01;
const mostChange = 0.02;
const askEveryDays = 28;

export const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const [low = 0, high = 0] = [sorted[middle - 1] ?? sorted[middle], sorted[middle]];
  return sorted.length % 2 ? high : (low + high) / 2;
};

/** The 10K time a controlled threshold workout points to, from the usual percent for its reps. */
export function tenKFromThreshold(activity: ActivitySummary) {
  const work = activity.sets.find(({ main }) => main)?.work;
  // The pace of a treadmill is too uncertain, even when it was corrected.
  if (activity.intent !== "threshold" || activity.surface === "treadmill") return null;
  if (!work?.paceSPerKm || !work.distanceM || !isComplete(activity)) return null;
  const percent = thresholdPercent(work.distanceM / work.measuredReps);
  return (work.paceSPerKm / (2 - percent / 100)) * 10;
}

/**
 * Compares the saved times with recent races and threshold workouts. It only suggests. Slower times
 * need both, because one bad race is not lost fitness.
 */
export function readFitness(
  activities: ActivitySummary[],
  timesS: RaceTimes,
  today: string,
  answeredOn?: string,
): FitnessCheck {
  const paces = currentPaces(timesS);
  const tenKS = paces["10k"] * 10;
  const within = (days: number) =>
    activities.filter(({ localDate }) => {
      const ago = daysBetween(localDate, today);
      return ago >= 0 && ago < days;
    });
  const races = within(window.raceDays).flatMap((activity) => {
    const race = activity.intent === "race" ? raceAt(activity.distanceM) : null;
    if (!race || !activity.timerS) return [];
    const change = activity.timerS / ((paces[race] * raceDistanceM[race]) / 1000) - 1;
    return [{ activity, race, timerS: activity.timerS, change }];
  });
  const workouts = within(window.thresholdDays).flatMap((activity) => {
    const time = tenKFromThreshold(activity);
    return time ? [{ activity, tenKS: time }] : [];
  });
  const [lastRace] = [...races].sort((a, b) =>
    b.activity.startedAt.localeCompare(a.activity.startedAt),
  );
  const changeOf = (list: typeof workouts) =>
    list.length >= leastWorkouts ? median(list.map((item) => item.tenKS)) / tenKS - 1 : null;
  const fromWorkouts = changeOf(workouts);
  // After a race only newer workouts can say more than the race does.
  const sinceRace = lastRace
    ? changeOf(workouts.filter(({ activity }) => activity.localDate > lastRace.activity.localDate))
    : fromWorkouts;

  function suggest(): FitnessCheck["suggestion"] {
    const isAnswered = answeredOn && daysBetween(answeredOn, today) < askEveryDays;
    const isNewRace = lastRace && answeredOn && lastRace.activity.localDate > answeredOn;
    if (isAnswered && !isNewRace) return null;
    const scaled = (change: number, basis: "race" | "threshold") => {
      const factor = 1 + Math.max(-mostChange, Math.min(mostChange, change));
      const times = paceRaceSchema.options.flatMap((race) => {
        const time = timesS[race];
        return time ? [[race, Math.round(time * factor)]] : [];
      });
      return {
        timesS: Object.fromEntries(times) as RaceTimes,
        percent: Math.round((factor - 1) * 1000) / 10,
        basis,
      };
    };
    if (lastRace && lastRace.change <= -leastChange) return scaled(lastRace.change, "race");
    if (sinceRace !== null && sinceRace <= -leastChange) return scaled(sinceRace, "threshold");
    if (lastRace && fromWorkouts !== null) {
      const smaller = Math.min(lastRace.change, fromWorkouts);
      if (smaller >= leastChange) return scaled(smaller, "race");
    }
    return null;
  }

  const label = ({ sets }: ActivitySummary) => sets.find(({ main }) => main)?.label ?? "";
  return {
    tenKS,
    suggestion: suggest(),
    evidence: [
      ...races.map(({ activity, change }) => ({
        activityId: activity.id,
        localDate: activity.localDate,
        kind: "race" as const,
        label: activity.name,
        tenKS: tenKS * (1 + change),
      })),
      ...workouts.map(({ activity, tenKS: time }) => ({
        activityId: activity.id,
        localDate: activity.localDate,
        kind: "threshold" as const,
        label: label(activity),
        tenKS: time,
      })),
    ].sort((a, b) => b.localDate.localeCompare(a.localDate)),
  };
}
