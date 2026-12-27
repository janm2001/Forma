import {
  expandSteps,
  type PlannedRace,
  type PlanSettings,
  plannedRaceSchema,
  type WorkoutPreview,
  type WorkoutStep,
} from "@forma/contracts";
import { preview } from "../workouts/preview";

export const raceDistanceM: Record<PlannedRace, number> = {
  "1500m": 1500,
  "3k": 3000,
  "5k": 5000,
  "10k": 10000,
  half: 21097.5,
};
const races = plannedRaceSchema.options;

/** Percent of pace, as John Davis uses it. 95% of 3:10/km is 5% slower, 3:19.5/km. */
export const atPercent = (paceSPerKm: number, percent: number) => paceSPerKm * (2 - percent / 100);

/** Fills in missing races from the nearest known one. Neighbouring races are 5% apart. */
export function currentPaces(timesS: PlanSettings["timesS"]): Record<PlannedRace, number> {
  const known = races.flatMap((race, index) => {
    const timeS = timesS[race];
    return timeS ? [{ index, pace: (timeS * 1000) / raceDistanceM[race] }] : [];
  });
  const paces = races.map((_, index) => {
    const distance = Math.min(...known.map((item) => Math.abs(item.index - index)));
    const nearest = known
      .filter((item) => Math.abs(item.index - index) === distance)
      .map(({ index: from, pace }) => pace * 1.05 ** (index - from));
    return nearest.reduce((sum, pace) => sum + pace, 0) / nearest.length;
  });
  return Object.fromEntries(races.map((race, i) => [race, paces[i]])) as Record<
    PlannedRace,
    number
  >;
}

// Rep length and percent of 10K pace that keep threshold controlled.
const thresholdPercents = [
  [400, 100],
  [1000, 97],
  [2000, 94],
  [3000, 91],
] as const;
export function thresholdPercent(repM: number) {
  const [first, ...rest] = thresholdPercents;
  let [fromM, from]: readonly [number, number] = first;
  if (repM <= fromM) return from;
  for (const [toM, to] of rest) {
    if (repM <= toM) return from + ((repM - fromM) / (toM - fromM)) * (to - from);
    [fromM, from] = [toM, to];
  }
  return from;
}

export interface Paces {
  current: Record<PlannedRace, number>;
  goal: number;
}
export function pacesOf(settings: PlanSettings): Paces & { race: PlannedRace } {
  const race = goalRace(settings).race;
  return {
    race,
    current: currentPaces(settings.timesS),
    goal: (settings.goalTimeS * 1000) / raceDistanceM[race],
  };
}
export function goalRace({ races: all }: PlanSettings) {
  const race = all.find(({ priority }) => priority === "A");
  if (!race) throw new Error("Missing A race");
  return race;
}

const targets =
  /(?:(\d+(?:\.\d+)?)\s*(min|km|m|s)\s*(?:float\s*)?)?@\s*(?:(\d{2,3}(?:\.\d+)?)%\s*(?:of\s+)?)?(goal|threshold|1500m|3k|5k|10k|half(?:[ -]?marathon)?|hm)\b(?:\s+pace\b)?/gi;

/** Replaces @goal, @threshold, @10k and @95% 10k with a pace in minutes per kilometre. */
export function resolveText(text: string, { current, goal }: Paces) {
  return text.replace(
    targets,
    (
      match,
      amount: string | undefined,
      unit: string | undefined,
      percent: string | undefined,
      name: string,
    ) => {
      const key = name.toLowerCase();
      const ten = current["10k"];
      let pace: number;
      if (key === "goal") pace = goal;
      else if (key === "threshold") {
        const length = Number(amount ?? 1000);
        // Time counts as distance at threshold pace: ten minutes are about 3 km.
        const perUnitM = { km: 1000, m: 1, min: 60000 / (ten * 1.05), s: 1000 / (ten * 1.05) };
        const repM = length * (perUnitM[unit?.toLowerCase() as keyof typeof perUnitM] ?? 1);
        pace = atPercent(ten, thresholdPercent(repM));
      } else pace = current[(/^h/.test(key) ? "half" : key) as PlannedRace];
      const seconds = Math.round(atPercent(pace, Number(percent ?? 100)));
      const fixed = `@${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}/km`;
      return match.slice(0, match.indexOf("@")) + fixed;
    },
  );
}

