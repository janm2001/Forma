import type { JournalEntry } from "@forma/contracts";
import { useQuery } from "@tanstack/react-query";
import { request } from "@/shared/request";

/** Reads the journal once. A background refresh must never replace unsaved text. */
export function useJournal() {
  return useQuery<JournalEntry[]>({
    queryKey: ["principles"],
    queryFn: ({ signal }) => request("/api/planning/principles", "refresh", { signal }),
    refetchInterval: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    staleTime: 0,
    gcTime: 0,
  });
}
