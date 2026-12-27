import type { JournalEntry, Principle } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/shared/api/request";

const queryKey = ["principles"];

/** Reads the journal once. A background refresh must never replace unsaved text. */
export function useJournal() {
  return useQuery<JournalEntry[]>({
    queryKey,
    queryFn: ({ signal }) => request("/api/planning/principles", "refresh", { signal }),
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 0,
    gcTime: 0,
  });
}

/** Shows a saved principle at once. Its disagreements follow with the next read. */
export function useShowPrinciple() {
  const client = useQueryClient();
  return (principle: Principle) =>
    client.setQueryData<JournalEntry[]>(queryKey, (all = []) =>
      all.some(({ key }) => key === principle.key)
        ? all.map((entry) => (entry.key === principle.key ? { ...entry, ...principle } : entry))
        : [...all, { ...principle, disagreements: [] }],
    );
}
