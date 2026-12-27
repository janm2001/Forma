import type {
  Phase,
  PlanDay,
  PlannedRaceEntry,
  PlanSettings,
  Principle,
  Priority,
} from "@forma/contracts";
import { offset } from "../intervals/overview";
import { type Decisions, decisions } from "./decisions";
import { goalRace, type Paces, pacesOf } from "./paces";
import {
  fartlek,
  hills,
  listed,
  type Program,
  programs,
  resize,
  threshold,
  type Workout,
} from "./progressions";

/** A day as it is stored. Paces and steps are calculated when the plan is read. */
export type StoredDay = Omit<PlanDay, "resolvedText" | "steps" | "durationS" | "principles"> & {
  principleKeys: string[];
};
/** Everything the builder needs to know about one plan. */
export interface PlanContext {
  settings: PlanSettings;
  goal: PlannedRaceEntry;
  program: Program;
  decide: Decisions;
  paces: Paces;
  // Past days and days the athlete changed.
  keptOn: (date: string) => StoredDay[];
  // Replaces the pace of this race with the goal pace.
  toGoalPace: (text: string) => string;
}
export interface PlanWeek {
  phase: Phase;
  startsOn: string;
  // Weeks until the race week, which is 0.
  toRace: number;
  targetKm: number;
  slots: Workout[];
  races: PlannedRaceEntry[];
}

export const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86400000;
/** Monday is 0. */
export const weekday = (date: string) => (new Date(date).getUTCDay() + 6) % 7;
export const monday = (date: string) => offset(date, -weekday(date));
export const beforeRace: Record<Priority, number> = { A: 2, B: 2, C: 1 };

export function planContext(
  settings: PlanSettings,
  principles: Principle[],
  kept: StoredDay[] = [],
): PlanContext {
  const goal = goalRace(settings);
  const raceDates = new Set(settings.races.map(({ localDate }) => localDate));
  const name = goal.race === "half" ? "(?:half(?:[ -]?marathon)?|hm)" : goal.race;
  const ownPace = new RegExp(`(@\\s*(?:\\d+(?:\\.\\d+)?%\\s*)?)${name}\\b(?:\\s+pace\\b)?`, "gi");
  return {
    settings,
    goal,
    program: programs[goal.race],
    decide: decisions(principles, goal.race),
    paces: pacesOf(settings),
    keptOn: (date) =>
      raceDates.has(date) ? [] : kept.filter(({ localDate }) => localDate === date),
    toGoalPace: (text) => text.replace(ownPace, "$1goal"),
  };
}

/** Splits the weeks into phases, backward from the race. */
function phaseLengths(weeks: number, { decide, goal }: PlanContext) {
  let specific = decide.phaseWeeks("specific")?.value ?? (goal.race === "1500m" ? 8 : 6);
  let supportive =
    decide.phaseWeeks("supportive")?.value ??
    Math.min(6, Math.max(4, Math.round((weeks - specific) * 0.45)));
  if (specific + supportive > weeks) {
    // Without general weeks, the other two share a short plan.
    specific = Math.max(2, Math.round((weeks * specific) / (specific + supportive)));
    supportive = weeks - specific;
  }
  return { specific, supportive, general: weeks - specific - supportive };
}

function generalWeek(
  { thresholdKm, generalSteady }: Program,
  index: number,
  weeks: number,
  share: number,
): Workout[] {
  // Threshold grows from 70% to the biggest workout.
  const km = thresholdKm * (0.7 + (0.3 * index) / Math.max(1, weeks - 1)) * share;
  const longReps = (generalSteady ? index % 3 === 1 : index % 2 === 1) || index === weeks - 1;
  return [
    generalSteady && index % 3 === 2
      ? generalSteady[index < 3 ? 0 : 1]
      : threshold(longReps ? 3000 : 2000, km),
    threshold(index % 2 ? 400 : 1000, Math.min(12, km)),
    // Hills grow from 8 to 16 reps here, and to 20 in the race supportive phase.
    index % 2
      ? fartlek
      : hills(Math.round((8 + Math.min(8, (8 * index) / Math.max(2, weeks - 2))) * share)),
  ];
}

/** Rows are counted back from the end of the phase. A longer phase repeats all but the last. */
function rowOf(rows: Workout[][], toEnd: number) {
  return rows[toEnd < rows.length ? toEnd : 1 + ((toEnd - 1) % (rows.length - 1))] ?? [];
}

const isSteady = ({ kind }: Workout) => kind === "threshold" || kind === "steady";

/** Lets the principles leave out, add or replace workouts. */
function follow(slots: Workout[], phase: Phase, { decide, program }: PlanContext) {
  const hillDays = decide.training("hills", phase)?.value;
  const thresholdDays = decide.training("threshold", phase)?.value;
  const { thresholdKm } = program;
  const result = slots.flatMap((slot) => {
    if (typeof hillDays === "number" && hillDays > 0 && slot === fartlek) return hills(12);
    if (!slot.training || decide.training(slot.training, phase)?.value !== 0) return slot;
    switch (slot.training) {
      case "threshold":
        return [];
      case "longFastRun":
        return threshold(3000, thresholdKm);
      case "racePace":
        return threshold(1000, thresholdKm);
      default:
        return fartlek;
    }
  });
  if (typeof thresholdDays !== "number" || !thresholdDays) return result;
  // An exact number of days adds threshold in place of the last workout, or drops the shorter one.
  for (let i = result.length - 1; i >= 0; i--) {
    const days = result.filter(isSteady).length;
    const slot = result[i];
    if (!slot || days === thresholdDays) break;
    if (days > thresholdDays && isSteady(slot)) result.splice(i, 1);
    if (days < thresholdDays && slot.kind === "workout" && slot.training !== "racePace")
      result[i] = threshold(1000, thresholdKm * 0.8);
  }
  return result;
}

