import type { EditTimes } from "@forma/contracts";
import { todayInZagreb } from "../../../common/dates";
import { sickWithGoal } from "../analysis/sickness";
import { distanceOf, pacesOf, readWorkout } from "../paces/paces";
import { type EditablePlan, freeze, type PlanEdit } from "./plan-edit";

/** New race times change the pace of every coming workout. */
export function editTimes(
  { settings, days }: EditablePlan,
  { timesS, goalTimeS }: Pick<EditTimes, "timesS" | "goalTimeS">,
): PlanEdit {
  const today = todayInZagreb();
  const next = { ...settings, timesS, goalTimeS, sick: sickWithGoal(settings, goalTimeS) };
  const paces = pacesOf(next);
  return {
    settings: next,
    dates: days.map(({ localDate }) => localDate),
    days: days.map((day) =>
      day.localDate < today
        ? freeze(day, settings)
        : day.text && day.kind !== "cross"
          ? {
              ...day,
              distanceM: distanceOf(readWorkout(day.text, paces)?.definition.steps ?? [], paces),
            }
          : day,
    ),
  };
}
