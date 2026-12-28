import {
  type DayResult,
  type MarkSick,
  type PlanSettings,
  type Principle,
  raceDistanceM,
  type SickPeriod,
} from "@forma/contracts";
import { daysBetween, offset, todayInZagreb } from "../../../common/dates";
import { isLost } from "../analysis/completed";
import { isLongBreak, sickDays, weekBackDays } from "../analysis/sickness";
import { buildPlan } from "../builder/build-plan";
import { planContext, type StoredDay } from "../builder/plan-context";
import { currentPaces, goalRace, type Paces } from "../paces/paces";
import { easeDay } from "./ease-week";
import { editTimes } from "./edit-times";
import { kmOf, limitWeeks, shortenEasy, type Window } from "./limit-weeks";
import { hasRepeat, returnNote, weekBackNote } from "./notes";
import { type EditablePlan, easyDay, fixedDay, freeDay, type PlanEdit } from "./plan-edit";
import { isStep, repeatStep } from "./repeat-step";

/** The first week back has this share of its kilometres. */
const weekBackShare = 0.7;
/** The first days back have no workout. */
const daysWithoutWorkout = 2;
const sickTitle = "Sick";

/** An older period that touches the new one is part of it. */
function mergePeriods(sick: SickPeriod[], { from, to }: Pick<SickPeriod, "from" | "to">) {
  const touches = (item: SickPeriod) => item.from <= offset(to, 1) && item.to >= offset(from, -1);
  const old = sick.filter(touches);
  return {
    others: sick.filter((item) => !touches(item)),
    period: {
      from: [from, ...old.map((item) => item.from)].sort()[0] ?? from,
      // A shorter answer for the same days corrects the first one.
      to,
    },
    goalBeforeS: old.find((item) => item.goalBeforeS)?.goalBeforeS,
  };
}

/** The gain the goal asks for gets smaller by the share of the plan that is lost. */
function goalAfter(settings: PlanSettings, goalTimeS: number, period: SickPeriod) {
  const goal = goalRace(settings);
  const nowS = (currentPaces(settings.timesS)[goal.race] * raceDistanceM[goal.race]) / 1000;
  const from = [period.from, settings.startsOn].sort()[1] ?? period.from;
  const lost = sickDays({ ...period, from }) / (daysBetween(settings.startsOn, goal.localDate) + 1);
  return Math.round(goalTimeS + Math.max(0, nowS - goalTimeS) * Math.min(1, lost));
}

/** Shortens the workouts too. */
function shrinkTo(days: StoredDay[], inWindow: Window, km: number, note: string, paces: Paces) {
  const share = km / Math.max(1, kmOf(days.filter(inWindow)));
  if (share >= 1) return days;
  const eased = days.map((day) =>
    inWindow(day) ? easeDay(day, { easy: share, work: share }, note, paces) : day,
  );
  // Whole reps and kilometres can leave a little too much.
  return shortenEasy(eased, inWindow, km, note, paces);
}

/**
 * Frees the sick days and makes the way back easier. Workouts that were lost repeat their step.
 * After more than two weeks the kilometres and the goal time change too.
 */
export function markSick(
  { settings, days }: EditablePlan,
  answer: Pick<MarkSick, "from" | "to">,
  results: DayResult[],
  principles: Principle[],
): PlanEdit {
  const today = todayInZagreb();
  const { localDate: raceOn } = goalRace(settings);
  if (answer.to >= raceOn) throw fixedDay("These days reach your A race. Change the race first.");
  if (answer.to < settings.startsOn) throw fixedDay("These days are before your plan starts.");
  if (answer.to < offset(today, -weekBackDays)) throw fixedDay("These days are too long ago.");
  const { others, period, goalBeforeS = settings.goalTimeS } = mergePeriods(settings.sick, answer);
  const goalTimeS = isLongBreak(period) ? goalAfter(settings, goalBeforeS, period) : goalBeforeS;
  const sick = [...others, { ...period, ...(goalTimeS !== goalBeforeS && { goalBeforeS }) }].sort(
    (a, b) => a.from.localeCompare(b.from),
  );
  const next: PlanSettings = { ...settings, sick };
  const context = planContext(next, principles);
  const { paces } = context;

  const { to } = period;
  const backOn = offset(to, 1);
  const workoutsFrom = offset(backOn, daysWithoutWorkout);
  const lostOn = new Set(results.filter(isLost).map(({ localDate }) => localDate));
  const lost = days.filter(
    (day) =>
      isStep(day) &&
      day.localDate >= period.from &&
      day.localDate < workoutsFrom &&
      (day.localDate >= today || lostOn.has(day.localDate)) &&
      !hasRepeat(days, day),
  );
  const easyRuns = days.filter(({ kind, part }) => kind === "easy" && part === 1);
  const usualEasyKm = Math.round(kmOf(easyRuns) / Math.max(1, easyRuns.length));

  let changed = days.flatMap((day) => {
    const { localDate, kind, part, title } = day;
    if (localDate < today || localDate < period.from || kind === "race") return [day];
    if (localDate <= to) return part === 1 ? [freeDay(day, "Sick.", sickTitle)] : [];
    // The athlete is back sooner than expected.
    if (
      title === sickTitle &&
      !others.some((item) => localDate >= item.from && localDate <= item.to)
    )
      return [easyDay(day, usualEasyKm, weekBackNote, paces)];
    if (localDate < workoutsFrom && !["easy", "rest", "cross"].includes(kind))
      return part === 1 ? [easyDay(day, usualEasyKm, weekBackNote, paces)] : [];
    return [day];
  });
  for (const day of lost)
    changed = repeatStep(changed, day, context, [workoutsFrom, today].sort()[1] ?? workoutsFrom);

  const inWeekBack: Window = ({ localDate }) =>
    localDate >= backOn && localDate >= today && localDate < offset(backOn, weekBackDays);
  // A second answer must not measure a week that is easier already.
  const usualKm = kmOf(buildPlan(settings, principles).filter(inWeekBack));
  changed = shrinkTo(changed, inWeekBack, usualKm * weekBackShare, weekBackNote, paces);
  // A long break starts the kilometres again from the first week back.
  const limit = isLongBreak(period)
    ? { shrink: shrinkTo, note: returnNote, fromKm: usualKm * weekBackShare }
    : {};
  changed = limitWeeks(changed, backOn, next, paces, limit);

  const dates = [...new Set(days.map(({ localDate }) => localDate))];
  if (goalTimeS === settings.goalTimeS) return { settings: next, days: changed, dates };
  const { timesS } = settings;
  return {
    ...editTimes({ settings: next, days: changed }, { timesS, goalTimeS }),
    settings: { ...next, goalTimeS },
  };
}
