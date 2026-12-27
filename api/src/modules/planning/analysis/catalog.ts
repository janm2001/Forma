import {
  type ActivitySummary,
  type CatalogWorkout,
  type Intent,
  type PaceRace,
  type Phase,
  paceRaceSchema,
} from "@forma/contracts";
import { daysBetween } from "../../../common/dates";
import { groupKey } from "../../activities/laps/groups";
import type { PlanContext } from "../builder/plan-context";
import { distanceOf, durationOf, resolveText } from "../paces/paces";
import { type Group, type NamedWorkout, namedWorkouts } from "../workouts/options";
import { nameOfSource } from "../workouts/sources";
import { mainWork } from "./completed";

/** Work from before this counts as unused. */
const recentDays = 56;

const purposes: Record<Group, string> = {
  Threshold: "Raises the pace you can hold for about an hour. You should feel able to do more.",
  "Threshold plus": "Controlled threshold first, then short fast reps on tired legs.",
  "Steady runs": "Builds the endurance to hold race pace for longer.",
  "Race pace": "Prepares you for the race itself. The reps grow toward the race.",
  "Close to race pace": "Supports race pace from the slower side.",
  "Faster than race pace": "Makes race pace feel easier.",
  "Hills and fartlek": "Builds strength and speed without a strict pace.",
};

/** What differs between races comes first. Threshold is almost the same for all of them. */
const order: Group[] = [
  "Race pace",
  "Close to race pace",
  "Faster than race pace",
  "Steady runs",
  "Threshold plus",
  "Threshold",
  "Hills and fartlek",
];

/** The types the athlete can give to a run at a race pace. Races up to 3K have no type of their own. */
const typesAt: Record<PaceRace, Intent[]> = {
  "800m": ["speed"],
  "1500m": ["speed"],
  "3k": ["speed"],
  "5k": ["5k", "speed"],
  "10k": ["10k"],
  half: ["half"],
};
function closestRace(paceSPerKm: number, { paces }: PlanContext) {
  const away = (race: PaceRace) => Math.abs(paces.current[race] - paceSPerKm);
  return paceRaceSchema.options.reduce((best, race) => (away(race) < away(best) ? race : best));
}

/** Whether a finished run is the same type of workout, with reps of similar length. */
function isLike({ workout, group, steps }: NamedWorkout, context: PlanContext) {
  const main = mainWork(steps);
  const types = (): Intent[] => {
    if (workout.training === "hills") return ["hills"];
    if (workout.title?.startsWith("Fartlek")) return ["fartlek"];
    if (workout.kind === "threshold" || group === "Threshold plus") return ["threshold"];
    // A long run without reps says too little about its effort, so only runs with a type count.
    if (group === "Steady runs") return ["threshold", "half", "marathon"];
    if (group === "Race pace") return typesAt[context.goal.race];
    return main?.paceSPerKm ? typesAt[closestRace(main.paceSPerKm, context)] : [];
  };
  const known = types();
  // Hills and fartlek are run by feel, so their rep length matters less.
  const isFree = known.includes("hills") || known.includes("fartlek");
  const length = main && groupKey([main.length]);
  return ({ intent, variationKey, leftOut, sets }: ActivitySummary) => {
    if (leftOut || !variationKey || !intent || !known.includes(intent)) return false;
    const lengths = sets.find((set) => set.main)?.repLengths ?? [];
    return isFree || groupKey(lengths) === length;
  };
}

/** Every workout for a race with its purpose, its source and the finished runs like it. */
export function catalogWorkouts(
  context: PlanContext,
  // Newest first.
  activities: ActivitySummary[],
  today: string,
): CatalogWorkout[] {
  const { paces } = context;
  const workouts = namedWorkouts(context).sort(
    (a, b) => order.indexOf(a.group) - order.indexOf(b.group),
  );
  return workouts.map((named) => {
    const { workout, title, group, steps, phases, principles, links } = named;
    const sessions = activities.filter(isLike(named, context));
    const [latest] = sessions;
    return {
      title,
      group,
      kind: workout.kind,
      phases,
      resolvedText: resolveText(workout.text, paces),
      distanceM: distanceOf(steps, paces),
      durationS: durationOf(steps, paces),
      purpose: purposes[group],
      note: workout.note ?? null,
      sources: [
        ...principles.map(({ key, title: name }) => ({ name, href: `/principles?item=${key}` })),
        ...links.map((href) => ({ name: nameOfSource(href), href })),
      ],
      done: latest?.variationKey
        ? {
            sessions: sessions.length,
            lastDate: latest.localDate,
            paceSPerKm: latest.sets.find(({ main }) => main)?.work.paceSPerKm ?? null,
            variationKey: latest.variationKey,
          }
        : null,
      isRecent: !!latest && daysBetween(latest.localDate, today) < recentDays,
    };
  });
}

/** The phase of a plan on a day. Before the plan starts it is the first one. */
export function phaseOn(days: { localDate: string; phase: Phase }[], today: string): Phase | null {
  const [first] = days;
  if (first && today < first.localDate) return first.phase;
  return days.find(({ localDate }) => localDate === today)?.phase ?? null;
}
