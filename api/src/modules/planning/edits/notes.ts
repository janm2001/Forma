import type { StoredDay } from "../builder/plan-context";
import { shortDate } from "../checks/wording";

// These sentences say why Forma changed a day, and are how later code recognizes it.
const missedNote = "You missed ";
const laterNote = "One step later, because you missed ";
export const easierNote = "Easier week.";
export const weekBackNote = "First week back after being sick.";
export const returnNote = "Back to full kilometres step by step after being sick.";
export const limitNote = "Shorter, because the weeks before had fewer kilometres.";
export const freedNote = "You can’t do this workout.";

type Day = Pick<StoredDay, "title" | "localDate">;
const nameOf = ({ title, localDate }: Day) =>
  `${title} on ${shortDate.format(new Date(localDate))}`;
export const missedWhy = (missed: Day) => `${missedNote}${nameOf(missed)}, so it comes back here.`;
export const laterWhy = (missed: Day) => `${laterNote}${nameOf(missed)}.`;

type Why = Pick<StoredDay, "why">;
export const isEased = ({ why }: Why) => why.includes(easierNote) || why.includes(weekBackNote);
/** A day with less running because of days off. */
export const isReturning = ({ why }: Why) =>
  [freedNote, weekBackNote, returnNote, limitNote].some((note) => why.includes(note));
/** A day that repeats a missed step. */
export const isRepeat = ({ why }: Why) => why.startsWith(missedNote);
/** Whether the plan already repeats this workout. */
export const hasRepeat = (days: StoredDay[], missed: StoredDay) =>
  days.some(({ why }) => why.startsWith(missedWhy(missed)));
/** An easier day still says which workout it repeats. */
export const withNote = (day: Why, note: string) => (isRepeat(day) ? `${day.why} ${note}` : note);
