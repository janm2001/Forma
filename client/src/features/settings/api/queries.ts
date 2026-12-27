import type { Settings } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/shared/api/request";

const queryKey = ["settings"];

export function useSettings() {
  return useQuery<Settings>({
    queryKey,
    queryFn: ({ signal }) => request("/api/planning/settings", "refresh", { signal }),
    refetchInterval: false,
  });
}

/** Changes what every page knows about the settings. */
export function useSettingsCache() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey });
  return {
    refresh,
    set: (settings: Settings) => client.setQueryData(queryKey, settings),
    reload: async () => {
      await refresh();
      return client.getQueryData<Settings>(queryKey);
    },
  };
}
