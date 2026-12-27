import {
  type ActivitySummary,
  type EditDay,
  type Gap,
  type GapAnswers,
  type Phase,
  type PlanSettings,
  type Principle,
  raceDistanceM,
  type Stimulus,
} from "@forma/contracts";
import { daysBetween, offset } from "../../../common/dates";
import { raceAt } from "../../activities/races/races";
import { metresOf, type PlanContext, planContext, type StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
import { checkPlan } from "../checks/check-plan";
import { trainingOf } from "../checks/read-training";
import { editDay } from "../edits/edit-day";
import { distanceOf } from "../paces/paces";
import { namedWorkouts } from "../workouts/options";

/** The athlete's own limits. No study gives exact ones. The first gap in this order is shown. */
const limits: { stimulus: Stimulus; days: number; phases: Phase[] }[] = [
  { stimulus: "racePace", days: 21, phases: ["specific"] },
  { stimulus: "threshold", days: 21, phases: ["general", "supportive", "specific"] },
  { stimulus: "speed", days: 42, phases: ["general", "supportive"] },
];
/** “Not now” holds for two weeks. */
const askEveryDays = 14;
/** Work planned this soon closes the gap by itself. Otherwise one of these days gets a suggestion. */
const soonDays = 10;
/** The last days before the race are for recovery. */
const taperDays = 10;
/** How far a pace can be from race pace. */
const closeToPace = 0.03;

/** What a finished run trained. */
function stimuliOfRun(activity: ActivitySummary, { goal, paces }: PlanContext): Stimulus[] {
  const { intent, leftOut, distanceM, sets } = activity;
  if (leftOut || !intent) return [];
  const goalM = raceDistanceM[goal.race];
  if (intent === "race") {
    const race = raceAt(distanceM);
    if (race === goal.race) return ["racePace"];
    return distanceM && distanceM < goalM ? ["speed"] : [];
  }
  if (intent === "threshold") return ["threshold"];
  if (intent === "hills" || intent === "fartlek") return ["speed"];
  const pace = sets.find(({ main }) => main)?.work.paceSPerKm;
  if (intent === goal.race || (pace && Math.abs(pace / paces.goal - 1) <= closeToPace))
    return ["racePace"];
  const isFaster =
    intent === "speed" || (intent === "5k" && goalM > 5000) || (intent === "10k" && goalM > 10000);
  return isFaster ? ["speed"] : [];
}

/** What a planned day trains. */
function stimuliOfDay(
  day: Pick<StoredDay, "localDate" | "kind" | "title" | "text" | "distanceM">,
  context: PlanContext,
): Stimulus[] {
  const { goal, settings } = context;
  if (day.kind === "race") {
    const race = settings.races.find(({ localDate }) => localDate === day.localDate);
    return race && metresOf(race, context) < metresOf(goal, context) ? ["speed"] : ["racePace"];
  }
  if (isEasyDay(day.kind)) return [];
  const training = trainingOf(day, goal.race);
  return [
    ...(training.includes("threshold") ? (["threshold"] as const) : []),
    ...(training.includes("racePace") ? (["racePace"] as const) : []),
    ...(training.includes("speed") || training.includes("hills") || /fartlek/i.test(day.title)
      ? (["speed"] as const)
      : []),
  ];
}

/** A gap with the day that would close it. */
export interface OpenGap extends Omit<Gap, "suggestion"> {
  change: { edit: Omit<EditDay, "revision">; title: string; replaces: string } | null;
}

interface Input {
  // The approved plan.
  days: StoredDay[];
  settings: PlanSettings;
  principles: Principle[];
  activities: ActivitySummary[];
  today: string;
  // The last day an import covers. Later runs can still be missing in Forma.
  until: string;
  answers: GapAnswers;
}

const metres = (days: { distanceM: number }[]) =>
  days.reduce((sum, { distanceM }) => sum + distanceM, 0);

/** The shortest workout that closes the gap, on the first day that can take it without a new warning. */
function changeFor(stimulus: Stimulus, phase: Phase, context: PlanContext, input: Input) {
  const { days, settings, principles, today } = input;
  const texts = new Set(days.map(({ text }) => text));
  const [option] = namedWorkouts(context)
    .flatMap(({ phases, workout, title, steps, isExtra }) => {
      const { kind, text } = workout;
      // The athlete picks a workout from the library, never Forma.
      if (isExtra || kind === "race" || !phases.includes(phase) || texts.has(text)) return [];
      // A steady run counts as threshold, but reps say more after a break.
      if (stimulus === "threshold" && !text.includes("@threshold")) return [];
      const found = stimuliOfDay({ localDate: "", kind, title, text, distanceM: 0 }, context);
      return found.length === 1 && found[0] === stimulus
        ? [{ kind, text, title, distanceM: distanceOf(steps, context.paces) }]
        : [];
    })
    .sort((a, b) => a.distanceM - b.distanceM);
  if (!option) return null;
  const { kind, text, title } = option;
  const warnings = (list: StoredDay[]) =>
    checkPlan(list, settings, principles).flatMap(({ localDate, message }) =>
      localDate ? [`${localDate} ${message}`] : [],
    );
  const before = new Set(warnings(days));
  const soon = days.filter(
    ({ localDate }) => localDate > today && localDate <= offset(today, soonDays),
  );
  // The only day with other work would leave a new gap.
  const isOnly = (day: StoredDay) =>
    stimuliOfDay(day, context).some(
      (other) => !soon.some((next) => next !== day && stimuliOfDay(next, context).includes(other)),
    );
  const open = soon.filter(
    (day) =>
      day.part === 1 &&
      day.phase === phase &&
      !["race", "block", "tuneUp", "rest", "cross"].includes(day.kind) &&
      !isOnly(day),
  );
  // Another workout keeps the number of hard days. An easy day is the second choice.
  const candidates = [
    ...open.filter(
      (day) => !isEasyDay(day.kind) && !stimuliOfDay(day, context).includes("racePace"),
    ),
    ...open.filter(({ kind }) => kind === "easy"),
  ];
  for (const { localDate, title: replaces } of candidates) {
    const edit = { localDate, part: 1 as const, kind, text };
    const changed = editDay({ settings, days }, edit, principles);
    const old = days.filter((day) => day.localDate === localDate);
    // A suggestion never adds kilometres to the plan.
    if (metres(changed.days) > metres(old)) continue;
    const next = [...days.filter((day) => !old.includes(day)), ...changed.days].sort(
      (a, b) => a.localDate.localeCompare(b.localDate) || a.part - b.part,
    );
    if (warnings(next).every((message) => before.has(message))) return { edit, title, replaces };
  }
  return null;
}

/**
 * The most important work that was missing for too long. It only warns while a plan is running.
 * Work that the plan doesn't have soon comes first.
 */
export function findGap(input: Input): OpenGap | null {
  const { days, settings, principles, activities, today, until, answers } = input;
  const context = planContext(settings, principles);
  const phase = days.find(({ localDate }) => localDate === today)?.phase;
  if (!phase || daysBetween(today, context.goal.localDate) < taperDays) return null;
  const soon = days.filter(
    ({ localDate }) => localDate >= today && localDate <= offset(today, soonDays),
  );
  const gaps: OpenGap[] = [];
  const oldest = activities.map(({ localDate }) => localDate).sort()[0];
  for (const { stimulus, days: limit, phases } of limits) {
    if (!phases.includes(phase)) continue;
    // A principle can leave it out of this phase.
    if (stimulus !== "speed" && context.decide.training(stimulus, phase)?.value === 0) continue;
    const answered = answers[stimulus];
    if (answered && daysBetween(answered, today) < askEveryDays) continue;
    const last = activities
      .filter((activity) => stimuliOfRun(activity, context).includes(stimulus))
      .map(({ localDate }) => localDate)
      .sort()
      .at(-1);
    // Without older runs nobody knows how long it was.
    const from = last ?? oldest;
    if (!from) continue;
    // Race pace belongs to the specific phase, so the weeks before it don't count.
    const start = days.find((day) => stimulus === "racePace" && phases.includes(day.phase));
    const since = start && start.localDate > from ? start.localDate : from;
    if (daysBetween(since, until) < limit) continue;
    const planned = soon.find((day) => stimuliOfDay(day, context).includes(stimulus));
    gaps.push({
      stimulus,
      weeks: Math.floor(daysBetween(from, until) / 7),
      isAtLeast: !last,
      planned: planned ? { localDate: planned.localDate, title: planned.title } : null,
      change: planned ? null : changeFor(stimulus, phase, context, input),
    });
  }
  return gaps.find(({ planned }) => !planned) ?? gaps[0] ?? null;
}
