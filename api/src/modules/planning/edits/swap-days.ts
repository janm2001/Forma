import type { SwapDays } from "@forma/contracts";
import type { StoredDay } from "../builder/plan-context";
import { type EditablePlan, fixedDay, openDay, type PlanEdit } from "./plan-edit";

/** Moves everything on one day to another day and back. */
export function swapDays({ days }: EditablePlan, { from, to }: SwapDays): PlanEdit {
  const [first, second] = [openDay(days, from), openDay(days, to)];
  if (from === to) throw fixedDay("Choose two different days.");
  const move = (items: StoredDay[], target?: StoredDay) =>
    items.map(
      (day): StoredDay => ({
        ...day,
        localDate: target?.localDate ?? day.localDate,
        phase: target?.phase ?? day.phase,
        edited: true,
      }),
    );
  return { days: [...move(first, second[0]), ...move(second, first[0])], dates: [from, to] };
}
