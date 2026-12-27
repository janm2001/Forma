import type { PlanSettings } from "@forma/contracts";
import { ConflictException } from "@nestjs/common";
import { todayInZagreb } from "../../../common/dates";
import type { StoredDay } from "../builder/plan-context";
import { pacesOf, resolveText } from "../paces/paces";

export interface EditablePlan {
  settings: PlanSettings;
  days: StoredDay[];
}
/** The new days of the given dates. Only new race times change the settings too. */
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
