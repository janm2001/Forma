import type { PreviewRequest, WorkoutPreview } from "@forma/contracts";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { request } from "@/shared/api/request";
import { useDebounced } from "@/shared/hooks/use-debounced";

const typingMs = 180;

/** Reads the workout from its text, once typing stops. The last preview stays until then. */
export function usePreview(input: PreviewRequest) {
  const body = JSON.stringify(input);
  const settled = useDebounced(body, typingMs);
  const { data, isError, isFetching, refetch } = useQuery<WorkoutPreview>({
    queryKey: ["workouts", "preview", settled],
    queryFn: ({ signal }) =>
      request("/api/workouts/preview", "preview", { method: "POST", body: settled, signal }),
    placeholderData: keepPreviousData,
    // The same text always gives the same workout.
    staleTime: Number.POSITIVE_INFINITY,
    refetchInterval: false,
    refetchOnReconnect: false,
  });
  return {
    data: isError ? undefined : data,
    pending: body !== settled || isFetching,
    retry: refetch,
  };
}
