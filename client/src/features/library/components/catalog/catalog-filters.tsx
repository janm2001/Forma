import { type PlannedRace, phaseSchema, plannedRaceSchema } from "@forma/contracts";
import { useRouter, useSearchParams } from "next/navigation";
import { phaseLabels, raceLabels } from "@/features/principles";
import type { CatalogFilter } from "../../utils/catalog";
import styles from "./catalog.module.css";

export function CatalogFilters({ race, filter }: { race: PlannedRace; filter: CatalogFilter }) {
  const router = useRouter();
  const params = useSearchParams();
  function show(key: "race" | "phase" | "stale", value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`/workouts?${next}`, { scroll: false });
  }
  return (
    <div className={styles.filters}>
      <label>
        Race{" "}
        <select value={race} onChange={(event) => show("race", event.target.value)}>
          {plannedRaceSchema.options.map((option) => (
            <option key={option} value={option}>
              {raceLabels[option]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Phase{" "}
        <select value={filter.phase ?? ""} onChange={(event) => show("phase", event.target.value)}>
          <option value="">All phases</option>
          {phaseSchema.options.map((option) => (
            <option key={option} value={option}>
              {phaseLabels[option]}
            </option>
          ))}
        </select>
      </label>
      <label>
        <input
          type="checkbox"
          checked={filter.isStale}
          onChange={(event) => show("stale", event.target.checked ? "1" : "")}
        />{" "}
        Not done in the last 8 weeks
      </label>
    </div>
  );
}
