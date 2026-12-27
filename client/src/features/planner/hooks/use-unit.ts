import { useState } from "react";
import type { Unit } from "../utils/amounts";

const unitKey = "forma-planner-unit";

/** Kilometres or time. This browser remembers the choice. */
export function useUnit() {
  // Plans only load in the browser, so there is always a storage to read.
  const [unit, setUnit] = useState<Unit>(() =>
    window.localStorage.getItem(unitKey) === "min" ? "min" : "km",
  );
  function change(next: Unit) {
    window.localStorage.setItem(unitKey, next);
    setUnit(next);
  }
  return [unit, change] as const;
}
