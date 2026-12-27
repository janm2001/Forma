import type { PlanDay } from "@forma/contracts";

/** A part of a workout that can grow or shrink with one press. */
interface Step {
  id: number;
  name: string;
  label: string;
  // The whole workout with one rep or one kilometre more or less.
  less?: string;
  more?: string;
}

/** Finds the reps and kilometres to adjust. Ladders with many parts have none. */
export function stepsOf({ kind, text }: Pick<PlanDay, "kind" | "text">): Step[] {
  const found = [
    ...text.matchAll(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(km|min|m|s)\b|(\d+)\s*km(?=\s+easy)/gi),
  ];
  const put = (match: RegExpExecArray, at: number, before: string, value: number) =>
    text.slice(0, match.index + at) + value + text.slice(match.index + at + before.length);
  const steps = found.flatMap((match, id): Step[] => {
    const [whole, reps, length = "", unit = "km", easyKm] = match;
    // One long run changes by a kilometre, and everything else by a rep.
    const single = reps === "1";
    const value = single || easyKm ? (easyKm ?? length) : (reps ?? "");
    if (single && unit !== "km") return [];
    const at = single ? whole.indexOf(length, whole.search(/[x×]/i)) : 0;
    const [least, most] = single || easyKm ? [3, 45] : [2, 40];
    const count = Number(value);
    return [
      {
        id,
        name: single || easyKm ? "kilometre" : "rep",
        label: single || easyKm ? `${value} km` : `${reps} × ${length} ${unit}`,
        less: count > least ? put(match, at, value, count - 1) : undefined,
        more: count < most ? put(match, at, value, count + 1) : undefined,
      },
    ];
  });
  if (kind === "easy") return steps.slice(0, 1);
  return found.length > 2 ? [] : steps;
}
