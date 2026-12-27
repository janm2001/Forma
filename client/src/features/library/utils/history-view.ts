import type { LibraryRange } from "@forma/contracts";
import type { Metric } from "./metrics";

/** What the history of a workout shows. It all lives in the address. */
export interface HistoryView {
  metric: Metric;
  range: LibraryRange;
  partials: boolean;
}

export function historyLink(variation: string, { metric, range, partials }: HistoryView) {
  const params = new URLSearchParams({ variation, metric });
  if (range === "recent") params.set("range", "recent");
  if (partials) params.set("partials", "1");
  return `/workouts?${params}`;
}
