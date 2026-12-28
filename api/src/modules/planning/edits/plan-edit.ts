import type { PlanSettings } from "@forma/contracts";
import { ConflictException } from "@nestjs/common";
import { todayInZagreb } from "../../../common/dates";
import type { StoredDay } from "../builder/plan-context";
import {
  distanceOf,
  nameWorkout,
  type Paces,
  pacesOf,
  readWorkout,
  resolveText,
} from "../paces/paces";
import { resizedTitle } from "./resized-title";

export interface EditablePlan {
  settings: PlanSettings;
  days: StoredDay[];
}
/** The new days of the given dates. New race times and sick days change the settings too. */
export interface PlanEdit {
  days: StoredDay[];
  dates: string[];
  settings?: PlanSettings;
}

export const fixedDay = (message: string) => new ConflictException({ code: "fixedDay", message });

/** The parts of a day that can still change. */
export function openDay(days: StoredDay[], localDate: string) {
  const same = days.filter((day) => day.localDate === localDate);
  if (!same.length) throw fixedDay("This day is not in the plan.");
  if (localDate < todayInZagreb()) throw fixedDay("Past days can’t be changed.");
  if (same.some(({ kind }) => kind === "race"))
    throw fixedDay("Change the races of the plan to move a race.");
  return same;
}

/** Writes the paces of a day into its text, so later race times don't change it. */
export const freeze = (day: StoredDay, settings: PlanSettings): StoredDay => ({
  ...day,
  text: resolveText(day.text, pacesOf(settings)),
});

/** A day without running. */
export const freeDay = (day: StoredDay, why: string, title = "Rest"): StoredDay => ({
  ...day,
  part: 1,
  kind: "rest",
  title,
  text: "",
  distanceM: 0,
  why,
  link: null,
  principleKeys: [],
  edited: true,
});
const leastEasyKm = 3;
/** Changes the kilometres of an easy run. Its strides stay. */
export function withKm(day: StoredDay, km: number, paces: Paces): StoredDay {
  const text = day.text.replace(/\d+(\.\d+)?(?=\s*km\s+easy)/i, `${Math.max(leastEasyKm, km)}`);
  if (text === day.text) return day;
  const steps = readWorkout(text, paces)?.definition.steps ?? [];
  const title = resizedTitle(day, nameWorkout(text, steps), paces);
  return { ...day, text, title, distanceM: distanceOf(steps, paces), edited: true };
}
/** Turns any day into one easy run. */
export function easyDay(day: StoredDay, km: number, why: string, paces: Paces): StoredDay {
  const text = `${Math.max(leastEasyKm, km)}km easy`;
  const steps = readWorkout(text, paces)?.definition.steps ?? [];
  const easy = { kind: "easy", title: nameWorkout(text, steps), text, why } as const;
  return { ...freeDay(day, why), ...easy, distanceM: distanceOf(steps, paces) };
}