/**
 * Replaces the workouts of one kind with a list from the journal. The last line comes last. A list
 * that is longer than the phase starts later, and a shorter one is spread over the phase.
 */
function applyLists(weeks: PlanWeek[], { decide, toGoalPace }: PlanContext) {
  for (const phase of ["general", "supportive", "specific"] as const) {
    const used = new Map<string, number>();
    const inPhase = weeks.filter((item) => item.phase === phase).reverse();
    const all = inPhase.flatMap(({ slots }) => slots);
    for (const week of inPhase)
      week.slots = week.slots.map((slot) => {
        const { training } = slot;
        if (!training || training === "racePace") return slot;
        const lines = decide.list(training, phase)?.value;
        if (!lines) return slot;
        const count = used.get(training) ?? 0;
        used.set(training, count + 1);
        const total = all.filter((item) => item.training === training).length;
        const share = Math.min(1, (lines.length - 1) / Math.max(1, total - 1));
        const line = lines[lines.length - 1 - Math.round(count * share)] ?? "";
        return { ...listed(line, training), text: phase === "specific" ? toGoalPace(line) : line };
      });
  }
}

/** Gives every week its phase, its kilometres and the workouts it should have. */
export function layWeeks(context: PlanContext): PlanWeek[] {
  const { settings, goal, program, decide, keptOn } = context;
  const { startsOn: start, currentWeekKm, highestWeekKm } = settings;
  const first = monday(start);
  const total = daysBetween(first, monday(goal.localDate)) / 7 + 1;
  // For a race before Friday, the week before it is the race week.
  const early = weekday(goal.localDate) < 4 ? 1 : 0;
  const lengths = phaseLengths(total - early, context);
  const size = Math.min(1, Math.max(0.5, highestWeekKm / 80));

  const weeks = Array.from({ length: total }, (_, index): PlanWeek => {
    const toRace = total - early - 1 - index;
    const startsOn = offset(first, index * 7);
    const phase =
      toRace < lengths.specific
        ? "specific"
        : toRace < lengths.specific + lengths.supportive
          ? "supportive"
          : "general";
    const after = { specific: 0, supportive: lengths.specific, general: 0 };
    after.general = lengths.specific + lengths.supportive;
    const toEnd = toRace - after[phase];
    const position = lengths[phase] - 1 - toEnd;
    const races = settings.races.filter(({ localDate }) => monday(localDate) === startsOn);
    const important = races.some(({ priority }) => priority === "B");
    // Every fourth general week is easier.
    const easier = phase === "general" && position % 4 === 3 && toEnd > 0;

    const { startPercent, endPercent } =
      decide.mileage(phase)?.value ??
      (phase === "specific"
        ? { startPercent: 90, endPercent: 80 }
        : { startPercent: 100, endPercent: 100 });
    const top = (highestWeekKm * endPercent) / 100;
    // The first phase starts from the kilometres you run now.
    const from = phase === "general" ? currentWeekKm : (highestWeekKm * startPercent) / 100;
    // The race week has its own kilometres, so the specific phase ends one week earlier.
    const steps = lengths[phase] - (phase === "specific" ? 2 : 1);
    let targetKm = from + (top - from) * (steps > 0 ? Math.min(1, position / steps) : 1);
    if (easier) targetKm *= 0.85;
    if (toRace <= 0) targetKm = highestWeekKm * 0.65;
    if (important) targetKm *= 0.85;

    let slots: Workout[] = [];
    if (phase === "general")
      slots = generalWeek(program, position, lengths.general, easier ? 0.8 : 1);
    else if (toRace >= 0) slots = rowOf(program[phase], toEnd);
    slots = follow(slots, phase, context).map((slot) => resize(slot, size));
    // Before the specific phase a race takes the place of the hardest workout.
    if (races.length && phase !== "specific")
      slots = slots.filter(({ kind, training }) => kind !== "workout" || training === "racePace");
    // A B race week has fewer kilometres, so its threshold is shorter.
    if (important)
      slots = slots.map((slot) => (slot.kind === "threshold" ? resize(slot, 0.75) : slot));
    return { phase, startsOn, toRace, targetKm, slots, races };
  });
  applyLists(weeks, context);

  // Days that stay already did a part of their week's work.
  for (const week of weeks)
    for (let day = 0; day < 7; day++) {
      const kind = keptOn(offset(week.startsOn, day))[0]?.kind;
      if (!kind || kind === "easy" || kind === "rest" || !week.slots.length) continue;
      const same = week.slots.findIndex((slot) => slot.kind === kind);
      week.slots = week.slots.filter((_, i) => i !== (same < 0 ? week.slots.length - 1 : same));
    }
  return weeks;
}