/** Reads a planned workout. An easy day without text has no steps. */
export function readWorkout(text: string, paces: Paces): WorkoutPreview | null {
  return text ? preview({ rawText: resolveText(text, paces) }) : null;
}

/** Relaxed running, about 4:37/km for a 31:55 10K. */
export const easyPace = ({ current }: Pick<Paces, "current">) => current["10k"] * 1.45;

/** Pairs each step with its pace. Recoveries without one are a slow jog. */
function pacedSteps(steps: WorkoutStep[], paces: Paces) {
  const ten = paces.current["10k"];
  return expandSteps(steps).map(({ step }) => ({
    duration: step.duration,
    pace:
      step.role === "work"
        ? (step.target?.paceSPerKm ?? ten)
        : step.role === "recovery"
          ? (step.paceSPerKm ?? ten * 1.9)
          : easyPace(paces),
  }));
}

/** Estimates the kilometres of a workout, including warm-up, recoveries and cool-down. */
export function distanceOf(steps: WorkoutStep[], paces: Paces) {
  const metres = pacedSteps(steps, paces).reduce(
    (sum, { duration, pace }) =>
      sum + ("distanceM" in duration ? duration.distanceM : (duration.durationS * 1000) / pace),
    0,
  );
  return Math.round(metres / 100) * 100;
}

/** Estimates how long the same workout takes. */
export function durationOf(steps: WorkoutStep[], paces: Paces) {
  const seconds = pacedSteps(steps, paces).reduce(
    (sum, { duration, pace }) =>
      sum + ("distanceM" in duration ? (duration.distanceM * pace) / 1000 : duration.durationS),
    0,
  );
  return Math.round(seconds);
}

const amount = (metres: number) =>
  metres >= 1000 && metres % 100 === 0 ? `${metres / 1000} km` : `${metres} m`;

/** A short name for a planned workout, such as 5×2 km race pace. */
export function nameWorkout(text: string, steps: WorkoutStep[]) {
  const groups = steps.flatMap((step) => (step.role === "repeat" ? [step] : []));
  const [first] = groups;
  const easy = steps.flatMap((step) => (step.role === "easy" ? [step] : []));
  if (!first || easy.length) {
    const metres = easy.reduce(
      (sum, { duration }) => sum + ("distanceM" in duration ? duration.distanceM : 0),
      0,
    );
    // Short fast runs after an easy run are strides, or hill sprints when they are timed.
    const extra = first && ("distanceM" in first.work.duration ? " + strides" : " + hill sprints");
    return `${metres ? `Easy ${amount(metres)}` : "Easy run"}${extra ?? ""}`;
  }
  const length = ({ work: { duration } }: typeof first) =>
    "distanceM" in duration
      ? amount(duration.distanceM)
      : duration.durationS % 60
        ? `${duration.durationS} s`
        : `${duration.durationS / 60} min`;
  // Five seconds of work are worth about 20 metres.
  const size = ({ count, work: { duration } }: typeof first) =>
    count * ("distanceM" in duration ? duration.distanceM : duration.durationS * 4);
  const main = groups.reduce((best, group) => (size(group) > size(best) ? group : best));
  const reps = groups.flatMap((group) => Array<string>(group.count).fill(length(group)));
  // Short ladders of whole kilometres read best as 3-2-2-1 km.
  const isLadder = groups.length > 1 && reps.length <= 6 && reps.every((rep) => / km$/.test(rep));
  const name = isLadder
    ? `${reps.map((rep) => rep.slice(0, -3)).join("-")} km`
    : main.count > 1
      ? `${main.count}×${length(main)}`
      : length(main);
  // The first pace belongs to the main work. A later one can be a float.
  const [, percent, pace] = /@\s*(?:(\d+(?:\.\d+)?)\s*%)?\s*(\w*)/.exec(text) ?? [];
  const effort = percent
    ? ` at ${percent}%`
    : ({ threshold: " threshold", goal: " race pace" }[pace?.toLowerCase() ?? ""] ?? "");
  return `${name}${effort}${main.recovery?.kind === "float" ? " with float" : ""}`;
}
