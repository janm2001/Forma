import type { StoredDay } from "../builder/plan-context";
import { nameWorkout, type Paces, readWorkout } from "../paces/paces";

/** Puts the new reps or kilometres into a title such as “Hills 12×200 m”. */
export function resizedTitle({ title, text }: StoredDay, name: string, paces: Paces) {
  const before = nameWorkout(text, readWorkout(text, paces)?.definition.steps ?? []);
  const at = title.toLowerCase().indexOf(before.toLowerCase());
  if (at < 0) return title;
  return `${title.slice(0, at)}${at ? name.replace(/^Easy/, "easy") : name}${title.slice(at + before.length)}`;
}
