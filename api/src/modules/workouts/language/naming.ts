import type { WorkoutStep } from "@forma/contracts";

const specific = new Map([
  ["5k", "5K Specific"],
  ["10k", "10K Specific"],
  ["half", "Half Marathon Specific"],
  ["marathon", "Marathon Specific"],
  ["threshold", "Threshold Intervals"],
]);

export function suggestName(steps: WorkoutStep[]) {
  const groups = steps.filter((step) => step.role === "repeat");
  if (!groups.length) {
    const easy = steps.flatMap((step) => (step.role === "easy" ? [step.duration] : []));
    const seconds = easy.reduce(
      (sum, duration) => sum + ("durationS" in duration ? duration.durationS : 0),
      0,
    );
    if (!easy.length) return "Run";
    return seconds >= 90 * 60 ? "Long Run" : "Easy Run";
  }
  const intents = new Set(
    groups.flatMap(({ work }) =>
      work.target && specific.has(work.target.key) ? [work.target.key] : [],
    ),
  );
  if (intents.size > 1) return "Intervals";
  const [intent] = intents;
  const short = ({ work, recovery, count }: (typeof groups)[number], metres: number) =>
    count > 1 &&
    !!recovery &&
    !work.target &&
    "distanceM" in work.duration &&
    work.duration.distanceM <= metres;
  if (intent === "threshold" && groups.some((group) => short(group, 400))) {
    return "Threshold + Speed";
  }
  if (intent) return specific.get(intent) ?? "Intervals";
  if (groups.every((group) => group.recovery?.kind === "off")) return "Fartlek";
  if (groups.every((group) => short(group, 100))) return "Strides";
  if (groups.every((group) => short(group, 400))) return "Short Intervals";
  return "Intervals";
}
