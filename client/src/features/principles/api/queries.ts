import type { JournalEntry, Principle, PrincipleEffectAnswer } from "@forma/contracts";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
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

/** What an edit would do to a new draft. Reads nothing without an edit. */
export function useEffectOf(key: string, body: string | null) {
  return useQuery<PrincipleEffectAnswer>({
    queryKey: ["principles", "effect", key, body],
    queryFn: ({ signal }) =>
      request(`/api/planning/principles/${key}/effect`, "preview", {
        method: "POST",
        body,
        signal,
      }),
    enabled: body !== null,
    placeholderData: keepPreviousData,
    // Other principles and the plan change the answer too.
    staleTime: 0,
    gcTime: 0,
    refetchInterval: false,
    refetchOnReconnect: false,
  });
}
