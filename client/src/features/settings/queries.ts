import type { Settings } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/shared/request";

export const queryKey = ["settings"];

export function useSettings() {
  return useQuery<Settings>({
    queryKey,
    queryFn: ({ signal }) => request("/api/planning/settings", "refresh", { signal }),
    refetchInterval: false,
  });
}
export function useRefreshSettings() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey });
}
