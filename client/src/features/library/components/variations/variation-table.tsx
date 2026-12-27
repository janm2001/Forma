import type { Variation } from "@forma/contracts";
import { day, effort, pace } from "../../utils/format";
import { workoutList } from "../../utils/variations";
import styles from "../library.module.css";

export function VariationTable({
  items,
  selected,
  onSelect,
}: {
  items: Variation[];
  selected: Variation;
  onSelect: (key: string) => void;
}) {
  return (
    <table className={styles.table}>
      <thead>
        <tr>
          <th>Workout</th>
          <th>Done</th>
          <th>Last run</th>
          <th>Pace</th>
          <th>RPE</th>
        </tr>
      </thead>
      <tbody>
        {items.map((item) => (
          <tr key={item.key} data-selected={item === selected}>
            <th scope="row">
              <button
                type="button"
                aria-pressed={item === selected}
                onClick={() => onSelect(item.key)}
              >
                {item.label}
                <small>
                  {workoutList(item)}
                  {item.partials > 0 && ` · ${item.partials} partial`}
                </small>
              </button>
            </th>
            <td>{item.completions}</td>
            <td>{day(item.lastDate)}</td>
            <td>{pace(item.paceSPerKm)}</td>
            <td>{effort(item.rpe)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
