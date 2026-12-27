import type { Catalog, CatalogWorkout } from "@forma/contracts";
import { useState } from "react";
import shared from "../library.module.css";
import styles from "./catalog.module.css";
import { CatalogRow } from "./catalog-row";

/** One list by type. The open workout shows its details below its row. */
export function CatalogTable({
  groups,
  catalog,
}: {
  groups: Map<string, CatalogWorkout[]>;
  catalog: Catalog;
}) {
  const [open, setOpen] = useState<string>();
  return (
    <table className={`${shared.table} ${styles.catalog}`}>
      <thead>
        <tr>
          <th>Workout</th>
          <th className={shared.wide}>Distance</th>
          <th>Similar runs</th>
          <th>Last run</th>
        </tr>
      </thead>
      {[...groups].map(([group, workouts]) => (
        <tbody key={group}>
          <tr className={styles.group}>
            <th scope="rowgroup" colSpan={4}>
              <h2>{group}</h2>
              {workouts[0]?.purpose}
            </th>
          </tr>
          {workouts.map((workout) => (
            <CatalogRow
              key={workout.title}
              workout={workout}
              catalog={catalog}
              isOpen={open === workout.title}
              onToggle={() => setOpen(open === workout.title ? undefined : workout.title)}
            />
          ))}
        </tbody>
      ))}
    </table>
  );
}
