import type { DayKind } from "@forma/contracts";
import { daysBetween, offset } from "../../../common/dates";
import {
  crossTitle,
  distanceOf,
  easyPace,
  longestEasyKm,
  nameWorkout,
  readWorkout,
  runningM,
} from "../paces/paces";
import type { Workout } from "../workouts/workout";
import { titled, withWarmUp } from "../workouts/workout-parts";
import { isShortRace, metresOf, type PlanContext, type StoredDay } from "./plan-context";
import type { Step } from "./specific-work";
import type { PlanWeek } from "./weeks";

interface Placed {
  workout: Workout;
  day?: number;
  step?: Step;
}

/** One session alone is no progression. */
const countOf = (step?: Step) =>
  step && step.total > 1 ? ` Step ${step.number} of ${step.total}.` : "";

function explain({ workout, step }: Placed, week: PlanWeek, date: string, context: PlanContext) {
  const { goal, settings, decide } = context;
  if (workout.kind === "workout" && workout.training === "threshold")
    return "Threshold plus. Controlled threshold first, then short fast reps. It links your threshold to race pace and needs the recovery of a hard workout.";
  if (workout.side && workout.training === "hills")
    return "Hills build strength for speed. In this phase they take turns with fast reps on the track, and stop before the race specific phase.";
  if (workout.side === "slower")
    return "Slower than race pace, so you can hold race pace for longer. Speed has its own day in this phase.";
  switch (workout.training) {
    case "racePace": {
      const left = `${daysBetween(date, goal.localDate)} days before the race`;
      if (!step) return "At race pace, to prepare you for the race itself.";
      const { number, total, peak } = step;
      const count = `Step ${number} of ${total} at race pace.`;
      if (number < peak) return `${count} The sessions grow until the biggest one.`;
      if (number < total)
        return number === peak
          ? `The biggest race pace workout, ${left}. The last one is a little smaller, so you are fresh for the race.`
          : `${count} A little smaller than the biggest one, so you are fresh for the race.`;
      const advice =
        goal.race === "10k" && settings.highestWeekKm <= 105 && workout.text.includes("1x3km")
          ? " John Davis suggests 4×2 km here if you run 80–105 km a week."
          : "";
      return total > 1 && number === peak
        ? `The last and biggest race pace workout, ${left}.${advice}`
        : `The last big race pace workout, ${left}.${advice}`;
    }
    case "specialBlock":
      return `Two workouts in one day, harder than a race. At least ${decide.recovery(week.phase).block} easy days follow.`;
    case "hills":
      return "Hills build strength. They stop before the race specific phase.";
    case "speed":
      return week.phase === "specific"
        ? `Slightly faster than race pace, so race pace feels easier.${countOf(step)}`
        : "Faster than race pace. This phase builds speed apart from endurance.";
    case "longFastRun":
      if (week.phase === "specific")
        return "Endurance next to race pace, so you can hold it for the whole race.";
      return workout.kind === "threshold"
        ? "Your long run as threshold reps. With warm-up and cool-down it is a long day."
        : "Steady running, to hold race pace for longer.";
    case "threshold":
      return "Controlled threshold. You should feel able to do more at the end.";
    default:
      if (workout.kind === "tuneUp") return "Short and controlled, to stay sharp for the race.";
      return week.phase === "general"
        ? "The harder session of this week, next to threshold."
        : `Below race pace, with enough reps to build endurance for it.${countOf(step)}`;
  }
}

