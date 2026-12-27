import type { DayKind, Phase } from "@forma/contracts";
import { daysBetween, offset, weekday } from "../../../common/dates";
import { distanceOf, readWorkout } from "../paces/paces";
import { resize } from "../workouts/resize";
import type { Workout } from "../workouts/workout";
import { threshold } from "../workouts/workout-parts";
import { afterRace, beforeRace, type PlanContext } from "./plan-context";
import { type Choices, choicesFor, type Fixed, schedule, type Week, type Wish } from "./schedule";
import { strandOf } from "./specific-work";
import type { PlanWeek } from "./weeks";

/** The workouts of one week with the day each of them got. */
type PlacedWeek = { workout: Workout; day?: number }[];

/** Leaving a workout out costs more than the same weekdays with one easy day in between. */
const weights: Record<DayKind, number> = {
  block: 200,
  tuneUp: 40,
  steady: 38,
  workout: 34,
  threshold: 30,
  easy: 0,
  rest: 0,
  cross: 0,
  race: 0,
};
const isRacePace = ({ training }: Workout) => training === "racePace";
/** Used when a week would have too few workouts. */
const spareWorkout = ({ phase }: PlanWeek) => threshold(1000, phase === "specific" ? 7 : 8);

function toSchedule(week: PlanWeek, slots: Workout[], context: PlanContext): Week {
  const { settings, goal, decide, keptOn } = context;
  const { startsOn, races, phase, toRace } = week;
  const recovery = decide.recovery(phase);
  const firstDay = Math.max(0, daysBetween(startsOn, settings.startsOn));
  const lastDay = Math.min(6, daysBetween(startsOn, goal.localDate));
  const toGoal = (day: number) => daysBetween(offset(startsOn, day), goal.localDate);
  const fixed: Fixed[] = races.map((race) => ({
    day: weekday(race.localDate),
    kind: "race",
    before: beforeRace[race.priority],
    after: afterRace(race, recovery, context),
  }));
  for (let day = firstDay; day <= lastDay; day++) {
    const [kept] = keptOn(offset(startsOn, day));
    if (kept) {
      const racePace = strandOf(kept, context) === "racePace";
      fixed.push({ day, kind: kept.kind, racePace, before: 0 });
    }
  }

  // Only a special block prefers a weekend, because it takes a morning and an afternoon.
  const away = (kind: DayKind) => {
    if (kind === "block") return (day: number) => Math.max(0, 5 - day) * 6;
    const tuneUpDay = Math.max(0, weekday(goal.localDate) - 5);
    return kind === "tuneUp" ? (day: number) => Math.abs(day - tuneUpDay) * 1.5 : undefined;
  };
  const hasSides = slots.some(({ side }) => side);
  const wishes = slots.map((slot, i): Wish => {
    const { kind } = slot;
    return {
      kind,
      racePace: isRacePace(slot),
      // The first workout of the week matters a little more than another like it.
      weight: isRacePace(slot)
        ? 80
        : weights[kind] + (i ? 0 : 6) + (hasSides ? slots.length - i : 0),
      away: away(kind),
      allowed: (day) => {
        const left = toGoal(day);
        if (left <= 0) return false;
        if (kind === "tuneUp") return left >= 3 && left <= 6;
        // The last big race pace workout is 10 to 14 days before the race.
        if (isRacePace(slot) && toRace === 1) return left >= 10 && left <= 14;
        if (kind !== "block") return true;
        return settings.races.every(({ localDate, priority }) => {
          const away = daysBetween(offset(startsOn, day), localDate);
          return priority === "A" ? away >= 14 : away > 7 || away < -5;
        });
      },
    };
  });
  wishes.push({
    kind: "threshold",
    weight: 0,
    spare: true,
    allowed: (day) => toGoal(day) > 4,
  });
  const { least, most } = decide.perWeek(phase);
  const open = lastDay - firstDay + 1;
  return {
    firstDay,
    fixed,
    wishes,
    recovery,
    // A few days at the start or the end can't hold a full week of training.
    least: open >= 5 ? least : Math.min(open >= 2 ? 1 : 0, least),
    // Close to the goal, a week with a race has one other workout.
    most: phase === "specific" && races.length ? Math.min(most, races.length + 1) : most,
  };
}

