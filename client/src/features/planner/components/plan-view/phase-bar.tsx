import type { Phase, PlanDay } from "@forma/contracts";
import { phaseLabels } from "@/features/principles";
import { type Unit, weekLoad } from "../../utils/amounts";
import { monday } from "../../utils/dates";
import styles from "./plan-view.module.css";
import { UnitSwitch } from "./unit-switch";

/** The phases of the plan, and how much training the open one has. */
export function PhaseBar({
  phases,
  phase,
  days,
  unit,
  onPhase,
  onUnit,
}: {
  phases: Phase[];
  phase: Phase;
  days: PlanDay[];
  unit: Unit;
  onPhase: (phase: Phase) => void;
  onUnit: (unit: Unit) => void;
}) {
  const weeks = new Set(days.map(({ localDate }) => monday(localDate))).size;
  const average = weekLoad(days, weeks);
  return (
    <div className={styles.bar}>
      <nav className={styles.tabs} aria-label="Phases">
        {phases.map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={item === phase}
            onClick={() => item !== phase && onPhase(item)}
          >
            {phaseLabels[item]}
          </button>
        ))}
      </nav>
      <span>
        {weeks} week{weeks === 1 ? "" : "s"}, on average {average.km} of running and {average.time}{" "}
        in total
      </span>
      <UnitSwitch unit={unit} onChange={onUnit} />
    </div>
  );
}
