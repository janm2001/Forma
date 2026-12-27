import { davis10k, mixed } from "../sources";
import { type Program, racePaceStep } from "../workout";
import {
  block,
  hills,
  ladder,
  longReps,
  speed,
  steady,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

/** John Davis ends 2 km close to threshold with faster and faster reps. */
const davisPlus10k = speed(
  `1x2km @96% 10k 4min jog after last, ${ladder(
    [
      [600, 150],
      [400, 150],
      [300, 150],
      [200, 270],
      [600, 150],
      [400, 150],
      [300, 150],
      [200, 0],
    ],
    "10k",
  )}`,
  davis10k,
  "2 km + 2×(600, 400, 300, 200 m)",
);

/** The last rep of a set has the long recovery. */
const sets5k = speed(
  "5x500m @105% 10k 60s jog after last, 1x500m @105% 10k 4min jog after last, 6x500m @105% 10k 60s jog",
  davis10k,
  "2×(6×500 m) at 105%",
);

export const program10k: Program = {
  thresholdKm: 12,
  racePace: steps(davis10k, [
    "8x1km @goal 2min jog",
    "4x2km @goal 3min jog",
    "5x2km @goal 3min jog",
    "1x3km @goal 3min jog after last, 2x2km @goal 3min jog after last, 1x1km @goal",
  ]),
  generalSteady: [steady(14, "@85% 10k", davis10k), steady(16, "@85% 10k", davis10k)],
  thresholdPlus: [
    davisPlus10k,
    thresholdPlus("6x1km @threshold", "4x300m @5k 90s jog", mixed),
    thresholdPlus("4x1600m @threshold", "4x200m @1500m 90s jog", mixed),
  ],
  supportive: [
    [threshold(2000, 10), threshold(400, 8), racePaceStep],
    [
      {
        kind: "threshold",
        training: "threshold",
        text: "7x1km @95% 10k 1km float @80% 10k",
        link: davis10k,
      },
      threshold(1000, 9),
      speed("10x500m @110% 10k 2min jog"),
    ],
    [longReps(3000, 15), threshold(400, 8), hills(20)],
    [steady(14, "@90% 10k", davis10k), threshold(1000, 12), sets5k],
    [threshold(3000, 12), threshold(1000, 10), hills(18)],
    [steady(16, "@85% 10k", davis10k), threshold(2000, 10), speed("8x500m @110% 10k 2min jog")],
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
        "10k",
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
        "goal",
      )}`,
      davis10k,
    ),
  },
};
