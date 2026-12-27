import type { Phase } from "@forma/contracts";
import { type Paces, resolveText } from "../paces/paces";
import type { Workout } from "./workout";
import { fartleks, thresholdReps } from "./workout-parts";

/** A workout of the plan in date order. */
interface Planned {
  workout: Workout;
  phase: Phase;
}

const isWarmUp = (part: string) => /\b(wu|warm|cd|cool)/i.test(part);
/**
 * The reps and paces of a workout, without its warm-up, recoveries and cool-down. Two workouts are
 * the same when these are the same. Past days have fixed paces, so symbolic ones are filled in.
 */
export function mainSet(text: string, paces: Paces) {
  const parts = resolveText(text, paces)
    .split(/[,\n]/)
    .filter((part) => !isWarmUp(part));
  const reps = parts.flatMap(
    (part) =>
      /\d+\s*[x×]\s*\d+(?:\.\d+)?\s*(?:km|min|m|s)\b(?:\s*@\s*\d+:\d\d(?:\/km)?)?/i.exec(
        part,
      )?.[0] ?? [],
  );
  return reps.join(" + ").replace(/\s+/g, "").toLowerCase();
}

const leastShare = 0.7;
const controlled = /^(\d+)x(\d+(?:\.\d+)?)(km|m) @threshold \d+s jog$/;
const repLengths = [300, 400, 500, 600, 800, 1000, 1200, 1600, 2000, 2500, 3000, 4000];

/** The same workout with fewer reps, or a shorter steady run, down to 70%. */
function* smaller(workout: Workout): Generator<Workout> {
  const { text, title } = workout;
  // Sets such as 2×(6×500 m) keep their shape.
  if (title?.includes("×(")) return;
  const [, , unit] = /^(\d+)x[\d.]+(km|m|min|s)\b/.exec(text) ?? [];
  // A steady run is one long rep.
  const steady = /^1x(\d+)km\b(?!.*,)/.exec(text);
  const count = Number((steady ?? /^(\d+)x/.exec(text))?.[1] ?? 0);
  if (!unit || count < 2) return;
  const step = Math.max(1, Math.round(count * 0.1));
  for (let next = count - step; next >= Math.max(2, count * leastShare); next -= step)
    yield {
      ...workout,
      text: steady ? text.replace(/^1x\d+/, `1x${next}`) : text.replace(/^\d+/, String(next)),
      title: title?.replace(/\d+(?=×\d)/, String(next)),
    };
}
/** Another rep length for about the same work, the closest first. Then with less of it, down to 70%. */
function otherReps(workout: Workout): Workout[] {
  if (workout.title?.startsWith("Fartlek")) return fartleks;
  const [, count, amount, unit] = controlled.exec(workout.text) ?? [];
  if (!count) return [];
  const repM = Number(amount) * (unit === "km" ? 1000 : 1);
  const totalM = Number(count) * repM;
  const options = repLengths.flatMap((otherM) => {
    const change = Math.abs(Math.log(otherM / repM));
    if (otherM === repM || change > 0.7) return [];
    const most = Math.round(totalM / otherM);
    return [most, most - 1, most - 2].flatMap((reps) => {
      const share = (reps * otherM) / totalM;
      if (reps < 2 || share < leastShare || share > 1.1) return [];
      // Close to the same kilometres matters more than close to the same rep length.
      return [{ otherM, reps, cost: change + 4 * Math.abs(1 - share) }];
    });
  });
  return options
    .sort((x, y) => x.cost - y.cost)
    .map(({ otherM, reps }) => ({ ...workout, text: thresholdReps(reps, otherM) }));
}

const shortReps = /\b(\d+)x400m @threshold/;
/** Past days have a fixed pace, but only threshold has this many reps. */
const keptReps = /\b(\d+)x400m\b/;
const usualReps = 20;
/** The first time with many 400 m reps has 20, so the athlete can get used to it. */
function startWithUsualReps(workouts: Workout[], kept: string[]) {
  const repsOf = (text: string) => Number(shortReps.exec(text)?.[1] ?? 0);
  let isUsed = kept.some((text) => Number(keptReps.exec(text)?.[1] ?? 0) >= usualReps);
  return workouts.map((workout) => {
    const { text, own } = workout;
    const reps = repsOf(text);
    const isTooMany = reps > usualReps && !isUsed && !own;
    isUsed ||= reps >= usualReps;
    return isTooMany
      ? { ...workout, text: text.replace(/\d+x400m/, `${usualReps}x400m`) }
      : workout;
  });
}

/**
 * Changes workouts that would come back unchanged. Toward the race specific phase they grow, so the
 * last one keeps its size. In that phase they get smaller, except the sessions that grow toward the race.
 * The kind of workout stays, and so does everything the athlete wrote.
 */
export function varyWorkouts(planned: Planned[], kept: string[], paces: Paces): Workout[] {
  const canChange = ({ kind, own }: Workout) => !own && kind !== "tuneUp" && kind !== "block";
  const keyOf = ({ text }: Workout) => mainSet(text, paces);
  const used = new Set(kept.map((text) => mainSet(text, paces)));
  for (const { workout } of planned) if (!canChange(workout)) used.add(keyOf(workout));

  const result = planned.map(({ workout }) => workout);
  const grows = ({ workout, phase }: Planned) =>
    phase !== "specific" || workout.strand !== undefined;
  const indexes = planned.map((_, i) => i);
  const order = [
    ...indexes.filter((i) => planned[i] && grows(planned[i])).reverse(),
    ...indexes.filter((i) => planned[i] && !grows(planned[i])),
  ];
  for (const i of order) {
    const workout = result[i];
    if (!workout?.text || !canChange(workout)) continue;
    const isNew = (option: Workout) => !used.has(keyOf(option));
    // Without a free size it stays as it is, and the check of the plan names it.
    const chosen = [workout, ...smaller(workout), ...otherReps(workout)].find(isNew) ?? workout;
    used.add(keyOf(chosen));
    result[i] = chosen;
  }
  return startWithUsualReps(result, kept);
}
