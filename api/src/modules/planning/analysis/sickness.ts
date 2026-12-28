import type { PlanSettings, SickPeriod } from "@forma/contracts";
import { daysBetween, offset } from "../../../common/dates";

/** The first week back is easier. */
export const weekBackDays = 7;
/** After a longer break the kilometres and the goal need more than one easier week. */
const longBreakDays = 14;

export const sickDays = ({ from, to }: Pick<SickPeriod, "from" | "to">) =>
  daysBetween(from, to) + 1;
export const isLongBreak = (period: Pick<SickPeriod, "from" | "to">) =>
  sickDays(period) > longBreakDays;

/** A goal that the athlete sets replaces the one from before the illness. */
export const sickWithGoal = (
  { sick, goalTimeS: before }: Pick<PlanSettings, "sick" | "goalTimeS">,
  goalTimeS: number,
): SickPeriod[] =>
  goalTimeS === before ? sick : sick.map(({ goalBeforeS: _, ...period }) => period);

type Sick = Pick<PlanSettings, "sick">;
export const isSickOn = ({ sick }: Sick, date: string) =>
  sick.some(({ from, to }) => date >= from && date <= to);
/** The sick days and the first week back. */
export const isRecoveringOn = ({ sick }: Sick, date: string) =>
  sick.some(({ from, to }) => date >= from && date <= offset(to, weekBackDays));
