import { useEffect, useRef } from "react";

/** On a phone the panel moves when another day opens, so the chosen day stays in view. */
export function useFollowDay(date?: string) {
  const follow = useRef(false);
  useEffect(() => {
    if (follow.current && date)
      document.getElementById(`day-${date}`)?.scrollIntoView({ block: "nearest" });
    follow.current = false;
  }, [date]);
  return () => {
    follow.current = true;
  };
}
