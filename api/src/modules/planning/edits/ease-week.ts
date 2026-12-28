import type { Plans } from "@forma/contracts";
import { offset } from "../../../common/dates";
import { easierWhy } from "../analysis/completed";
import type { StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
import { distanceOf, nameWorkout, type Paces, pacesOf, readWorkout } from "../paces/paces";
import { resize } from "../workouts/resize";
import { withNote } from "./notes";
import { type EditablePlan, type PlanEdit, withKm } from "./plan-edit";
import { resizedTitle } from "./resized-title";

const canEase = ({ kind }: StoredDay) => !["race", "tuneUp", "rest", "cross"].includes(kind);
interface Shares {
  easy: number;
  work: number;
}
/** Shorter easy runs and fewer reps. Races, tune-ups and cross-training stay. */
export function easeDay(day: StoredDay, shares: Shares, note: string, paces: Paces): StoredDay {
  if (!canEase(day)) return day;
  const why = withNote(day, note);
  if (isEasyDay(day.kind)) {
    const km = /\d+(?=\s*km\s+easy)/i.exec(day.text)?.[0];
    const next = km ? withKm(day, Math.round(Number(km) * shares.easy), paces) : day;
    return next === day ? day : { ...next, why };
  }
  const { text } = resize({ kind: day.kind, text: day.text }, shares.work);
  if (text === day.text) return day;
  const steps = readWorkout(text, paces)?.definition.steps ?? [];
  return {
    ...day,
    text,
    title: day.kind === "block" ? day.title : resizedTitle(day, nameWorkout(text, steps), paces),
    distanceM: distanceOf(steps, paces),
    why,
    edited: true,
  };
}
/** 15% fewer easy kilometres and 20% fewer reps. */
const easierShares: Shares = { easy: 0.85, work: 0.8 };

/** Makes the suggested week easier. */
export function easeWeek(
  { settings, days }: EditablePlan,
  { startsOn, reasons }: NonNullable<Plans["easierWeek"]>,
): PlanEdit {
  const why = easierWhy(reasons);
  const paces = pacesOf(settings);
  const week = days.filter(
    ({ localDate }) => localDate >= startsOn && localDate < offset(startsOn, 7),
  );
  return {
    dates: [...new Set(week.map(({ localDate }) => localDate))],
    days: week.map((day) => easeDay(day, easierShares, why, paces)),
  };
}
