import type { ActivityDetail, ImportResult, Library, LibraryRange } from "@forma/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/shared/request";

export function useLibrary(range: LibraryRange) {
  return useQuery<Library>({
    queryKey: ["activities", "library", range],
    queryFn: ({ signal }) => request(`/api/activities?range=${range}`, "refresh", { signal }),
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
export function useImport() {
  const refresh = useRefreshLibrary();
  return useMutation<ImportResult>({
    mutationKey: ["garmin", "import"],
    mutationFn: () => request("/api/garmin/import", "import", { method: "POST" }),
    onSettled: refresh,
  });
}
export function useGarminCheck() {
  return useMutation<{ connected: true }>({
    mutationFn: () => request("/api/garmin/check", "check", { method: "POST" }),
  });
}
