import type { PlanRace, PrincipleEffect } from "@forma/contracts";
import { raceLabels } from "./labels";

export type Step = "on" | "save" | "off";
const steps: Record<Step, string> = {
  on: "Turning this on",
  save: "Saving this",
  off: "Turning this off",
};
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/** One sentence about what a new draft would do differently. */
export function describeEffect(
  { race, changes }: PrincipleEffect,
  step: Step,
  races: readonly PlanRace[],
) {
  const plan = `your ${raceLabels[race]} plan`;
  if (changes.length) {
    const workouts = changes.filter(({ isWorkout }) => isWorkout).length;
    const which = workouts ? `, ${workouts} of them with another workout` : ", all of them easy";
    const kept = changes.filter(({ isEdited }) => isEdited).length;
    const edits = kept
      ? ` You changed ${kept} of these days yourself, and a new draft keeps your version.`
      : "";
    return `${steps[step]} would change ${plural(changes.length, "day")} of ${plan}${which}.${edits}`;
  }
  if (!races.includes(race))
    return `This changes nothing in ${plan}, because it is for other races.`;
  return `${steps[step]} would change nothing in ${plan}. Another principle or Forma’s own rules already decide the same.`;
}

const most = 4;
/** The first changed days. Workouts say more than easy days. */
export function shownChanges({ changes }: PrincipleEffect) {
  const workouts = changes.filter(({ isWorkout }) => isWorkout);
  return (workouts.length ? workouts : changes).slice(0, most);
}

const format = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
export const shortDate = (day: string) => format.format(new Date(day));