function toDays(placed: Placed, week: PlanWeek, localDate: string, context: PlanContext) {
  const { workout } = placed;
  const { kind, training, link } = workout;
  const { decide, paces } = context;
  const list = training && decide.list(training, training === "racePace" ? "specific" : week.phase);
  const keys = training ? decide.reasons(training, week.phase) : [];
  const parts = workout.afternoon ? [workout.text, workout.afternoon] : [workout.text];
  return parts.map((part, i): StoredDay => {
    const text = withWarmUp(part);
    const steps = readWorkout(text, paces)?.definition.steps ?? [];
    return {
      localDate,
      part: i ? 2 : 1,
      phase: week.phase,
      kind,
      title:
        kind === "block"
          ? `Special block, ${i ? "afternoon" : "morning"}`
          : titled(workout, nameWorkout(text, steps)),
      text,
      distanceM: distanceOf(steps, paces),
      why: explain(placed, week, localDate, context),
      link: link ?? null,
      principleKeys: [...new Set(list ? [list.key, ...keys] : keys)],
      edited: false,
    };
  });
}

const raceReasons = {
  A: "The race this plan is for.",
  B: "An important race. The days around it are easy, and it replaces a hard workout.",
  C: "This race replaces a hard workout.",
};

const baseOf = ({ phase }: PlanWeek) => ({ phase, link: null, edited: false });
const datesOf = ({ startsOn }: PlanWeek, { settings, goal }: PlanContext) =>
  [0, 1, 2, 3, 4, 5, 6]
    .map((day) => offset(startsOn, day))
    .filter((date) => date >= settings.startsOn && date <= goal.localDate);

/** The races, workouts and kept days of a week. The other days are still open. */
export function setDays(week: PlanWeek, workouts: Placed[], context: PlanContext): StoredDay[] {
  const { startsOn, phase, races } = week;
  return datesOf(week, context).flatMap((localDate): StoredDay[] => {
    const race = races.find((item) => item.localDate === localDate);
    if (race)
      return [
        {
          ...baseOf(week),
          localDate,
          part: 1,
          kind: "race",
          title: race.name,
          text: "",
          // With 3 km of warm-up and 2 km of cool-down.
          distanceM: Math.round(metresOf(race, context) / 100) * 100 + 5000,
          why: raceReasons[race.priority],
          principleKeys: [],
        },
      ];
    const kept = context.keptOn(localDate);
    if (kept.length) return kept.map((day) => ({ ...day, phase }));
    const placed = workouts.find(({ day }) => day === daysBetween(startsOn, localDate));
    return placed ? toDays(placed, week, localDate, context) : [];
  });
}

/** The kilometres of a long easy run, or 0. Only some races and principles ask for one. */
function longRunKm(week: PlanWeek, done: StoredDay[], { decide, goal }: PlanContext) {
  const { phase, races, targetKm } = week;
  const isHalf = goal.race === "half";
  const wanted = decide.training("longRun", phase)?.value ?? (isHalf ? 1 : 0);
  // A long steady run already does this job.
  const steady = done.some(({ kind, distanceM }) => kind === "steady" && distanceM >= 18000);
  if (!wanted || phase === "specific" || races.length || steady) return 0;
  return Math.min(isHalf ? 24 : 18, Math.round(targetKm * 0.22));
}

/** An open day and how much running it can take. */
interface OpenDay {
  localDate: string;
  // Higher when the days around it are easier. 0 has to stay short.
  fresh: number;
  hardBefore: boolean;
  raceNext: boolean;
  // The most kilometres in one run, and in a whole day.
  single: number;
  most: number;
  km: number;
}
const leastKm = 6;
const usualKm = 8;
const longestDouble = 18;
/** Strides or hill sprints take about 2 km of an easy run, so the run itself gets no longer. */
export const easyText = (km: number, extra = "") =>
  extra ? `${km - 2}km easy, ${extra}` : `${km}km easy`;
/** Kilometres of an easy run in the evening after threshold. */
const evening = { least: 5, most: 8 };

/**
 * Turns the open days of a week into easy days that add up to its kilometres. The day after hard
 * work stays short. The freshest days take the rest, as two runs when one would be too long.
 */
