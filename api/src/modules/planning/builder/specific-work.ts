import { daysBetween } from "../../../common/dates";
import { isOnSide, trainingOf } from "../checks/read-training";
import { readWorkout } from "../paces/paces";
import { demandOf } from "../workouts/demand";
import { resize } from "../workouts/resize";
import type { Strand, Workout } from "../workouts/workout";
import type { PlanContext, StoredDay } from "./plan-context";

/** One session of a strand and how demanding it is. */
type Line = Omit<Workout, "kind"> & { demand: number };
type Read = (workout: Omit<Workout, "kind">) => Line;
/** Where a session is in its progression. */
export interface Step {
  number: number;
  total: number;
  // The number of the most demanding session.
  peak: number;
}

/** Days before the race for the biggest race pace workout, when a smaller one follows it. */
export const peakDays = { most: 28, least: 20 };
/** A good step is about this share of the next one. */
const stepShare = 0.82;
/** The built-in sessions are for a highest week of this many kilometres. */
const usualWeekKm = 80;

const indexOfMost = (values: number[]) => values.lastIndexOf(Math.max(...values));
const awayFromPeak = (days: number) =>
  Math.max(0, days - peakDays.most, peakDays.least - days) +
  Math.abs(days - (peakDays.most + peakDays.least) / 2) / 100;

/** The built-in sessions at the size that the weekly kilometres can carry. */
function withinReach(lines: Line[], strand: Strand, { settings }: PlanContext, read: Read) {
  const size = Math.min(1, Math.max(0.5, settings.highestWeekKm / usualWeekKm));
  // The race is as long for everyone, so race pace shrinks less than other work.
  const share = strand === "racePace" ? Math.sqrt(size) : size;
  if (share === 1) return lines;
  const limit = 1.1 * share * Math.max(...lines.map(({ demand }) => demand));
  const smaller = lines.map((line) => read(resize({ kind: "workout", ...line }, share)));
  // Sets and ladders keep their shape, so the big ones are left out.
  const fitting = smaller.filter(({ demand }) => demand <= limit);
  return fitting.length ? fitting : smaller.slice(0, 1);
}

/**
 * Chooses a session for each date of a strand. The last line comes last. The most demanding one is
 * the peak, and the sessions before it grow toward it in even steps.
 */
function progression(lines: Line[], easier: Line[], daysToRace: number[]): Line[] {
  const peakLine = indexOfMost(lines.map(({ demand }) => demand));
  const lastLine = lines.length - 1;
  const lastDate = daysToRace.length - 1;
  const [peak, last] = [lines[peakLine], lines[lastLine]];
  if (!peak || !last) return [];
  const before = lines.slice(0, peakLine);

  const early = daysToRace.slice(0, -1);
  let peakDate = lastDate;
  if (peakLine < lastLine && early.length) {
    const away = early.map(awayFromPeak);
    peakDate = away.indexOf(Math.min(...away));
  }
  const chosen: Line[] = [];
  chosen[lastDate] = last;
  // The biggest session needs a smaller one before it.
  const isReady = peakDate > 0 || peakDate === lastDate;
  if (peakDate < lastDate) chosen[peakDate] = isReady ? peak : (before.at(-1) ?? peak);

  // Between the peak and the last one come the lines between them, or the biggest smaller ones.
  const after = lines.slice(peakLine + 1, lastLine);
  for (let date = lastDate - 1; date > peakDate; date--)
    chosen[date] = after.pop() ?? before.pop() ?? last;

  // A short list follows the easier built-in sessions.
  const first = before[0] ?? peak;
  const missing = Math.max(0, peakDate - before.length);
  const ready = missing
    ? [...easier.filter(({ demand }) => demand < first.demand).slice(-missing), ...before]
    : before;
  let next = chosen[peakDate]?.demand ?? peak.demand;
  let end = ready.length;
  for (let date = peakDate - 1; date >= 0; date--) {
    // Every earlier date still needs a line of its own.
    const open = ready.slice(Math.min(date, Math.max(0, end - 1)), end);
    const off = open.map(({ demand }) => Math.abs(demand - next * stepShare));
    const line = open[off.indexOf(Math.min(...off))] ?? ready[0] ?? last;
    chosen[date] = line;
    next = line.demand;
    end = Math.max(0, ready.indexOf(line));
  }
  return chosen;
}

interface Slot {
  workout: Workout;
  day?: number;
  localDate: string;
  toRace: number;
}
const strands = ["racePace", "endurance", "speed"] as const satisfies Strand[];

/** The progression that a kept day belongs to. */
export function strandOf(day: StoredDay, { goal, program }: PlanContext): Strand | undefined {
  if (day.phase === "general" || !["workout", "steady"].includes(day.kind)) return undefined;
  const named = strands.find((strand) =>
    program[strand]?.some(({ title }) => title && title === day.title),
  );
  if (named) return named;
  if (trainingOf(day, goal.race).includes("racePace")) return "racePace";
  if (day.phase !== "specific") return undefined;
  if (isOnSide(day, "faster", goal.race)) return "speed";
  return isOnSide(day, "slower", goal.race) ? "endurance" : undefined;
}

/**
 * Fills the open sessions of each progression, now that their dates are known. Kept days hold their
 * place in it, so a plan that is built again goes on where the athlete is.
 */
export function fillStrands<T extends Slot>(slots: T[], kept: StoredDay[], context: PlanContext) {
  const { decide, program, goal, paces, toGoalPace } = context;
  const read: Read = (workout) => ({
    ...workout,
    demand: demandOf(readWorkout(workout.text, paces)?.definition.steps ?? []),
  });
  const filled = new Map<T, { workout: Workout; step: Step }>();
  for (const strand of strands) {
    // Without a day a session is not in the plan. The last one still ends the progression.
    const open = slots.filter(
      ({ workout, day, toRace }) =>
        workout.strand === strand && (day !== undefined || toRace === 1),
    );
    if (!open.length) continue;
    const dates = [
      ...open.map((slot) => ({ localDate: slot.localDate, slot })),
      ...kept
        .filter((day) => strandOf(day, context) === strand)
        .map(({ localDate }) => ({ localDate, slot: undefined })),
    ].sort((a, b) => a.localDate.localeCompare(b.localDate));
    const builtIn = withinReach((program[strand] ?? []).map(read), strand, context, read);
    const own =
      strand === "racePace"
        ? decide
            .list("racePace", "specific")
            ?.value.map((line) => ({ ...read({ text: toGoalPace(line) }), own: true }))
        : undefined;
    const lines = progression(
      own ?? builtIn,
      builtIn,
      dates.map(({ localDate }) => daysBetween(localDate, goal.localDate)),
    );
    const peak = indexOfMost(lines.map(({ demand }) => demand)) + 1;
    for (const [i, { slot }] of dates.entries()) {
      const line = lines[i];
      if (!slot || !line) continue;
      const { demand: _, ...session } = line;
      const { kind, training } = slot.workout;
      filled.set(slot, {
        workout: { ...session, kind, training, strand },
        step: { number: i + 1, total: dates.length, peak },
      });
    }
  }
  return filled;
}
