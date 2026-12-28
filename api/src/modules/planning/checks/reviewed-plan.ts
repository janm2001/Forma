import type { PlanSettings, Principle } from "@forma/contracts";
import { monday } from "../../../common/dates";
import { isSickOn } from "../analysis/sickness";
import { type PlanContext, planContext, type StoredDay } from "../builder/plan-context";
import { counts } from "../builder/schedule";
import { isReturning } from "../edits/notes";

/** A finished plan, prepared for every check. */
export interface ReviewedPlan {
  days: StoredDay[];
  context: PlanContext;
  // The days of each week, by its Monday.
  weeks: Map<string, StoredDay[]>;
  // Workouts and races, without the second run of a day.
  events: StoredDay[];
}

export function reviewPlan(
  days: StoredDay[],
  settings: PlanSettings,
  principles: Principle[],
): ReviewedPlan {
  const weeks = new Map<string, StoredDay[]>();
  for (const day of days) {
    const start = monday(day.localDate);
    weeks.set(start, [...(weeks.get(start) ?? []), day]);
  }
  const events = days.filter(({ part, kind }) => part === 1 && counts(kind));
  return { days, context: planContext(settings, principles), weeks, events };
}

export const isFull = (week: StoredDay[]) => week.filter(({ part }) => part === 1).length === 7;
/** Days off are a reason to do less, in that week and on the way back. */
export const hasDaysOff = (week: StoredDay[], settings: PlanSettings) =>
  week.some((day) => isSickOn(settings, day.localDate) || isReturning(day));
