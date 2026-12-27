import type { Fitness, IntervalsSnapshot, Overview } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext } from "react";
import { type IntervalsFailure, intervalsErrors } from "../utils/intervals-errors";
import { useTrainingDate } from "./use-training-date";

interface Sections {
  today: Extract<IntervalsSnapshot, { status: "connected" }>;
  overview: Overview;
  fitness: Fitness;
}
class SyncError extends Error {
  constructor(readonly status: IntervalsFailure) {
    super(intervalsErrors[status]);
  }
}
function useSection<K extends keyof Sections>(section: K, date: string) {
  return useQuery<Sections[K], SyncError>({
    queryKey: ["intervals", section, date],
    enabled: !!date,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/sync/${section}`, {
        headers: { "X-Forma-Action": "refresh" },
        signal,
        cache: "no-store",
      }).catch(() => null);
      if (!response?.ok) throw new SyncError("offline");
      const data: (Sections[K] & { status: "connected" }) | { status: IntervalsFailure } =
        await response.json();
      if (data.status !== "connected") throw new SyncError(data.status);
      if (data.localDate !== date) throw new SyncError("unavailable");
      return data;
    },
  });
}

/** Everything Forma reads from Intervals.icu for today. */
export function useLiveData() {
  const date = useTrainingDate();
  const client = useQueryClient();
  const today = useSection("today", date);
  const overview = useSection("overview", date);
  const fitness = useSection("fitness", date);
  const refresh = () => client.invalidateQueries({ queryKey: ["intervals"] });
  return { date, today, overview, fitness, refresh };
}

/** Shared by every page, so opening another page never reads the same data again. */
export const SyncContext = createContext<ReturnType<typeof useLiveData> | null>(null);
export function useSync() {
  const sync = useContext(SyncContext);
  if (!sync) throw new Error("Missing sync provider");
  return sync;
}
