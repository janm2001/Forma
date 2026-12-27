import { useMutation } from "@tanstack/react-query";
import { request } from "@/shared/api/request";

/** Asks Garmin whether the key works. It only runs when the athlete asks for it. */
export function useGarminCheck() {
  return useMutation<{ connected: true }>({
    mutationFn: () => request("/api/garmin/check", "check", { method: "POST" }),
  });
}
