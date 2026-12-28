import type { PlanCheck } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { counts } from "../builder/schedule";
import { layWeeks, mostAfter } from "../builder/weeks";
import { durationOf, readWorkout, runningM } from "../paces/paces";
import { isOnSide } from "./read-training";
import { hasDaysOff, isFull, type ReviewedPlan } from "./reviewed-plan";
import { plural } from "./wording";

type Context = ReviewedPlan["context"];

function crossMinutes(week: StoredDay[], { paces }: Context) {
  const seconds = week
    .filter(({ kind }) => kind === "cross")
    .reduce(
      (sum, { text }) => sum + durationOf(readWorkout(text, paces)?.definition.steps ?? [], paces),
      0,
    );
  return Math.round(seconds / 60);
}

const kmOf = (week: StoredDay[]) => week.reduce((sum, { distanceM }) => sum + distanceM, 0) / 1000;

function checkTarget(week: StoredDay[], wantedKm: number, context: Context): string[] {
  const coveredKm = week.reduce((sum, day) => sum + runningM(day, context.paces), 0) / 1000;
  // A few kilometres are too short for a run of their own.
  if (wantedKm - coveredKm < 6 || coveredKm >= wantedKm * 0.92) return [];
  const [km, wanted] = [Math.round(kmOf(week)), Math.round(wantedKm)];
  const cross = crossMinutes(week, context);
  const has = cross
    ? `${km} km of running and ${cross} minutes of cross-training. Its target is ${wanted} km`
    : `${km} of its ${wanted} km`;
  const why = week.some(({ edited }) => edited)
    ? ""
    : " The rest doesn’t fit without longer easy runs.";
  return [`This week has ${has}.${why}`];
}

function checkHardDays(week: StoredDay[], { decide }: Context): string[] {
  const { least, most } = decide.perWeek(week[0]?.phase ?? "general");
  const hard = week.filter(({ part, kind }) => part === 1 && counts(kind));
  const races = hard.filter(({ kind }) => kind === "race").length;
  const workouts = hard.length - races;
  const messages: string[] = [];
  if (hard.length < least || (least > 1 && !workouts))
    messages.push(
      `This week has ${plural(workouts, "workout")}${races ? ` and ${plural(races, "race")}` : ""}. The least is ${plural(least, "workout")}, or one less with a race.`,
    );
  if (hard.length > most)
    messages.push(`This week has ${plural(hard.length, "hard day")}. The most is ${most}.`);
  return messages;
}

/** The race supportive phase of short races trains both sides of race pace every week. */
function checkSides(week: StoredDay[], { program, goal }: Context): string[] {
  const hasSides = program.supportive.flat().some(({ side }) => side);
  // A race or a special block takes the place of one side.
  const isUsual = !week.some(({ kind }) => kind === "race" || kind === "block");
  if (!hasSides || !isUsual || week[0]?.phase !== "supportive") return [];
  return (["slower", "faster"] as const)
    .filter((side) => !week.some((day) => isOnSide(day, side, goal.race)))
    .map((side) => `This week has no workout ${side} than race pace.`);
}

/** Weekly kilometres above the highest week, or more than the planner allows after the weeks before. */
function checkIncrease(week: StoredDay[], highestKm: number, context: Context): string[] {
  const { settings, goal } = context;
  const km = kmOf(week);
  const hasGoalRace = week.some(({ localDate }) => localDate === goal.localDate);
  if (km > settings.highestWeekKm * 1.05 && !hasGoalRace)
    return [
      `This week has ${Math.round(km)} km, above your highest week of ${settings.highestWeekKm} km.`,
    ];
  // Whole workouts can add a few kilometres to the target.
  return km > mostAfter(highestKm) * 1.05
    ? [`Weekly distance goes up from ${Math.round(highestKm)} to ${Math.round(km)} km.`]
    : [];
}

export function checkWeeks({ weeks, context }: ReviewedPlan): PlanCheck[] {
  const { settings } = context;
  const wantedKm = new Map(layWeeks(context).map((week) => [week.startsOn, week.targetKm]));
  let highestKm = settings.currentWeekKm;
  return [...weeks].flatMap(([start, week]) => {
    // The first week can start in the middle.
    const isCut = start < settings.startsOn;
    const localDate = isCut ? settings.startsOn : start;
    const messages = [
      ...(isFull(week) && !hasDaysOff(week, settings)
        ? [
            ...checkTarget(week, wantedKm.get(start) ?? 0, context),
            ...checkHardDays(week, context),
            ...checkSides(week, context),
          ]
        : []),
      ...checkIncrease(week, highestKm, context),
    ];
    highestKm = Math.max(highestKm, kmOf(week));
    return messages.map((message) => ({ localDate, message }));
  });
}
