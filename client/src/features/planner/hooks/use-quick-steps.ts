import type { Plan, PlanDay } from "@forma/contracts";
import { useEffect, useRef, useState } from "react";
import { editDay } from "../api/actions";
import type { PlanChange } from "../api/queries";

/** The text of a workout while it changes by single presses. Every change is saved right away. */
export function useQuickSteps(plan: Plan, part: PlanDay, change: PlanChange) {
  const { pending, run, revisionOf } = change;
  const [text, setText] = useState(part.text);
  const sent = useRef(part.text);
  const { localDate, part: number, kind } = part;
  useEffect(() => {
    // Presses during a save are saved together after it.
    if (pending || kind === "race" || text === sent.current) return;
    const before = sent.current;
    sent.current = text;
    const input = { revision: revisionOf(plan), localDate, part: number, kind, text };
    run(
      () => editDay(plan.id, input),
      undefined,
      () => {
        sent.current = before;
        setText(before);
      },
    );
  });
  return [text, setText] as const;
}
