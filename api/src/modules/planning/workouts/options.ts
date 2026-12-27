import type { PlanOption, PlanSettings, Principle } from "@forma/contracts";
import { planContext } from "../builder/plan-context";
import { nameWorkout, readWorkout } from "../paces/paces";
import { workoutLines } from "../principles/rules";
import type { Workout } from "./workout";
import { fartlek, hills, listed, threshold, titled, withWarmUp } from "./workout-parts";

const easy = (km: number, name = "Easy"): PlanOption => ({
  group: "Easy",
  kind: "easy",
  title: `${name} ${km} km`,
  text: `${km}km easy`,
});
const thresholds = [
  [3000, [9, 12, 15]],
  [2000, [8, 10, 12]],
  [1000, [6, 8, 10, 12]],
  [400, [6.4, 8]],
] as const;

function groupOf({ kind, training, text, title }: Workout) {
  if (kind === "workout" && training === "threshold") return "Threshold plus";
  if (title?.startsWith("Fartlek")) return "Hills and fartlek";
  if (training === "racePace") return "Race pace";
  if (training === "speed") return "Faster than race pace";
  if (training === "hills") return "Hills and fartlek";
  if (kind === "steady" && !text.includes("float")) return "Steady runs";
  return text.includes("@threshold") ? "Threshold" : "Close to race pace";
}

/** Workouts the athlete can choose when changing a day. */
export function planOptions(settings: PlanSettings, principles: Principle[]): PlanOption[] {
  const { program, decide, paces, toGoalPace } = planContext(settings, principles);
  const workouts: Workout[] = [
    ...thresholds.flatMap(([repM, totals]) => totals.map((km) => threshold(repM, km))),
    ...program.thresholdPlus.map((workout): Workout => ({ ...workout, training: "threshold" })),
    ...program.racePace.map(
      ({ text }): Workout => ({ kind: "workout", training: "racePace", text }),
    ),
    // Lists that another principle outranks stay available here.
    ...decide.active.flatMap(({ rule }) =>
      rule.affects === "workouts"
        ? (["general", "supportive", "specific"] as const).flatMap((phase) =>
            workoutLines(rule.phases[phase]).map((line) =>
              listed(
                // As in a plan, where the race specific phase uses the goal pace.
                rule.training === "racePace" || phase === "specific" ? toGoalPace(line) : line,
                rule.training,
              ),
            ),
          )
        : [],
    ),
    ...program.supportive.flat(),
    ...program.specific.flat(),
    ...(program.generalSteady ?? []),
    ...[8, 12, 16, 20].map(hills),
    fartlek,
  ];
  const options = workouts.flatMap((workout): PlanOption[] => {
    if (!workout.text || workout.kind === "tuneUp") return [];
    const text = withWarmUp(workout.text);
    const steps = readWorkout(text, paces)?.definition.steps ?? [];
    const title = titled(workout, nameWorkout(text, steps));
    return [{ group: groupOf(workout), kind: workout.kind, title, text }];
  });
  const order = [
    "Threshold",
    "Threshold plus",
    "Steady runs",
    "Race pace",
    "Close to race pace",
    "Faster than race pace",
    "Hills and fartlek",
    "Easy",
  ];
  const all = [...options, easy(8), easy(10), easy(12), easy(16, "Long easy")];
  return (
    all
      // Coaches write the same workout in different words.
      .filter(({ title }, i) => all.findIndex((other) => other.title === title) === i)
      .sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group))
  );
}
