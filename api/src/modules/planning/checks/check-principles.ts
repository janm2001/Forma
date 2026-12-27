import type { Phase, PlanCheck, Training } from "@forma/contracts";
import { monday } from "../../../common/dates";
import type { Ruled } from "../principles/decisions";
import { type Counted, phaseNames, phases, samePresence } from "../principles/rules";
import { trainingOf } from "./read-training";
import { isFull, type ReviewedPlan } from "./reviewed-plan";
import { plural, quoted, trainingNames } from "./wording";

type RuledBy<A extends Ruled["rule"]["affects"]> = Extract<Ruled["rule"], { affects: A }>;

const inPhase = ({ days }: ReviewedPlan, phase: Phase) => days.filter((day) => day.phase === phase);
const plannedPhases = (plan: ReviewedPlan) => phases.filter((phase) => inPhase(plan, phase).length);

/** The first other principle among the ones that decide. */
function winnerOf(plan: ReviewedPlan, own: string, deciding: (string | undefined)[]) {
  const { active } = plan.context.decide;
  return deciding
    .map((key) => active.find((item) => item.key === key && item.key !== own))
    .find(Boolean);
}

/** Whether the plan has a kind of training as often as a principle asks. */
function checkPresence(plan: ReviewedPlan, training: Training, value: Counted, phase: Phase) {
  const { goal } = plan.context;
  const matches = inPhase(plan, phase).filter(
    (day) => day.part === 1 && trainingOf(day, goal.race).includes(training),
  );
  const [where, name] = [phaseNames[phase], trainingNames[training]];
  if (value === 0)
    return matches[0] ? `${where} has ${name}, for example ${matches[0].title}.` : null;
  if (!matches.length) return `${where} has no ${name.replace(/^an? /, "")}.`;
  // A special block happens once, not every week.
  if (value === "include" || training === "specialBlock") return null;
  const normal = [...plan.weeks].filter(
    ([, week]) =>
      week[0]?.phase === phase && isFull(week) && !week.some(({ kind }) => kind === "race"),
  );
  const enough = normal.filter(
    ([start]) => matches.filter(({ localDate }) => monday(localDate) === start).length >= value,
  );
  return enough.length < normal.length
    ? `${where} has ${name} ${value > 1 ? `${value} times a week ` : ""}in ${enough.length} of ${plural(normal.length, "week")} without a race.`
    : null;
}

function missedTraining(plan: ReviewedPlan, key: string, rule: RuledBy<"training">) {
  if (rule.training === "doubleThreshold")
    return phases.some((phase) => rule.phases[phase])
      ? "Forma plans one threshold workout a day for now."
      : null;
  const problems = plannedPhases(plan).flatMap((phase) => {
    const value = rule.phases[phase];
    if (value === null) return [];
    const decided = plan.context.decide.training(rule.training, phase);
    const winner = winnerOf(plan, key, [decided?.key]);
    if (winner && !samePresence(value, decided?.value ?? null))
      return [`${quoted(winner)} decides instead.`];
    // A principle that says the same as a higher one is only checked once.
    if (winner && value === decided?.value) return [];
    return checkPresence(plan, rule.training, value, phase) ?? [];
  });
  return problems.length ? [...new Set(problems)].join(" ") : null;
}

function missedWorkouts(plan: ReviewedPlan, key: string, rule: RuledBy<"workouts">) {
  const listed = phases.filter((phase) => rule.phases[phase].trim());
  const { decide } = plan.context;
  const winner = winnerOf(
    plan,
    key,
    listed.map((phase) => decide.list(rule.training, phase)?.key),
  );
  return winner
    ? `${quoted(winner)} is used instead. You can choose these workouts when you change a day.`
    : null;
}

function missedMileage(plan: ReviewedPlan, key: string, rule: RuledBy<"mileage">) {
  const { decide } = plan.context;
  const changed = plannedPhases(plan).filter((phase) => {
    const { startPercent, endPercent } = rule.phases[phase];
    const decided = decide.mileage(phase)?.value;
    return (
      startPercent !== null &&
      endPercent !== null &&
      (decided?.startPercent !== startPercent || decided.endPercent !== endPercent)
    );
  });
  const raceWeek = decide.raceWeek();
  const winner = winnerOf(plan, key, [
    ...changed.map((phase) => decide.mileage(phase)?.key),
    typeof rule.raceWeekPercent === "number" && rule.raceWeekPercent !== raceWeek.value
      ? raceWeek.key
      : undefined,
  ]);
  return winner ? `${quoted(winner)} decides instead.` : null;
}

function missedEasyDays(plan: ReviewedPlan, rule: RuledBy<"easyDays">) {
  const { decide } = plan.context;
  const winner = decide.active.find((item) => item.rule.affects === "recovery");
  const fewer = plannedPhases(plan).some(
    (phase) => decide.recovery(phase).workout < (rule.phases[phase] ?? 0),
  );
  return winner && fewer ? `${quoted(winner)} decides instead.` : null;
}

function missedEasyRun(plan: ReviewedPlan, key: string, rule: RuledBy<"easyRun">) {
  const { decide } = plan.context;
  const longer = plannedPhases(plan).filter(
    (phase) => (rule.phases[phase] ?? Infinity) < decide.easyRun(phase).value,
  );
  const winner = winnerOf(
    plan,
    key,
    longer.map((phase) => decide.easyRun(phase).key),
  );
  return winner ? `${quoted(winner)} decides instead.` : null;
}

function missedPhaseWeeks(plan: ReviewedPlan, key: string, rule: RuledBy<"phaseWeeks">) {
  const problems = phases.flatMap((phase) => {
    const wanted = plan.context.decide.phaseWeeks(phase)?.key === key ? rule.phases[phase] : null;
    const weeks = new Set(inPhase(plan, phase).map(({ localDate }) => monday(localDate))).size;
    return wanted === null || weeks === wanted
      ? []
      : [`${phaseNames[phase]} has ${plural(weeks, "week")} instead of ${wanted}.`];
  });
  return problems.length ? problems.join(" ") : null;
}

/** Says why a principle that is on is not followed. */
function missed(plan: ReviewedPlan, { rule, key }: Ruled): string | null {
  switch (rule.affects) {
    case "training":
      return missedTraining(plan, key, rule);
    case "workouts":
      return missedWorkouts(plan, key, rule);
    case "mileage":
      return missedMileage(plan, key, rule);
    case "easyDays":
      return missedEasyDays(plan, rule);
    case "easyRun":
      return missedEasyRun(plan, key, rule);
    case "phaseWeeks":
      return missedPhaseWeeks(plan, key, rule);
    default:
      // Recovery and the number of workouts are checked day by day.
      return null;
  }
}

export const checkPrinciples = (plan: ReviewedPlan): PlanCheck[] =>
  plan.context.decide.active.flatMap((principle) => {
    const message = missed(plan, principle);
    const { key, title } = principle;
    return message ? [{ message, principle: { key, title } }] : [];
  });
