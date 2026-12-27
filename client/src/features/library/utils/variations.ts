import { intentSchema, type Variation } from "@forma/contracts";

// Runs with reps have their own types. A race has none.
export const workoutIntents = intentSchema.exclude(["race"]).options;

// Non-breaking spaces keep labels such as 10 × 1 km on one line.
export const workoutList = ({ workouts }: Variation) =>
  workouts.map((label) => label.replaceAll(" ", "\u00a0")).join(" · ");

/** Workouts by type. Those without a type come last and need a review. */
export function groupVariations(variations: Variation[]) {
  const groups = new Map<string, Variation[]>();
  for (const intent of [...workoutIntents, null]) {
    const items = variations.filter((variation) => variation.intent === intent);
    if (items.length) groups.set(intent ?? "review", items);
  }
  return groups;
}