export function easyDays(week: PlanWeek, set: StoredDay[], context: PlanContext): StoredDay[] {
  const { decide, paces } = context;
  const { crossTraining } = context.settings;
  const { phase, targetKm } = week;
  const dates = datesOf(week, context);
  const on = (date: string) => set.filter(({ localDate }) => localDate === date);
  const done = dates.flatMap(on);
  const free = dates.filter((date) => !on(date).length);
  const doneKm = done.reduce((sum, day) => sum + runningM(day, paces), 0) / 1000;
  let left = Math.max(0, Math.round((targetKm * dates.length) / 7 - doneKm));

  // From 0 for an easy day to 3 for a race or a special block.
  const loads = new Map<string, number>();
  for (const { localDate, kind, distanceM } of set) {
    const isBig = distanceM >= targetKm * 200;
    const race = kind === "race" && week.races.find((item) => item.localDate === localDate);
    const load =
      race && isShortRace(race, context)
        ? 2
        : kind === "race" || kind === "block"
          ? 3
          : kind === "workout"
            ? 2
            : kind === "threshold" || kind === "steady"
              ? 1 + Number(isBig)
              : Number(kind === "tuneUp");
    loads.set(localDate, Math.max(load, loads.get(localDate) ?? 0));
  }
  const load = (date: string, days: number) => loads.get(offset(date, days)) ?? 0;

  // A long easy run goes before another easy day, so no workout starts with tired legs.
  const [longDate] = [...free]
    .reverse()
    .sort((a, b) => load(a, 1) - load(b, 1) || load(a, -1) - load(b, -1));
  // Every other easy day still needs a sensible run.
  const room = left - (free.length - 1) * leastKm;
  const wantedKm = Math.min(longRunKm(week, done, context), room);
  const longKm = longDate && wantedKm >= 14 ? wantedKm : 0;
  if (longDate && longKm) loads.set(longDate, 2);
  left -= longKm;

  const limit = decide.easyRun(phase);
  const longest = longestEasyKm(limit.value, paces);
  const nextIs = (date: string, kind: DayKind) =>
    on(offset(date, 1)).some((day) => day.kind === kind);
  const open = free
    .filter((date) => !longKm || date !== longDate)
    .map((localDate): OpenDay => {
      const [yesterday, before] = [load(localDate, -1), load(localDate, -2)];
      const raceNext = nextIs(localDate, "race");
      const hardBefore = yesterday >= 2;
      // The day before a hard workout can be fresh, but its kilometres are better a day earlier.
      const saved = nextIs(localDate, "workout") ? 1.5 : 0;
      const rested = yesterday || before >= 3 ? 1 : (before ? 2 : 3) - saved;
      const fresh = raceNext || hardBefore || nextIs(localDate, "block") ? 0 : rested;
      const single = Math.min(longest, raceNext ? 8 : fresh ? longest : 10);
      const most = fresh ? Math.max(single, Math.min(longestDouble, 2 * longest)) : single;
      return { localDate, fresh, hardBefore, raceNext, single, most, km: 0 };
    })
    .sort(
      (a, b) =>
        Number(b.raceNext) - Number(a.raceNext) ||
        b.fresh - a.fresh ||
        a.localDate.localeCompare(b.localDate),
    );

  // With few kilometres left, the days after the hardest work become rest days. The day before a
  // race keeps a short run.
  const running = open.slice(0, Math.floor(left / leastKm));
  const add = (day: OpenDay, upTo: number) => {
    const km = Math.max(0, Math.min(left, upTo - day.km));
    day.km += km;
    left -= km;
  };
  const start = Math.min(usualKm, Math.floor(left / Math.max(1, running.length)));
  for (const day of running) add(day, Math.min(start, day.single));
  // The freshest day comes first. It gets a second run before the other days get longer.
  for (const day of running)
    if (day.fresh) add(day, day.km + left > day.single ? day.most : day.single);
  for (const day of running) if (day.km < day.single) add(day, day.single);

  // Cross-training replaces the easy runs on the most tired legs. Their kilometres don't move to
  // other days. The last week and the day before a race stay as they are.
  const crossDays =
    week.toRace <= 0
      ? 0
      : Math.round((crossTraining.daysPerWeek * dates.length) / 7) -
        done.filter(({ kind }) => kind === "cross").length;
  const crossed = new Set(
    open
      .filter(({ km, raceNext }) => km && !raceNext)
      .sort((a, b) => a.fresh - b.fresh || a.km - b.km)
      .slice(0, Math.max(0, crossDays)),
  );

  const strides = decide.training("strides", phase)?.value ?? 0;
  let strideDays = strides === "include" ? 1 : strides;
  const limitKeys = limit.key ? [limit.key] : [];
  const run = (
    localDate: string,
    km: number,
    { extra, ...day }: Partial<StoredDay> & { why: string; extra?: string },
  ): StoredDay => {
    const text = easyText(km, extra);
    const steps = readWorkout(text, paces)?.definition.steps ?? [];
    return {
      ...baseOf(week),
      localDate,
      part: 1,
      kind: "easy",
      title: nameWorkout(text, steps),
      text,
      distanceM: distanceOf(steps, paces),
      principleKeys: [],
      ...day,
    };
  };
  const result = open.flatMap((day): StoredDay[] => {
    const { localDate, km, single, raceNext, hardBefore, fresh } = day;
    if (!km)
      return [
        {
          ...baseOf(week),
          localDate,
          part: 1,
          kind: "rest",
          title: "Rest",
          text: "",
          distanceM: 0,
          why: "A day off keeps this week within its kilometres.",
          principleKeys: [],
        },
      ];
    if (crossed.has(day)) {
      const minutes = Math.max(30, 5 * Math.round((km * easyPace(paces)) / 300));
      return [
        {
          ...baseOf(week),
          localDate,
          part: 1,
          kind: "cross",
          title: crossTitle(crossTraining.sport, minutes * 60),
          text: `${minutes}min easy`,
          distanceM: 0,
          why: `${hardBefore ? "Yesterday was hard, so this replaces" : "This replaces"} an easy run of ${km} km with the same time and less impact.`,
          principleKeys: [],
        },
      ];
    }
    if (km > single) {
      const why = "One of your freshest easy days. Two runs keep both of them short.";
      // The evening run is a little longer, but never too long.
      const morning = Math.max(km - longest, Math.floor((km - 1) / 2));
      return [
        run(localDate, morning, { why, principleKeys: limitKeys }),
        run(localDate, km - morning, { why, principleKeys: limitKeys, part: 2 }),
      ];
    }
    const withStrides = fresh > 0 && strideDays-- > 0;
    return [
      run(localDate, km, {
        extra: withStrides ? "6x100m 1min recovery" : undefined,
        principleKeys: withStrides ? decide.reasons("strides", phase) : [],
        why: raceNext
          ? "Short and easy to be fresh for the race."
          : hardBefore
            ? "Short, because yesterday was hard."
            : week.toRace <= 0
              ? "Easy running to be fresh for the race."
              : "Easy running between workouts.",
      }),
    ];
  });
  if (longDate && longKm)
    result.push(
      run(longDate, longKm, {
        title: `Long easy ${longKm} km`,
        why: "Easy endurance. Stay relaxed for the whole run.",
        principleKeys: decide.reasons("longRun", phase),
      }),
    );

  // Kilometres that don't fit on the easy days become an evening run after threshold.
  for (const { localDate, kind, edited } of done) {
    if (left < evening.least) break;
    if (kind !== "threshold" || edited || on(localDate).length > 1) continue;
    if (nextIs(localDate, "race") || nextIs(localDate, "block")) continue;
    const km = Math.min(left, evening.most);
    left -= km;
    const why = "An easy evening run, so your easy days can stay short.";
    result.push(run(localDate, km, { why, principleKeys: limitKeys, part: 2 }));
  }
  return result;
}
