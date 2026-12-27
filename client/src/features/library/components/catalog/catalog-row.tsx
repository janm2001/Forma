import type { Catalog, CatalogWorkout } from "@forma/contracts";
import { phaseLabels } from "@/features/principles";
import { isUnused } from "../../utils/catalog";
import { day, distance } from "../../utils/format";
import shared from "../library.module.css";
import styles from "./catalog.module.css";
import { WorkoutDetail } from "./workout-detail";

export function CatalogRow({
  workout,
  catalog,
  isOpen,
  onToggle,
}: {
  workout: CatalogWorkout;
  catalog: Catalog;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { title, phases, distanceM, done } = workout;
  return (
    <>
      <tr data-selected={isOpen}>
        <th scope="row">
          <button type="button" aria-expanded={isOpen} onClick={onToggle}>
            {title}
            {isUnused(workout, catalog) && <strong className={styles.unused}>Unused</strong>}
            <small>
              {phases.length === 3
                ? "All phases"
                : phases.map((phase) => phaseLabels[phase]).join(", ")}
            </small>
          </button>
        </th>
        <td className={shared.wide}>{distance(distanceM)}</td>
        <td>{done?.sessions ?? "—"}</td>
        <td>{done ? day(done.lastDate, true) : "Never"}</td>
      </tr>
      {isOpen && (
        <tr className={styles.detail}>
          <td colSpan={4}>
            <WorkoutDetail workout={workout} />
          </td>
        </tr>
      )}
    </>
  );
}