/** Keeps the other work that matters most next to a special block. */
function withBlock({ slots, phase, targetKm }: PlanWeek, block: Workout, context: PlanContext) {
  const km = [block.text, block.afternoon ?? ""].reduce((sum, text) => {
    const steps = readWorkout(text, context.paces)?.definition.steps ?? [];
    return sum + distanceOf(steps, context.paces) / 1000;
  }, 0);
  // Both workouts together stay near 30% of the week.
  const fitted = resize(block, Math.min(1, (targetKm * 0.32) / km));
  if (phase === "supportive")
    return [...slots.filter(({ kind }) => kind !== "workout").slice(0, 2), fitted];
  const other =
    slots.find(isRacePace) ??
    slots.find(({ kind }) => kind === "threshold" || kind === "steady") ??
    threshold(1000, 8);
  return [other, fitted];
}

/** Tries each week a special block could be in and keeps the best plan. */
export function placeWorkouts(weeks: PlanWeek[], context: PlanContext): PlacedWeek[] {
  const { decide, program, goal, keptOn } = context;
  const specific = weeks.filter(({ phase, toRace }) => phase === "specific" && toRace > 1);
  const supportive = weeks.filter(({ phase }) => phase === "supportive");
  const wanted = (phase: Phase, usual: boolean) => {
    const decided = decide.training("specialBlock", phase)?.value;
    // The block of the specific phase can also be in the week before it.
    const kept = weeks
      .filter((week) => (week === supportive.at(-1) ? "specific" : week.phase) === phase)
      .some(({ startsOn }) =>
        [0, 1, 2, 3, 4, 5, 6].some((day) => keptOn(offset(startsOn, day))[0]?.kind === "block"),
      );
    return !kept && (decided === undefined ? usual : decided !== 0);
  };
  type Choice = { week?: PlanWeek; cost: number };
  const none: Choice = { cost: 300 };
  // Each step further from the best week makes the choice a little worse.
  const inOrder = (list: PlanWeek[]): Choice[] => list.map((week, i) => ({ week, cost: i * 9 }));
  const inSpecific = wanted("specific", true)
    ? [...inOrder([...specific.slice(0, 3), ...supportive.slice(-1)]), none]
    : [{ cost: 0 }];
  const inSupportive = wanted("supportive", false)
    ? [...inOrder(supportive.slice(0, -1).reverse()), none]
    : [{ cost: 0 }];
  // Longer races need more time between two race pace workouts.
  const racePaceEveryDays = goal.race === "10k" || goal.race === "half" ? 10 : 6;

  // Only the weeks with a special block differ between the plans to compare.
  const usual = weeks.map((week) => choicesFor(toSchedule(week, week.slots, context)));
  const blocks = new Map<string, { slots: Workout[]; choices: Choices }>();
  const blockWeek = (week: PlanWeek, block: Workout) => {
    const known = blocks.get(week.startsOn);
    if (known) return known;
    const slots = withBlock(week, block, context);
    const added = { slots, choices: choicesFor(toSchedule(week, slots, context)) };
    blocks.set(week.startsOn, added);
    return added;
  };

  let best: { cost: number; placed: PlacedWeek[] } | undefined;
  for (const late of inSpecific)
    for (const early of inSupportive) {
      // Two blocks need at least two other weeks between them.
      if (late.week && early.week && early.week.toRace - late.week.toRace < 3) continue;
      const changed = weeks.map((week) => {
        if (week === late.week) return blockWeek(week, program.blocks.specific);
        return week === early.week ? blockWeek(week, program.blocks.supportive) : undefined;
      });
      const result = schedule(
        usual.map((choices, i) => changed[i]?.choices ?? choices),
        racePaceEveryDays,
      );
      const cost = result.cost + late.cost + early.cost;
      if (best && cost >= best.cost) continue;
      const placed = weeks.map((week, i) => {
        const workouts = [...(changed[i]?.slots ?? week.slots), spareWorkout(week)];
        return workouts.flatMap((workout, wish) => {
          const day = result.days[i]?.[wish];
          // A race pace step without a day still counts as a step.
          return day === undefined && !isRacePace(workout) ? [] : [{ workout, day }];
        });
      });
      best = { cost, placed };
    }
  return best?.placed ?? [];
}
