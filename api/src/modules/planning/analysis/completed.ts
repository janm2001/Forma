import type {
  ActivitySummary,
  DayResult,
  EasierWeek,
  Length,
  PlanSettings,
  WorkoutStep,
} from "@forma/contracts";
import { daysBetween, monday, offset } from "../../../common/dates";
import { metresOf, type StoredDay } from "../builder/plan-context";
import { counts } from "../builder/schedule";
import { easierNote, isEased } from "../edits/notes";
import { goalRace, pacesOf, readWorkout } from "../paces/paces";
import { isSickOn } from "./sickness";

type Repeat = Extract<WorkoutStep, { role: "repeat" }>;
interface MainWork {
  count: number;
  length: Length;
  paceSPerKm: number | null;
}
const sizeOf = (length: Length) =>
  "distanceM" in length ? length.distanceM : length.durationS * 5;
const isSame = (a: Length, b: Length) => JSON.stringify(a) === JSON.stringify(b);

/** The reps that make up most of a workout. 2×(6×500 m) is twelve times 500 m. */
export function mainWork(steps: WorkoutStep[]): MainWork | null {
  const groups: MainWork[] = [];
  for (const { count, work } of steps.filter((step): step is Repeat => step.role === "repeat")) {
    const paceSPerKm = work.target?.paceSPerKm ?? null;
    const known = groups.find(
      (group) => isSame(group.length, work.duration) && group.paceSPerKm === paceSPerKm,
    );
    if (known) known.count += count;
    else groups.push({ count, length: work.duration, paceSPerKm });
  }
  const size = ({ count, length }: MainWork) => count * sizeOf(length);
  return groups.reduce<MainWork | null>(
    (best, group) => (best && size(best) >= size(group) ? best : group),
    null,
  );
}

/** The planned reps in a finished run. */
function repsIn({ sets, leftOut }: ActivitySummary, { length }: MainWork) {
  if (leftOut) return null;
  const matching = sets.filter(({ repLengths }) => repLengths.every((rep) => isSame(rep, length)));
  if (!matching.length) return null;
  const timed = matching.filter(({ work }) => work.timerS && work.distanceM);
  const sum = (key: "timerS" | "distanceM") =>
    timed.reduce((total, { work }) => total + (work[key] ?? 0), 0);
  return {
    completed: matching.reduce((total, { completedReps }) => total + completedReps, 0),
    paceSPerKm: timed.length ? (sum("timerS") * 1000) / sum("distanceM") : null,
  };
}

/** Workouts whose reps can be compared. */
const isWorkout = ({ kind }: StoredDay) => counts(kind) && kind !== "race";

/**
 * Compares the days up to a date with the runs of the same days. A workout can also be done on
 * another day of its week. Nothing here changes the plan.
 */
