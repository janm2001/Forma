import {
  type CrossSport,
  expandSteps,
  type GoalRace,
  type PaceRace,
  type PlanDay,
  type PlannedRace,
  type PlanSettings,
  paceRaceSchema,
  type RaceLength,
  raceDistanceM,
  type WorkoutPreview,
  type WorkoutStep,
} from "@forma/contracts";
import { preview } from "../../workouts/language/preview";

const races = paceRaceSchema.options;
/** What a pace is called in a title. */
export const paceNames: Record<PaceRace, string> = {
  "800m": "800 m pace",
  "1500m": "1500 m pace",
  "3k": "3K pace",
  "5k": "5K pace",
  "10k": "10K pace",
  half: "half marathon pace",
};

/** Percent of pace, as John Davis uses it. 95% of 3:10/km is 5% slower, 3:19.5/km. */
const atPercent = (paceSPerKm: number, percent: number) => paceSPerKm * (2 - percent / 100);

// Neighbouring races are 5% apart. From 800 m to 1500 m it is 7%, or 4–5 seconds a lap.
const [shortStep, step] = [1.07, 1.05];
const spread = races.map((_, index) => (index ? shortStep * step ** (index - 1) : 1));

/** Fills in missing races from the nearest known one. */
export function currentPaces(timesS: PlanSettings["timesS"]): Record<PaceRace, number> {
  const known = races.flatMap((race, index) => {
    const timeS = timesS[race];
    return timeS ? [{ index, pace: (timeS * 1000) / raceDistanceM[race] }] : [];
  });
  const paces = races.map((_, index) => {
    const distance = Math.min(...known.map((item) => Math.abs(item.index - index)));
    const nearest = known
      .filter((item) => Math.abs(item.index - index) === distance)
      .map(({ index: from, pace }) => (pace * (spread[index] ?? 1)) / (spread[from] ?? 1));
    return nearest.reduce((sum, pace) => sum + pace, 0) / nearest.length;
  });
  return Object.fromEntries(races.map((race, i) => [race, paces[i]])) as Record<PaceRace, number>;
}

/** The pace for any distance, between the two nearest races or beyond the last one. */
export function paceAt(distanceM: number, current: Paces["current"]) {
  const [shortest, longest] = [raceDistanceM["800m"], raceDistanceM.half];
  if (distanceM < shortest)
    return (
      current["800m"] *
      shortStep ** (Math.log(distanceM / shortest) / Math.log(raceDistanceM["1500m"] / shortest))
    );
  // Every time the distance doubles, the pace is one step slower.
  if (distanceM >= longest) return current.half * step ** Math.log2(distanceM / longest);
  const index = races.findIndex((race) => raceDistanceM[race] > distanceM);
  const [from, to] = [races[index - 1] ?? "800m", races[index] ?? "half"];
  const share =
    Math.log(distanceM / raceDistanceM[from]) / Math.log(raceDistanceM[to] / raceDistanceM[from]);
  return current[from] + (current[to] - current[from]) * share;
}

/** The distance of a race. A race over a set time is as long as you can run in it now. */
export function raceMetres(length: RaceLength, current: Paces["current"]) {
  if ("distanceM" in length) return length.distanceM;
  let metres = 10000;
  // Each round uses the pace of the last estimate. It settles after a few.
  for (let i = 0; i < 12; i++) metres = (length.durationS * 1000) / paceAt(metres, current);
  return Math.round(metres / 100) * 100;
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
  current: Record<PaceRace, number>;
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
  const race = all.find((item): item is GoalRace => item.priority === "A");
  if (!race) throw new Error("Missing A race");
  return race;
}

const targets =
  /(?:(\d+(?:\.\d+)?)\s*(min|km|m|s)\s*(?:float\s*)?)?@\s*(?:(\d{2,3}(?:\.\d+)?)%\s*(?:of\s+)?)?(goal|threshold|800m|1500m|3k|5k|10k|half(?:[ -]?marathon)?|hm)\b(?:\s+pace\b)?/gi;

