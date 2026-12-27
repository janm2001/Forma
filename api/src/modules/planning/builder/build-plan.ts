import type { PlanSettings, Principle } from "@forma/contracts";
import { monday, offset } from "../../../common/dates";
import { distanceOf, nameWorkout, readWorkout } from "../paces/paces";
import { varyWorkouts } from "../workouts/vary";
import type { Workout } from "../workouts/workout";
import { easeWithoutBuildUp } from "./build-up";
import { easyDays, easyText, setDays } from "./fill-week";
import { placeWorkouts } from "./place-workouts";
import { planContext, type StoredDay } from "./plan-context";
import { isEasyDay } from "./schedule";
import { layWeeks, mostAfter, type PlanWeek } from "./weeks";

/** Race pace grows toward the race, so the steps are counted back from the last one. */
function racePaceSteps(
  count: number,
  { decide, program, toGoalPace }: ReturnType<typeof planContext>,
) {
  const list = decide.list("racePace", "specific");
  const own = list?.value.map((line) => ({ text: toGoalPace(line), link: undefined })) ?? [];
  // A short list from the journal follows the first built-in steps.
  const all = list
    ? [
        ...program.racePace.slice(0, Math.max(0, count - own.length)),
        ...own.map((step) => ({ ...step, own: true })),
      ]
    : program.racePace;
  return Array.from({ length: count }, (_, i) => all[Math.max(0, all.length - count + i)]);
}

const kmOf = (days: StoredDay[]) => days.reduce((sum, { distanceM }) => sum + distanceM, 0) / 1000;
/**
 * Fills each week with easy running. A week without cross-training, or with big workouts, would run
 * more than its target allows after the weeks before, so the easy runs get shorter.
 */
function fillWeeks(weeks: PlanWeek[], set: StoredDay[], context: ReturnType<typeof planContext>) {
  let highestKm = context.settings.currentWeekKm;
  return weeks.flatMap((week) => {
    const done = set.filter(({ localDate }) => monday(localDate) === week.startsOn);
    let easy = easyDays(week, set, context);
    const overKm = kmOf(done) + kmOf(easy) - mostAfter(highestKm);
    if (overKm > 0 && week.toRace > 0)
      easy = easyDays({ ...week, targetKm: week.targetKm - overKm }, set, context);
    highestKm = Math.max(highestKm, kmOf(done) + kmOf(easy));
    return easy;
  });
}

/** Builds every day from the first day to the A race. Kept days stay as they are. */
export function buildPlan(
  settings: PlanSettings,
  principles: Principle[],
  kept: StoredDay[] = [],
): StoredDay[] {
  const context = planContext(settings, principles, kept);
  const weeks = layWeeks(context);
  const placed = placeWorkouts(weeks, context);
  const isStep = ({ training }: Workout) => training === "racePace";
  const total = placed.flat().filter(({ workout }) => isStep(workout)).length;
  const steps = racePaceSteps(total, context);
  let number = 0;
  const byWeek = weeks.map((week, i) =>
    [...(placed[i] ?? [])]
      .sort((a, b) => (a.day ?? 0) - (b.day ?? 0))
      .map(({ workout, day }) => {
        const localDate = day === undefined ? undefined : offset(week.startsOn, day);
        if (!isStep(workout)) return { workout, day, localDate, phase: week.phase };
        const step = steps[number++];
        return {
          day,
          localDate,
          phase: week.phase,
          workout: { ...workout, ...step },
          step: { number, total },
        };
      }),
  );
  // A race pace step without a day is not in the plan.
  const planned = byWeek
    .flat()
    .flatMap((item) => (item.localDate ? [{ item, ...item, localDate: item.localDate }] : []));
  const keptTexts = kept.filter(({ kind }) => !isEasyDay(kind)).map(({ text }) => text);
  const eased = easeWithoutBuildUp(
    planned,
    kept.map(({ localDate, kind, text }) => ({ localDate, workout: { kind, text } })),
  );
  const varied = varyWorkouts(eased, keptTexts, context.paces);
  const newWorkout = new Map(planned.map(({ item, workout }, i) => [item, varied[i] ?? workout]));
  const set = weeks.flatMap((week, i) =>
    setDays(
      week,
      (byWeek[i] ?? []).map((item) => ({ ...item, workout: newWorkout.get(item) ?? item.workout })),
      context,
    ),
  );
  const days = [...set, ...fillWeeks(weeks, set, context)].sort(
    (a, b) => a.localDate.localeCompare(b.localDate) || a.part - b.part,
  );
  return addShortHills(days, context);
}

/** A phase that lost its hills to a race or a block gets hill sprints on an easy day. */
function addShortHills(days: StoredDay[], { decide, paces }: ReturnType<typeof planContext>) {
  // Best between two easy days, and never the day after hard work when there is another one.
  const quiet = (day?: StoredDay) => (day && isEasyDay(day.kind) ? 1 : 0);
  for (const phase of ["general", "supportive"] as const) {
    const decided = decide.training("hills", phase);
    if (!decided?.value) continue;
    if (days.some((day) => day.phase === phase && /hill/i.test(day.title))) continue;
    const isDouble = ({ localDate }: StoredDay) =>
      days.some((day) => day.part === 2 && day.localDate === localDate);
    const [best] = days
      .flatMap((day, index) =>
        day.phase === phase && /^(Easy|Long easy)/.test(day.title) && !day.edited
          ? [
              {
                day,
                index,
                // Days with one short run come first.
                score:
                  3 * quiet(days[index - 1]) +
                  2 * quiet(days[index + 1]) -
                  (isDouble(day) || /^Long/.test(day.title) ? 10 : 0),
              },
            ]
          : [],
      )
      .sort((a, b) => b.score - a.score);
    if (best) {
      const { day, index } = best;
      const text = easyText(Math.round(day.distanceM / 1000), "8x10s 1min recovery");
      const steps = readWorkout(text, paces)?.definition.steps ?? [];
      days[index] = {
        ...day,
        title: nameWorkout(text, steps),
        text,
        distanceM: distanceOf(steps, paces),
        why: "Short uphill sprints keep hills in this phase without another hard day.",
        principleKeys: decide.reasons("hills", phase),
      };
    }
  }
  return days;
}
