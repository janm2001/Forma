"use client";

import {
  type ActivityDetail,
  type Catalog,
  type ImportRequest,
  type ImportStatus,
  isImporting,
  type Library,
  type LibraryRange,
  type PlannedRace,
  type RaceRuns,
  type RunsPage,
} from "@forma/contracts";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { request } from "@/shared/api/request";

/** The workouts of a period. With a variation only its own sessions. */
export function useLibrary(range: LibraryRange, variation?: string) {
  const query = new URLSearchParams({ range, ...(variation && { variation }) });
  return useQuery<Library>({
    queryKey: ["activities", "library", range, variation],
    queryFn: ({ signal }) => request(`/api/activities?${query}`, "refresh", { signal }),
  });
}
/** All imported runs, a page at a time. */
export function useRuns(year: string | undefined) {
  return useInfiniteQuery({
    queryKey: ["activities", "library", "runs", year],
    queryFn: ({ pageParam, signal }) => {
      const query = new URLSearchParams({
        ...(year && { year }),
        ...(pageParam && { after: pageParam }),
      });
      return request<RunsPage>(`/api/activities/runs?${query}`, "refresh", { signal });
    },
    initialPageParam: "",
    getNextPageParam: ({ next }) => next,
  });
}
export function useRaces() {
  return useQuery<RaceRuns>({
    queryKey: ["activities", "library", "races"],
    queryFn: ({ signal }) => request("/api/activities/races", "refresh", { signal }),
  });
}
/** Every workout for a race. Without a race it is the one of the current plan. */
export function useCatalog(race: PlannedRace | undefined) {
  return useQuery<Catalog>({
    queryKey: ["plans", "catalog", race],
    queryFn: ({ signal }) =>
      request(`/api/planning/catalog${race ? `?race=${race}` : ""}`, "refresh", { signal }),
  });
}
// Never refetch under an open editor. Saving returns the new revision.
export function useActivity(id: string) {
  return useQuery<ActivityDetail>({
    queryKey: ["activities", "detail", id],
    queryFn: ({ signal }) => request(`/api/activities/${id}`, "refresh", { signal }),
    staleTime: 0,
    gcTime: 0,
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
export function useRefreshLibrary() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["activities", "library"] });
}
/** The import runs in the API, so it goes on when this page is closed. */
export function useImport() {
  const client = useQueryClient();
  const queryKey = ["garmin", "import"];
  const status = useQuery<ImportStatus>({
    queryKey,
    queryFn: ({ signal }) => request("/api/garmin/import", "refresh", { signal }),
    refetchInterval: ({ state }) => (state.data && isImporting(state.data) ? 1500 : false),
    staleTime: 0,
  });
  const change = useMutation<ImportStatus, Error, ImportRequest | "stop">({
    mutationFn: (next) =>
      next === "stop"
        ? request("/api/garmin/stop", "stop", { method: "POST" })
        : request("/api/garmin/import", "import", {
            method: "POST",
            body: JSON.stringify(next),
          }),
    onSuccess: (data) => client.setQueryData(queryKey, data),
  });
  const running = !!status.data && isImporting(status.data);
  const wasRunning = useRef(false);
  useEffect(() => {
    // New runs change the library, the plan and the kilometres in Settings.
    if (wasRunning.current && !running)
      for (const key of ["activities", "plans", "settings"])
        void client.invalidateQueries({ queryKey: [key] });
    wasRunning.current = running;
  }, [running, client]);
  return { status: status.data, running, change };
}
