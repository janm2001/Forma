import type { DayKind, PlannedRace, Training } from "@forma/contracts";

/** One workout of the built-in lists. Percentages of @goal are for the race specific phase. */
export interface Workout {
  kind: DayKind;
  // Race pace, hills and so on, so that principles can leave it out or replace it.
  training?: Training;
  title?: string;
  text: string;
  link?: string;
  // The afternoon of a special block.
  afternoon?: string;
}
/** Filled with the next step toward the race. */
export const racePaceStep: Workout = { kind: "workout", training: "racePace", text: "" };

const davisEvents = "https://runningwritings.com/2023/12/percentage-based-training.html";
const davis10k = "https://runningwritings.com/2024/10/percentage-based-10k-training.html";
const davisHalf = "https://runningwritings.com/2025/07/sub-70-half-marathon-training.html";
const rubio = "https://img.runningwarehouse.com/pdf/middle_distance_guide.pdf";
const canova =
  "https://static1.squarespace.com/static/5ee7adf2d2607b6317b264a2/t/617b39fd2ab06110f223ae2d/1635465725741/The-Methods-of-Renato-Canova.pdf";

/** Adds the usual warm-up and cool-down when a workout has none. */
export const withWarmUp = (text: string, warmUpKm = 3) =>
  /\b(wu|warm)/i.test(text) ? text : `${warmUpKm}km WU, ${text}, 2km CD`;

