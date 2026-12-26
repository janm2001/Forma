import type { ActivityDetail, ImportResult, Library, LibraryRange } from "@forma/contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

async function read<T>(url: string, action: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "X-Forma-Action": action },
    cache: "no-store",
  }).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (!response?.ok)
    throw new Error(body?.error ?? "Can’t reach the local API. Restart Forma and retry.");
  return body;
}

export function useLibrary(range: LibraryRange) {
  return useQuery<Library>({
    queryKey: ["activities", "library", range],
    queryFn: ({ signal }) => read(`/api/activities?range=${range}`, "refresh", { signal }),
  });
}
// Never refetch under an open editor. Saving returns the new revision.
export function useActivity(id: string) {
  return useQuery<ActivityDetail>({
    queryKey: ["activities", "detail", id],
    queryFn: ({ signal }) => read(`/api/activities/${id}`, "refresh", { signal }),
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
    mutationFn: () => read("/api/garmin/import", "import", { method: "POST" }),
    onSettled: refresh,
  });
}
export function useGarminCheck() {
  return useMutation<{ connected: true }>({
    mutationFn: () => read("/api/garmin/check", "check", { method: "POST" }),
  });
}
