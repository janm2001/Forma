import type { Blocks } from "@forma/contracts";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { request } from "@/shared/api/request";

// The numbers come from the runs, so a changed or a new run reads the blocks again too.
const queryKey = ["activities", "library", "blocks"];

export function useBlocks() {
  return useQuery<Blocks>({
    queryKey,
    queryFn: ({ signal }) => request("/api/reviews/blocks", "refresh", { signal }),
  });
}

/** Changes what the page knows about the blocks. */
export function useBlocksCache() {
  const client = useQueryClient();
  const refresh = () => client.invalidateQueries({ queryKey });
  return {
    refresh,
    set: (blocks: Blocks) => client.setQueryData(queryKey, blocks),
    reload: async () => {
      await refresh();
      return client.getQueryData<Blocks>(queryKey);
    },
  };
}