/** Controlled threshold with a given rep length, close to a total distance. */
export function threshold(repM: number, totalKm: number): Workout {
  // More than 20 short reps add time on the track, not training.
  const total = (repM <= 400 ? Math.min(totalKm, 8) : totalKm) * 1000;
  const reps = Math.max(2, Math.floor(total / repM + 0.01));
  if (repM === 3000 && reps < 3) return threshold(2000, totalKm);
  const rest = repM >= 3000 ? 90 : repM >= 2000 ? 75 : repM >= 1000 ? 60 : 30;
  const length = repM >= 1000 ? `${repM / 1000}km` : `${repM}m`;
  return {
    kind: "threshold",
    training: "threshold",
    text: `${reps}x${length} @threshold ${rest}s jog`,
  };
}
const steady = (km: number, pace: string, link = davisEvents): Workout => ({
  kind: "steady",
  training: "longFastRun",
  text: `1x${km}km ${pace}`,
  link,
});
const speed = (text: string, link = davisEvents, title?: string): Workout => ({
  kind: "workout",
  training: "speed",
  text,
  link,
  title,
});
/** Work close to race pace that is not the main race pace workout. */
const near = (text: string, link = davisEvents, title?: string): Workout => ({
  kind: "workout",
  text,
  link,
  title,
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
const tuneUp = (text: string): Workout => ({
  kind: "tuneUp",
  title: "Tune-up",
  text: `${text} @threshold 60s jog after last, 4x200m @5k pace 1min jog`,
  link: davis10k,
});
const block = (morning: string, afternoon: string, link?: string): Workout => ({
  kind: "block",
  training: "specialBlock",
  title: "Special block",
  text: withWarmUp(morning),
  afternoon: withWarmUp(afternoon, 2),
  link,
});
/** Threshold reps that take the place of a long fast run. */
const longReps = (repM: number, totalKm: number): Workout => ({
  ...threshold(repM, totalKm),
  training: "longFastRun",
});
const ladder = (reps: [number, number][], pace: string) =>
  reps
    .map(([metres, restS], i) =>
      i === reps.length - 1
        ? `1x${metres}m ${pace}`
        : `1x${metres}m ${pace} ${restS}s jog after last`,
    )
    .join(", ");
const pyramid = (sets: number) =>
  Array.from({ length: sets }, () => [4, 3, 2, 1])
    .flat()
    .map((minutes, i, all) => {
      const work = `1x${minutes}min @${107 + (4 - minutes)}% half`;
      return i === all.length - 1 ? work : `${work} 1min float @85% half after last`;
    })
    .join(", ");

export interface Program {
  // The biggest controlled threshold workout, in kilometres.
  thresholdKm: number;
  // Race pace workouts, from the first to the last one before the race.
  racePace: { text: string; link: string }[];
  // The endurance day in the general phase, every third week.
  generalSteady?: [Workout, Workout];
  // One row per week, counted back from the race. The first row is the last week of the phase.
  supportive: Workout[][];
  specific: Workout[][];
  blocks: { supportive: Workout; specific: Workout };
}

const steps = (link: string, texts: string[]) => texts.map((text) => ({ text, link }));
const T = threshold;

export const programs: Record<PlannedRace, Program> = {
  "1500m": {
    thresholdKm: 9,
    racePace: steps(rubio, [
      "12x200m @goal 75s jog",
      "8x300m @goal 105s jog",
      "6x400m @goal 150s jog",
      "4x600m @goal 210s jog",
      "3x800m @goal 270s jog",
    ]),
    supportive: [
      [T(3000, 9), T(400, 8), racePaceStep],
      [T(2000, 8), T(1000, 8), speed("12x200m @110% 1500m 2min jog")],
      [T(3000, 9), T(400, 8), near("6x800m @90% 1500m 2min jog")],
      [T(2000, 8), T(1000, 8), hills(20)],
      [T(3000, 9), T(400, 8), near("5x1km @85% 1500m 2min jog")],
      [T(2000, 8), T(1000, 8), hills(18)],
    ],
    specific: [
      [tuneUp("4x800m")],
      [racePaceStep, T(1000, 6)],
      [near("8x600m @95% goal 150s jog"), T(2000, 6)],
      [T(1000, 6), racePaceStep],
      [speed("8x300m @105% goal 2min jog"), T(2000, 6)],
      [racePaceStep, T(1000, 7)],
      [racePaceStep, T(2000, 7)],
      [near("5x800m @95% goal 150s jog"), T(1000, 7)],
    ],
    blocks: {
      supportive: block("6x800m @90% 1500m 2min jog", "4x400m @105% 1500m 6min jog", canova),
      specific: block("5x600m @goal 3min jog", "10x200m @110% goal 2min jog"),
    },
  },
  "3k": {
    thresholdKm: 9,
    racePace: steps(rubio, [
      "12x300m @goal 60s jog",
      "6x600m @goal 105s jog",
      "5x800m @goal 150s jog",
      "4x1km @goal 3min jog",
    ]),
    supportive: [
      [T(2000, 8), T(400, 8), racePaceStep],
      [T(3000, 9), T(1000, 8), speed("16x200m @110% 3k 2min jog")],
      [T(2000, 8), T(400, 8), hills(20)],
      [T(3000, 9), T(1000, 8), near("4x1600m @90% 3k 3min jog")],
      [T(2000, 8), T(400, 8), hills(18)],
      [T(3000, 9), T(1000, 8), speed("12x200m @110% 3k 2min jog")],
    ],
    specific: [
      [tuneUp("4x800m")],
      [racePaceStep, T(1000, 6)],
      [speed("6x500m @105% goal 150s jog"), T(2000, 6)],
      [T(1000, 6), racePaceStep],
      [racePaceStep, T(2000, 7)],
      [near("8x800m @95% goal 2min jog"), T(1000, 7)],
    ],
    blocks: {
      supportive: block("5x1km @threshold 60s jog", "10x200m @110% 3k 90s jog"),
      specific: block("5x600m @goal 150s jog", "10x200m @110% goal 90s jog"),
    },
  },
  "5k": {
    thresholdKm: 10,
    racePace: steps(davisEvents, [
      "12x400m @goal 60s jog",
      "6x800m @goal 2min jog",
      "5x1km @goal 150s jog",
      "5x1200m @goal 3min jog",
      "3x1600m @goal 3min jog",
    ]),
    supportive: [
      [T(2000, 10), T(400, 8), racePaceStep],
      [steady(9, "@90% 5k"), T(1000, 8), speed("16x200m @110% 5k 90s jog")],
      [T(2000, 10), T(1000, 9), hills(20)],
      [steady(8, "@90% 5k"), T(400, 8), speed("12x300m @107% 5k 105s jog")],
      [T(2000, 10), T(1000, 9), hills(18)],
      [steady(12, "@85% 5k"), T(400, 8), speed("12x200m @110% 5k 90s jog")],
    ],
    specific: [
      [tuneUp("4x1km")],
      [racePaceStep, T(1000, 7)],
      [racePaceStep, T(2000, 8)],
      [racePaceStep, T(1000, 7)],
      [racePaceStep, T(2000, 8)],
      [speed("10x500m @105% goal 75s jog"), T(2000, 8)],
    ],
    blocks: {
      supportive: block("4x2km @threshold 75s jog", "10x300m @110% 5k 90s jog"),
      specific: block(
        "3x1600m @goal 4min jog",
        "4x200m @110% goal 45s jog after last, 1x200m @110% goal 4min jog after last, 5x200m @110% goal 45s jog",
        canova,
      ),
    },
  },
  "10k": {
    thresholdKm: 12,
    racePace: steps(davis10k, [
      "8x1km @goal 2min jog",
      "4x2km @goal 3min jog",
      "5x2km @goal 3min jog",
      "1x3km @goal 3min jog after last, 2x2km @goal 3min jog after last, 1x1km @goal",
    ]),
    generalSteady: [steady(14, "@85% 10k", davis10k), steady(16, "@85% 10k", davis10k)],
    supportive: [
      [T(2000, 10), T(400, 8), racePaceStep],
      [
        {
          kind: "threshold",
          training: "threshold",
          text: "7x1km @95% 10k 1km float @80% 10k",
          link: davis10k,
        },
        T(1000, 9),
        speed("10x500m @110% 10k 2min jog"),
      ],
      [longReps(3000, 15), T(400, 8), hills(20)],
      [
        steady(14, "@90% 10k", davis10k),
        T(1000, 12),
        speed(
          `${ladder(
            [
              [400, 120],
              [300, 120],
              [200, 240],
              [400, 120],
              [300, 120],
              [200, 0],
            ],
            "@110% 10k",
          )}`,
          davis10k,
          "2×(400, 300, 200 m) at 110%",
        ),
      ],
      [T(3000, 12), T(1000, 10), hills(18)],
      [steady(16, "@85% 10k", davis10k), T(2000, 10), speed("8x500m @110% 10k 2min jog")],
    ],
    // Every week keeps a big endurance day next to race pace or speed.
    specific: [
      [tuneUp("4x1200m")],
      [racePaceStep, longReps(2000, 8)],
      [
        speed("6x1km @105% goal 150s jog"),
        {
          kind: "steady",
          training: "longFastRun",
          text: "8x1km @95% goal 1km float @85% goal",
          link: davis10k,
        },
      ],
      [racePaceStep, longReps(3000, 12)],
      [racePaceStep, steady(15, "@90% goal", davis10k)],
      [speed("5x1km @105% goal 150s jog"), longReps(3000, 12)],
    ],
    blocks: {
      supportive: block(
        "1x8km @95% 10k",
        ladder(
          [
            [400, 120],
            [300, 120],
            [200, 240],
            [400, 120],
            [300, 120],
            [200, 0],
          ],
          "@110% 10k",
        ),
        davis10k,
      ),
      specific: block(
        "1x5km @88% goal 3min jog after last, 1x3km @102% goal",
        `1x5km @88% goal 3min jog after last, ${ladder(
          [
            [600, 120],
            [400, 90],
            [300, 90],
            [200, 0],
          ],
          "@110% goal",
        )}`,
        davis10k,
      ),
    },
  },
  half: {
    thresholdKm: 15,
    racePace: steps(davisHalf, [
      "10x1km @goal 1km float @85% goal",
      "7x2km @goal 1km float @85% goal",
      "5x3km @goal 1km float @85% goal",
    ]),
    supportive: [
      [T(3000, 12), T(1000, 10), racePaceStep],
      [
        {
          kind: "threshold",
          training: "threshold",
          text: "7x1km @half pace 1km float @85% half",
          link: davisHalf,
        },
        speed("8x800m @110% half 2min jog"),
        steady(24, "@90% half", davisHalf),
      ],
      [T(3000, 15), T(400, 8), hills(20)],
      [
        T(2000, 12),
        speed(pyramid(3), davisHalf, "Fartlek 3×(4-3-2-1 min)"),
        steady(22, "@88% half", davisHalf),
      ],
      [T(3000, 15), T(1000, 12), hills(18)],
      [T(2000, 12), speed("10x600m @110% half 90s jog"), steady(20, "@85% half", davisHalf)],
    ],
    specific: [
      [tuneUp("4x1200m")],
      [racePaceStep, T(1000, 9)],
      [T(3000, 9), steady(16, "@90% goal", davisHalf)],
      [
        speed("5x2km @105% goal 3min jog", davisHalf),
        { ...steady(20, "@95% goal", davisHalf), kind: "workout" },
      ],
      [racePaceStep, T(3000, 9)],
      [speed("6x1km @105% goal 2min jog", davisHalf), T(3000, 12)],
    ],
    blocks: {
      supportive: block("3x3km @threshold 90s jog", "8x400m @110% half 90s jog"),
      specific: block(
        "1x6km @90% goal 3min jog after last, 1x4km @101% goal",
        "1x6km @90% goal 3min jog after last, 4x1km @105% goal 2min jog",
      ),
    },
  },
};

/** Fewer reps or a shorter run for a smaller training load. Ladders keep their shape. */
export function resize(workout: Workout, share: number): Workout {
  if (share >= 1 || !workout.text || workout.kind === "tuneUp") return workout;
  const shrink = (text: string) => {
    const repeats = text.match(/\d+x/g) ?? [];
    return text.replace(/(\d+)x(\d+(?:\.\d+)?)(km|m|min)/g, (match, count, length, unit) => {
      if (Number(count) > 1 && repeats.length < 3)
        return `${Math.max(2, Math.round(Number(count) * share))}x${length}${unit}`;
      if (Number(count) === 1 && unit === "km" && Number(length) >= 5)
        return `1x${Math.max(3, Math.round(Number(length) * share))}${unit}`;
      return match;
    });
  };
  const text = shrink(workout.text);
  return {
    ...workout,
    text,
    afternoon: workout.afternoon && shrink(workout.afternoon),
    // Titles with a rep count follow the new count.
    title: workout.title?.replace(/(\d+)×(?=\d)/, () => `${/(\d+)x/.exec(text)?.[1]}×`),
  };
}
