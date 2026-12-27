import { davisHalf } from "../sources";
import { type Program, racePaceStep } from "../workout";
import {
  block,
  hills,
  pyramid,
  speed,
  steady,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

export const programHalf: Program = {
  thresholdKm: 15,
  racePace: steps(davisHalf, [
    "10x1km @goal 1km float @85% goal",
    "7x2km @goal 1km float @85% goal",
    "5x3km @goal 1km float @85% goal",
  ]),
  // Adapted. The coaches read for this give no example for the half marathon.
  thresholdPlus: [thresholdPlus("8x1km @threshold", "6x400m @5k 90s jog")],
  supportive: [
    [threshold(3000, 12), threshold(1000, 10), racePaceStep],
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
    [threshold(3000, 15), threshold(400, 8), hills(20)],
    [
      threshold(2000, 12),
      speed(pyramid(3), davisHalf, "Fartlek 3×(4-3-2-1 min)"),
      steady(22, "@88% half", davisHalf),
    ],
    [threshold(3000, 15), threshold(1000, 12), hills(18)],
    [threshold(2000, 12), speed("10x600m @110% half 90s jog"), steady(20, "@85% half", davisHalf)],
  ],
  specific: [
    [tuneUp("4x1200m")],
    [racePaceStep, threshold(1000, 9)],
    [threshold(3000, 9), steady(16, "@90% goal", davisHalf)],
    [
      speed("5x2km @105% goal 3min jog", davisHalf),
      { ...steady(20, "@95% goal", davisHalf), kind: "workout" },
    ],
    [racePaceStep, threshold(3000, 9)],
    [speed("6x1km @105% goal 2min jog", davisHalf), threshold(3000, 12)],
  ],
  blocks: {
    supportive: block("3x3km @threshold 90s jog", "8x400m @110% half 90s jog"),
    specific: block(
      "1x6km @90% goal 3min jog after last, 1x4km @101% goal",
      "1x6km @90% goal 3min jog after last, 4x1km @105% goal 2min jog",
    ),
  },
};
