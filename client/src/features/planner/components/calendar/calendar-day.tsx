import type { Plan, PlanDay } from "@forma/contracts";
import type { Unit } from "../../utils/amounts";
import { longDate, month } from "../../utils/dates";
import { resultLabels } from "../../utils/results";
import { calendarLabel, dayTitle } from "../../utils/titles";
import { Flag } from "./flag";

export function CalendarDay({
  plan,
  day: { localDate, kind },
  parts,
  showsMonth,
  isSelected,
  today,
  unit,
  onSelect,
}: {
  plan: Plan;
  day: PlanDay;
  // Some days have two runs.
  parts: PlanDay[];
  showsMonth: boolean;
  isSelected: boolean;
  today: string;
  unit: Unit;
  onSelect: (date: string) => void;
}) {
  const { main, ending, effort } = calendarLabel(parts, plan, unit);
  const status = plan.results.find((item) => item.localDate === localDate)?.status;
  const result = status && resultLabels[status];
  return (
    <button
      type="button"
      id={`day-${localDate}`}
      data-kind={kind}
      data-past={localDate < today || undefined}
      aria-pressed={isSelected}
      aria-current={localDate === today ? "date" : undefined}
      aria-label={`${longDate(localDate)}: ${dayTitle(parts, unit)}${result ? `, ${result.name.toLowerCase()}` : ""}`}
      onClick={() => onSelect(localDate)}
    >
      <b>
        {Number(localDate.slice(-2))}
        {showsMonth && <small>{month(localDate)}</small>}
        {kind === "race" && <Flag />}
        {result && (
          <em data-status={status} title={result.name}>
            {result.sign}
          </em>
        )}
      </b>
      <span>
        {main}
        {ending && <i> {ending}</i>}
      </span>
      {effort && <small>{effort}</small>}
    </button>
  );
}
