import type { PrincipleEffect } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { counts } from "../builder/schedule";
import { type Paces, readWorkout } from "../paces/paces";

type Changes = PrincipleEffect["changes"];

function byDate(days: StoredDay[]) {
  const dates = new Map<string, StoredDay[]>();
  for (const day of days) dates.set(day.localDate, [...(dates.get(day.localDate) ?? []), day]);
  return dates;
}
const list = (days: StoredDay[], key: "title" | "text") =>
  days.map((day) => day[key]).join(" and ");

/** The days that differ between two versions of a plan. New reasons alone are no difference. */
export function planChanges(
  before: StoredDay[],
  after: StoredDay[],
  paces: Paces,
  editedDates: Set<string>,
): Changes {
  const [old, next] = [byDate(before), byDate(after)];
  // Coaches write the same workout in different words, so the steps decide and not the text.
  const signature = (days: StoredDay[]) =>
    JSON.stringify(
      days.map(({ kind, text, distanceM }) => [
        kind,
        distanceM,
        readWorkout(text, paces)?.definition.steps,
      ]),
    );
  const workouts = (days: StoredDay[]) => signature(days.filter(({ kind }) => counts(kind)));
  return [...new Set([...old.keys(), ...next.keys()])].sort().flatMap((localDate) => {
    const [a, b] = [old.get(localDate) ?? [], next.get(localDate) ?? []];
    if (signature(a) === signature(b)) return [];
    // Titles leave out the recovery, so the text tells such workouts apart.
    const key = list(a, "title") === list(b, "title") ? "text" : "title";
    return [
      {
        localDate,
        isWorkout: workouts(a) !== workouts(b),
        isEdited: editedDates.has(localDate),
        before: list(a, key),
        after: list(b, key),
      },
    ];
  });
}