/** A pace in a text, such as @95% 10k or 6x1km @threshold. */
export interface PaceUse {
  key: "goal" | "threshold" | PaceRace;
  percent: number;
  // The length of the rep, such as 1 km. It decides the pace of controlled threshold.
  length?: string;
  paceSPerKm: number;
}
function readPace(match: RegExpMatchArray | string[], { current, goal }: Paces): PaceUse {
  const [, amount, unit = "m", share, name = ""] = match;
  const lower = name.toLowerCase();
  const key = (/^h/.test(lower) ? "half" : lower) as PaceUse["key"];
  const ten = current["10k"];
  let pace: number;
  if (key === "goal") pace = goal;
  else if (key === "threshold") {
    // Time counts as distance at threshold pace: ten minutes are about 3 km.
    const perUnitM = { km: 1000, m: 1, min: 60000 / (ten * 1.05), s: 1000 / (ten * 1.05) };
    const repM = Number(amount ?? 1000) * perUnitM[unit.toLowerCase() as keyof typeof perUnitM];
    pace = atPercent(ten, thresholdPercent(repM));
  } else pace = current[key];
  const percent = Number(share ?? 100);
  return {
    key,
    percent,
    length: amount && `${amount} ${unit.toLowerCase()}`,
    paceSPerKm: Math.round(atPercent(pace, percent)),
  };
}
/** Every pace a text uses. Fixed paces such as @3:20/km explain themselves. */
export const pacesIn = (text: string, paces: Paces) =>
  [...text.matchAll(targets)].map((match) => readPace(match, paces));

/** Replaces @goal, @threshold, @10k and @95% 10k with a pace in minutes per kilometre. */
export function resolveText(text: string, paces: Paces) {
  return text.replace(targets, (...match: string[]) => {
    const { paceSPerKm } = readPace(match, paces);
    const [whole = ""] = match;
    const fixed = `@${Math.floor(paceSPerKm / 60)}:${String(paceSPerKm % 60).padStart(2, "0")}/km`;
    return whole.slice(0, whole.indexOf("@")) + fixed;
  });
}

/** Reads a planned workout. An easy day without text has no steps. */
export function readWorkout(text: string, paces: Paces): WorkoutPreview | null {
  return text ? preview({ rawText: resolveText(text, paces) }) : null;
}

/** Relaxed running, about 4:37/km for a 31:55 10K. */
export const easyPace = ({ current }: Pick<Paces, "current">) => current["10k"] * 1.45;
/** The kilometres of the longest easy run, from its minutes. */
export const longestEasyKm = (minutes: number, paces: Pick<Paces, "current">) =>
  Math.round((minutes * 60) / easyPace(paces));

/** Pairs each step with its pace and time. Recoveries without a pace are a slow jog. */
export function pacedSteps(steps: WorkoutStep[], paces: Paces) {
  const ten = paces.current["10k"];
  return expandSteps(steps).map(({ step }) => {
    const { role, duration } = step;
    const pace =
      step.role === "work"
        ? (step.target?.paceSPerKm ?? ten)
        : step.role === "recovery"
          ? (step.paceSPerKm ?? ten * 1.9)
          : easyPace(paces);
    return {
      role,
      duration,
      pace,
      seconds: "distanceM" in duration ? (duration.distanceM * pace) / 1000 : duration.durationS,
      byFeel: step.role === "work" && !step.target?.paceSPerKm,
    };
  });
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
  return Math.round(pacedSteps(steps, paces).reduce((sum, { seconds }) => sum + seconds, 0));
}

const crossNames: Record<CrossSport, string> = {
  bike: "Bike",
  elliptical: "Elliptical",
  swim: "Swim",
  aquaJog: "Aqua jog",
};
/** Cross-training is planned by time, such as Bike 45 min. It adds no running kilometres. */
export const crossTitle = (sport: CrossSport, durationS: number) =>
  `${crossNames[sport]} ${Math.round(durationS / 60)} min`;
/** The running a day stands for. Cross-training counts as the easy run it replaces. */
export const runningM = (
  { kind, text, distanceM }: Pick<PlanDay, "kind" | "text" | "distanceM">,
  paces: Paces,
) =>
  kind === "cross"
    ? distanceOf(readWorkout(text, paces)?.definition.steps ?? [], paces)
    : distanceM;

// Track reps such as 1200 m and 1600 m keep their metres.
const amount = (metres: number) =>
  metres % 1000 === 0 || (metres > 2000 && metres % 100 === 0)
    ? `${metres / 1000} km`
    : `${metres} m`;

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
  const [, percent, pace = ""] = /@\s*(?:(\d+(?:\.\d+)?)\s*%)?\s*(\w*)/.exec(text) ?? [];
  const race = paceRaceSchema.safeParse(pace.toLowerCase()).data;
  const effort = percent
    ? ` at ${percent}%`
    : race
      ? ` at ${paceNames[race]}`
      : ({ threshold: " threshold", goal: " race pace" }[pace.toLowerCase()] ?? "");
  // Shorter reps after the main work are named too, as in threshold plus.
  const [, second] = groups;
  const isPlus =
    groups.length === 2 &&
    main === first &&
    second &&
    second.count > 1 &&
    size(second) < size(main);
  const plus = isPlus ? ` + ${second.count}×${length(second)}` : "";
  return `${name}${effort}${main.recovery?.kind === "float" ? " with float" : ""}${plus}`;
}
