import type { Plans } from "@forma/contracts";
import { offset } from "../../../common/dates";
import { easierWhy } from "../analysis/completed";
import type { StoredDay } from "../builder/plan-context";
import { isEasyDay } from "../builder/schedule";
import { distanceOf, nameWorkout, type Paces, pacesOf, readWorkout } from "../paces/paces";
import { resize } from "../workouts/resize";
import type { EditablePlan, PlanEdit } from "./plan-edit";
import { resizedTitle } from "./resized-title";

const canEase = ({ kind }: StoredDay) => !["race", "tuneUp", "rest", "cross"].includes(kind);
/** 15% fewer easy kilometres and 20% fewer reps. */
function eased(day: StoredDay, paces: Paces, why: string): StoredDay {
  const text = isEasyDay(day.kind)
    ? day.text.replace(/\d+(?=\s*km\s+easy)/i, (km) =>
        String(Math.max(3, Math.round(Number(km) * 0.85))),
      )
    : resize({ kind: day.kind, text: day.text }, 0.8).text;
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

/** Makes the suggested week easier. Races, tune-ups and cross-training stay. */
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
    days: week.map((day) => (canEase(day) ? eased(day, paces, why) : day)),
  };
}
