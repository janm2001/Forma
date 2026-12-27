import type { Unit } from "../../utils/amounts";
import styles from "./plan-view.module.css";

const units: Unit[] = ["km", "min"];

export function UnitSwitch({ unit, onChange }: { unit: Unit; onChange: (unit: Unit) => void }) {
  return (
    <fieldset className={styles.units} aria-label="Show runs in">
      {units.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={item === unit}
          onClick={() => onChange(item)}
        >
          {item}
        </button>
      ))}
    </fieldset>
  );
}