export function dayResults(
  days: StoredDay[],
  settings: PlanSettings,
  activities: ActivitySummary[],
  // The last import. Later days without a run may still be missing in Forma.
  until: string,
): DayResult[] {
  const paces = pacesOf(settings);
  const context = { paces };
  const runsOn = (date: string) => activities.filter(({ localDate }) => localDate === date);
  const metres = (list: { distanceM: number | null }[]) =>
    Math.round(list.reduce((sum, { distanceM }) => sum + (distanceM ?? 0), 0));
  const dates = [...new Set(days.map(({ localDate }) => localDate))].filter(
    (date) => date < until || runsOn(date).length,
  );
  const results = new Map<string, DayResult>();
  const used = new Set<string>();
  const put = (localDate: string, result: Partial<DayResult> & Pick<DayResult, "status">) =>
    results.set(localDate, {
      localDate,
      activityId: null,
      doneOn: null,
      distanceM: metres(runsOn(result.doneOn ?? localDate)),
      label: null,
      reps: null,
      paceSPerKm: null,
      plannedPaceSPerKm: null,
      timerS: null,
      ...result,
    });

  const open: { day: StoredDay; main: MainWork; plannedM: number }[] = [];
  for (const date of dates) {
    const parts = days.filter(({ localDate }) => localDate === date);
    const [day] = parts;
    const runs = runsOn(date);
    const plannedM = metres(parts);
    if (day && !runs.length && isSickOn(settings, date)) {
      put(date, { status: "sick" });
      continue;
    }
    if (!day || day.kind === "rest" || day.kind === "cross") continue;
    if (day.kind === "race") {
      const race = settings.races.find(({ localDate }) => localDate === date);
      const raceM = race ? metresOf(race, context) : plannedM;
      const [closest] = runs
        .map((run) => ({ run, apart: Math.abs((run.distanceM ?? 0) / raceM - 1) }))
        .sort((a, b) => a.apart - b.apart);
      // The warm-up and cool-down are often runs of their own.
      const run = closest && closest.apart <= 0.1 ? closest.run : undefined;
      put(
        date,
        run
          ? {
              status: "done",
              activityId: run.id,
              timerS: run.timerS,
              paceSPerKm: run.timerS && (run.timerS * 1000) / raceM,
            }
          : { status: runs.length ? "changed" : "missed" },
      );
      continue;
    }
    const main = isWorkout(day)
      ? mainWork(readWorkout(day.text, paces)?.definition.steps ?? [])
      : null;
    if (main && day.kind !== "block") {
      open.push({ day, main, plannedM });
      continue;
    }
    // Easy days and both parts of a special block count by their kilometres.
    const share = plannedM ? metres(runs) / plannedM : 1;
    put(date, {
      status: share >= (main ? 0.85 : 0.7) ? "done" : share > 0 ? "short" : "missed",
      activityId: runs[0]?.id ?? null,
    });
  }

  /** Finds the planned reps on one of the given dates. */
  function match({ day, main }: (typeof open)[number], on: string[]) {
    for (const run of on.flatMap(runsOn)) {
      const reps = used.has(run.id) ? null : repsIn(run, main);
      if (!reps?.completed) continue;
      used.add(run.id);
      put(day.localDate, {
        status: reps.completed >= main.count ? "done" : "short",
        activityId: run.id,
        doneOn: run.localDate === day.localDate ? null : run.localDate,
        reps: { planned: main.count, completed: reps.completed },
        paceSPerKm: reps.paceSPerKm,
        plannedPaceSPerKm: main.paceSPerKm,
      });
      return true;
    }
    return false;
  }
  const onItsDay = open.filter((item) => !match(item, [item.day.localDate]));
  const elsewhere = onItsDay.filter((item) => {
    const start = monday(item.day.localDate);
    return !match(
      item,
      [0, 1, 2, 3, 4, 5, 6].map((day) => offset(start, day)),
    );
  });
  for (const { day, main, plannedM } of elsewhere) {
    const runs = runsOn(day.localDate).filter(({ id }) => !used.has(id));
    const [run] = [...runs].sort((a, b) => (b.distanceM ?? 0) - (a.distanceM ?? 0));
    const withReps = runs.find(({ sets, leftOut }) => sets.length && !leftOut);
    const share = metres(runs) / plannedM;
    if (main.count === 1 && run && !run.leftOut && !withReps)
      // A steady run is often recorded without steps, so its kilometres decide.
      put(day.localDate, { status: share >= 0.85 ? "done" : "short", activityId: run.id });
    else if (withReps)
      put(day.localDate, {
        status: "changed",
        activityId: withReps.id,
        label: withReps.sets.find((set) => set.main)?.label ?? null,
      });
    else if (run && share >= 0.6)
      put(day.localDate, {
        status: "changed",
        activityId: run.id,
        label: run.leftOut ? "reps with a slower group" : "a run without reps",
      });
    else put(day.localDate, { status: "missed", activityId: run?.id ?? null });
  }
  return dates.flatMap((date) => {
    const result = results.get(date);
    if (!result) return [];
    const isSick = result.status === "missed" && isSickOn(settings, date);
    return [isSick ? { ...result, status: "sick" as const } : result];
  });
}

/** More than half of the reps counts as done, so the progression goes on. */
export const isLost = ({ status, reps }: DayResult) =>
  status === "missed" ||
  status === "sick" ||
  (status === "short" && !!reps && reps.completed * 2 <= reps.planned);

/** Suggests an easier coming week after a hard or broken one. It never suggests more. */
export function easierWeek(
  days: StoredDay[],
  settings: PlanSettings,
  results: DayResult[],
  activities: ActivitySummary[],
  today: string,
  until: string,
): EasierWeek | null {
  const startsOn = offset(monday(today), 7);
  const end = until < today ? until : today;
  // Old imports say nothing about last week, and the last two weeks are easier already.
  if (daysBetween(end, today) > 2) return null;
  if (daysBetween(startsOn, goalRace(settings).localDate) < 14) return null;
  const coming = days.filter(
    ({ localDate }) => localDate >= startsOn && localDate < offset(startsOn, 7),
  );
  if (!coming.length || coming.some(isEased)) return null;

  const from = offset(end, -7);
  const inWindow = ({ localDate }: { localDate: string }) => localDate >= from && localDate < end;
  // Days off with an illness say nothing about the training.
  const planned = days.filter((day) => inWindow(day) && !isSickOn(settings, day.localDate));
  if (new Set(planned.map(({ localDate }) => localDate)).size < 5) return null;
  const workoutDates = new Set(planned.filter(isWorkout).map(({ localDate }) => localDate));
  const workouts = results.filter(
    ({ localDate }) => inWindow({ localDate }) && workoutDates.has(localDate),
  );
  const broken = workouts.filter(isLost);
  const slow = workouts.filter(
    ({ paceSPerKm, plannedPaceSPerKm }) =>
      paceSPerKm && plannedPaceSPerKm && paceSPerKm > plannedPaceSPerKm * 1.03,
  );
  const km = (list: { distanceM: number | null }[]) =>
    list.reduce((sum, { distanceM }) => sum + (distanceM ?? 0), 0) / 1000;
  const [doneKm, plannedKm] = [km(activities.filter(inWindow)), km(planned)];
  const reasons = [
    broken.length >= 2 && `${broken.length} workouts were missed or cut short`,
    doneKm < plannedKm * 0.7 &&
      `you ran ${Math.round(doneKm)} of the ${Math.round(plannedKm)} planned km`,
    slow.length >= 2 && `${slow.length} workouts were more than 3% slower than planned`,
  ].filter((reason) => reason !== false);
  return reasons.length ? { startsOn, reasons } : null;
}
export const easierWhy = (reasons: string[]) =>
  `${easierNote} In the last 7 days ${reasons.join(", and ")}.`;
