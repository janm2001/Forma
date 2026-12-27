import {
  type Phase,
  type PlanOption,
  type PlanSettings,
  type Principle,
  phaseSchema,
  type WorkoutStep,
} from "@forma/contracts";
import { type PlanContext, planContext } from "../builder/plan-context";
import { nameWorkout, readWorkout } from "../paces/paces";
import { workoutLines } from "../principles/rules";
import { libraries } from "./library";
import type { Workout } from "./workout";
import { fartlek, hills, listed, threshold, titled, withWarmUp } from "./workout-parts";

interface KnownWorkout {
  workout: Workout;
  phases: Phase[];
  // Only for the library. A plan never uses it by itself.
  isExtra?: boolean;
  // The principle whose list has it.
  principle?: Pick<Principle, "key" | "title">;
}
export interface NamedWorkout {
  workout: Workout;
  title: string;
  group: Group;
  steps: WorkoutStep[];
  phases: Phase[];
  principles: Pick<Principle, "key" | "title">[];
  links: string[];
  // Only for workouts a plan never uses by itself.
  isExtra: boolean;
}

const order = [
  "Threshold",
  "Threshold plus",
  "Steady runs",
  "Race pace",
  "Close to race pace",
  "Faster than race pace",
  "Hills and fartlek",
] as const;
export type Group = (typeof order)[number];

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
  [400, [6.4, 8, 10]],
] as const;

function groupOf({ kind, training, text, title }: Workout): Group {
  if (kind === "workout" && training === "threshold") return "Threshold plus";
  if (title?.startsWith("Fartlek")) return "Hills and fartlek";
  if (training === "racePace") return "Race pace";
  if (training === "speed") return "Faster than race pace";
  if (training === "hills") return "Hills and fartlek";
  if (kind === "steady" && !text.includes("float")) return "Steady runs";
  return text.includes("@threshold") ? "Threshold" : "Close to race pace";
}

/** Hard workouts for the race of a plan, with the phases they are for. The same one can come twice. */
function workoutsFor({ program, decide, goal, toGoalPace }: PlanContext): KnownWorkout[] {
  const every = phaseSchema.options;
  const inPhase = (phase: Phase, workouts: Workout[]): KnownWorkout[] =>
    workouts.map((workout) => ({ workout, phases: [phase] }));
  const hillPhases = every.filter(
    (phase) => (decide.training("hills", phase)?.value ?? (phase === "specific" ? 0 : 1)) !== 0,
  );
  return [
    ...thresholds.flatMap(([repM, totals]) =>
      totals.map((km) => ({ workout: threshold(repM, km), phases: every })),
    ),
    ...inPhase(
      "supportive",
      program.thresholdPlus.map((workout) => ({ ...workout, training: "threshold" })),
    ),
    ...inPhase("specific", [
      ...program.racePace,
      ...(program.endurance ?? []),
      ...(program.speed ?? []),
    ]),
    // Lists that another principle outranks stay available here.
    ...decide.active.flatMap(({ rule, key, title }) =>
      rule.affects === "workouts"
        ? every.flatMap((phase) =>
            workoutLines(rule.phases[phase]).map((line) => ({
              workout: listed(
                // As in a plan, where the race specific phase uses the goal pace.
                rule.training === "racePace" || phase === "specific" ? toGoalPace(line) : line,
                rule.training,
              ),
              phases: [phase],
              principle: { key, title },
            })),
          )
        : [],
    ),
    ...inPhase("supportive", program.supportive.flat()),
    ...inPhase("specific", program.specific.flat()),
    ...inPhase("general", program.generalSteady ?? []),
    ...[8, 12, 16, 20].map((count) => ({ workout: hills(count), phases: hillPhases })),
    ...inPhase("general", [fartlek]),
    ...every.flatMap((phase) =>
      (libraries[goal.race]?.[phase] ?? []).map((workout) => ({
        workout,
        phases: [phase],
        isExtra: true,
      })),
    ),
  ];
}

/** Every workout for a race once, under the name a plan gives it. Coaches write the same one differently. */
export function namedWorkouts(context: PlanContext): NamedWorkout[] {
  const named = new Map<string, NamedWorkout>();
  for (const { workout, phases, principle, isExtra = false } of workoutsFor(context)) {
    if (!workout.text || workout.kind === "tuneUp") continue;
    const text = withWarmUp(workout.text);
    const steps = readWorkout(text, context.paces)?.definition.steps ?? [];
    const title = titled(workout, nameWorkout(text, steps));
    const known = named.get(title) ?? {
      workout: { ...workout, text },
      title,
      group: groupOf(workout),
      steps,
      phases: [],
      principles: [],
      links: [],
      isExtra,
    };
    named.set(title, {
      ...known,
      phases: phaseSchema.options.filter((p) => known.phases.includes(p) || phases.includes(p)),
      principles: principle
        ? [...known.principles.filter(({ key }) => key !== principle.key), principle]
        : known.principles,
      links: [...new Set([...known.links, ...(workout.link ? [workout.link] : [])])],
    });
  }
  return [...named.values()].sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group));
}

/** Workouts the athlete can choose when changing a day. */
export function planOptions(settings: PlanSettings, principles: Principle[]): PlanOption[] {
  const options = namedWorkouts(planContext(settings, principles)).map(
    ({ workout, group, title }) => ({ group, kind: workout.kind, title, text: workout.text }),
  );
  return [...options, easy(8), easy(10), easy(12), easy(16, "Long easy")];
}
