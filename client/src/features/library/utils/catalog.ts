import type { Catalog, CatalogWorkout, Phase } from "@forma/contracts";

export interface CatalogFilter {
  phase?: Phase;
  // Only workouts without a similar run in the last 8 weeks.
  isStale: boolean;
}

/** It fits the phase of the plan now, and nothing like it was done in the last 8 weeks. */
export const isUnused = ({ isRecent, phases }: CatalogWorkout, { phase }: Catalog) =>
  !isRecent && !!phase && phases.includes(phase);

/** The workouts that pass the filter, by type and in the order of the API. */
export function groupWorkouts(workouts: CatalogWorkout[], { phase, isStale }: CatalogFilter) {
  const groups = new Map<string, CatalogWorkout[]>();
  for (const workout of workouts) {
    if (phase && !workout.phases.includes(phase)) continue;
    if (isStale && workout.isRecent) continue;
    groups.set(workout.group, [...(groups.get(workout.group) ?? []), workout]);
  }
  return groups;
}
