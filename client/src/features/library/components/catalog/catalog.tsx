import { phaseSchema, plannedRaceSchema } from "@forma/contracts";
import { useSearchParams } from "next/navigation";
import { LoadStatus } from "@/shared/components/feedback/load-status";
import { useCatalog } from "../../api/queries";
import { groupWorkouts } from "../../utils/catalog";
import shared from "../library.module.css";
import { CatalogFilters } from "./catalog-filters";
import { CatalogTable } from "./catalog-table";

/** Every workout the planner knows for a race. */
export function Catalog() {
  const params = useSearchParams();
  const race = plannedRaceSchema
    .optional()
    .catch(undefined)
    .parse(params.get("race") ?? undefined);
  const phase = phaseSchema
    .optional()
    .catch(undefined)
    .parse(params.get("phase") ?? undefined);
  const filter = { phase, isStale: params.get("stale") === "1" };
  const { data, error, refetch } = useCatalog(race);
  if (!data)
    return (
      <LoadStatus
        className={shared.empty}
        loading="Loading workouts…"
        error={error}
        onRetry={refetch}
      />
    );
  const groups = groupWorkouts(data.workouts, filter);
  return (
    <>
      <CatalogFilters race={data.race} filter={filter} />
      {groups.size > 0 ? (
        <CatalogTable key={data.race} groups={groups} catalog={data} />
      ) : (
        <p className={shared.empty}>
          {data.workouts.length
            ? "No workout fits these filters."
            : "Add a race time in Settings first."}
        </p>
      )}
    </>
  );
}
