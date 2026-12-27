import type { Training } from "@forma/contracts";
import { davis10k, davisEvents, rubio } from "./sources";
import type { Strand, Workout } from "./workout";

/** Adds the usual warm-up and cool-down when a workout has none. */
export const withWarmUp = (text: string, warmUpKm = 3) =>
  /\b(wu|warm)/i.test(text) ? text : `${warmUpKm}km WU, ${text}, 2km CD`;

/** Threshold reps with the usual jog for their length. */
export function thresholdReps(reps: number, repM: number) {
  const rest = repM >= 3000 ? 90 : repM >= 2000 ? 75 : repM >= 1000 ? 60 : repM > 500 ? 45 : 30;
  const length = repM >= 2000 || repM === 1000 ? `${repM / 1000}km` : `${repM}m`;
  return `${reps}x${length} @threshold ${rest}s jog`;
}
/** Controlled threshold with a given rep length, close to a total distance. */
export function threshold(repM: number, totalKm: number): Workout {
  // More than 25 short reps add time on the track, not training.
  const total = (repM <= 400 ? Math.min(totalKm, 10) : totalKm) * 1000;
  const reps = Math.max(2, Math.floor(total / repM + 0.01));
  if (repM === 3000 && reps < 3) return threshold(2000, totalKm);
  return {
    kind: "threshold",
    training: "threshold",
    text: thresholdReps(reps, repM),
  };
}
export const steady = (km: number, pace: string, link = davisEvents): Workout => ({
  kind: "steady",
  training: "longFastRun",
  text: `1x${km}km ${pace}`,
  link,
});
export const speed = (text: string, link = davisEvents, title?: string): Workout => ({
  kind: "workout",
  training: "speed",
  text,
  link,
  title,
});
/** Work close to race pace that is not the main race pace workout. */
export const near = (text: string, link = davisEvents, title?: string): Workout => ({
  kind: "workout",
  text,
  link,
  title,
});
/** Speed and endurance grow apart in the race supportive phase, as Canova and Davis train them. */
export const slower = (text: string, link = rubio): Workout => ({
  ...near(text, link),
  side: "slower",
});
export const faster = (text: string, link = rubio): Workout => ({
  ...speed(text, link),
  side: "faster",
});
export const steadySide = (km: number, pace: string): Workout => ({
  ...steady(km, pace),
  side: "slower",
});
export const fasterHills = (count: number): Workout => ({ ...hills(count), side: "faster" });
/**
 * Short fast reps after threshold. It is the threshold day of a week, but it needs the recovery of
 * a hard workout.
 */
export const thresholdPlus = (work: string, fast: string, link?: string): Workout => ({
  kind: "workout",
  training: "threshold",
  text: `${work} 60s jog after last, ${fast}`,
  link,
});
export const hills = (count: number): Workout => ({
  kind: "workout",
  training: "hills",
  text: `${count}x200m 90s jog`,
});
/** One line of a list from the journal. */
export const listed = (text: string, training: Training): Workout => ({
  kind: /@\s*threshold/i.test(text)
    ? "threshold"
    : training === "longFastRun"
      ? "steady"
      : "workout",
  training,
  text,
  own: true,
});
/** What the workout is called in the plan. */
export const titled = ({ title, training }: Workout, name: string) =>
  title ?? (training === "hills" ? `Hills ${name}` : name);
export const fartlek: Workout = {
  kind: "workout",
  title: "Fartlek 10×2 min",
  text: "10x2min @5k pace on 1min off",
  link: davis10k,
};
/** The same 20 minutes in other parts, for plans with many fartleks. */
export const fartleks: Workout[] = [
  { ...fartlek, title: "Fartlek 7×3 min", text: "7x3min @5k pace on 90s off", link: undefined },
  { ...fartlek, title: "Fartlek 20×1 min", text: "20x1min @3k pace on 1min off", link: undefined },
  { ...fartlek, title: "Fartlek 5×4 min", text: "5x4min @5k pace on 2min off", link: undefined },
];
export const tuneUp = (text: string): Workout => ({
  kind: "tuneUp",
  title: "Tune-up",
  text: `${text} @threshold 60s jog after last, 4x200m @5k pace 1min jog`,
  link: davis10k,
});
export const block = (morning: string, afternoon: string, link?: string): Workout => ({
  kind: "block",
  training: "specialBlock",
  title: "Special block",
  text: withWarmUp(morning),
  afternoon: withWarmUp(afternoon, 2),
  link,
});
/** Threshold reps that take the place of a long fast run. */
export const longReps = (repM: number, totalKm: number): Workout => ({
  ...threshold(repM, totalKm),
  training: "longFastRun",
});
/** John Davis runs ladders at 110–115%. The shorter the rep, the faster: 600 m at 110%, 200 m at 115%. */
const ladderPercent = (metres: number) =>
  Math.min(115, Math.max(110, Math.floor(110 + (600 - metres) / 80)));
export const ladder = (reps: [number, number][], base: "10k" | "goal") =>
  reps
    .map(([metres, restS], i) => {
      const rep = `1x${metres}m @${ladderPercent(metres)}% ${base}`;
      return i === reps.length - 1 ? rep : `${rep} ${restS}s jog after last`;
    })
    .join(", ");
export const pyramid = (sets: number) =>
  Array.from({ length: sets }, () => [4, 3, 2, 1])
    .flat()
    .map((minutes, i, all) => {
      const work = `1x${minutes}min @${107 + (4 - minutes)}% half`;
      return i === all.length - 1 ? work : `${work} 1min float @85% half after last`;
    })
    .join(", ");

/** Sets such as 2×(5×300 m): a short recovery between reps and a long one between sets. */
export const inSets = (sets: number, reps: number, rep: string, between: string, rest: string) =>
  Array.from({ length: sets }, (_, i) => {
    const last = i === sets - 1 ? `1x${rep}` : `1x${rep} ${rest} after last`;
    return `${reps - 1}x${rep} ${between} after last, ${last}`;
  }).join(", ");
/** One set of different reps, repeated. Without a recovery between them the reps run on. */
export const mixedSets = (sets: number, reps: string[], between: string, rest: string) =>
  Array.from({ length: sets }, (_, set) =>
    reps.map((rep, i) => {
      if (i < reps.length - 1) return between ? `1x${rep} ${between} after last` : `1x${rep}`;
      return set < sets - 1 ? `1x${rep} ${rest} after last` : `1x${rep}`;
    }),
  )
    .flat()
    .join(", ");
export const atRacePace = (text: string, link: string, title?: string): Workout => ({
  kind: "workout",
  training: "racePace",
  text,
  link,
  title,
});
/** Race pace workouts with one source, from the first to the last. */
export const steps = (link: string, texts: string[]) => texts.map((text) => atRacePace(text, link));
/** The place of a session in a week. Its last one stands in until the dates are known. */
export const nextOf = (strand: Strand, workouts: Workout[]): Workout => ({
  kind: "workout",
  text: "",
  ...workouts.at(-1),
  strand,
});
