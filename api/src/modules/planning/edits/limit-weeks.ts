import type { PlanSettings } from "@forma/contracts";
import { monday } from "../../../common/dates";
import type { StoredDay } from "../builder/plan-context";
import { mostAfter } from "../builder/weeks";
import type { Paces } from "../paces/paces";
import { limitNote } from "./notes";
import { withKm } from "./plan-edit";

export const kmOf = (days: StoredDay[]) =>
  days.reduce((sum, { distanceM }) => sum + distanceM, 0) / 1000;
export type Window = (day: StoredDay) => boolean;

/** Brings some days down to a number of kilometres. The longest easy runs get shorter. */
export function shortenEasy(
  days: StoredDay[],
  inWindow: Window,
  km: number,
  note: string,
  paces: Paces,
) {
  let next = days;
  for (;;) {
    const [longest] = next
      .filter((day) => inWindow(day) && day.kind === "easy")
      .sort((a, b) => b.distanceM - a.distanceM);
    if (!longest || kmOf(next.filter(inWindow)) <= km + 0.5) return next;
    const shorter = withKm(longest, Math.round(longest.distanceM / 1000) - 1, paces);
    if (shorter.distanceM >= longest.distanceM) return next;
    next = next.map((day) => (day === longest ? { ...shorter, why: note } : day));
  }
}

/** After days off, no week has over 10% more than the highest one before it. */
export function limitWeeks(
  days: StoredDay[],
  after: string,
  { currentWeekKm }: PlanSettings,
  paces: Paces,
  {
    shrink = shortenEasy,
    note = limitNote,
    fromKm,
  }: { shrink?: typeof shortenEasy; note?: string; fromKm?: number } = {},
): StoredDay[] {
  const inWeek =
    (start: string): Window =>
    ({ localDate }) =>
      monday(localDate) === start;
  const starts = [...new Set(days.map(({ localDate }) => monday(localDate)))];
  const before = starts.filter((start) => start <= monday(after));
  let highestKm =
    fromKm ?? Math.max(currentWeekKm, ...before.map((start) => kmOf(days.filter(inWeek(start)))));
  let next = days;
  for (const start of starts.slice(before.length)) {
    next = shrink(next, inWeek(start), mostAfter(highestKm), note, paces);
    highestKm = Math.max(highestKm, kmOf(next.filter(inWeek(start))));
  }
  return next;
}
