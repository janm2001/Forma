import { davisHalf } from "../sources";
import { type Program, racePaceStep, type Workout } from "../workout";
import {
  block,
  hills,
  nextOf,
  pyramid,
  speed,
  steady,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

const speeds: Workout[] = [
  {
    ...speed("8x1km @105% goal 2min jog", davisHalf),
    note: "John Davis gives it to runners who are not ready for 5×2 km at this pace.",
  },
  {
    ...speed("5x2km @105% goal 3min jog", davisHalf),
    note: "John Davis’s main race specific speed workout for the half marathon. It is about 10K pace.",
  },
  speed("3x3km @10k 3min jog", davisHalf),
];

export const programHalf: Program = {
  thresholdKm: 15,
  racePace: steps(davisHalf, [
    "10x1km @goal 1km float @85% goal",
    "7x2km @goal 1km float @85% goal",
    "5x3km @goal 1km float @85% goal",
  ]),
  speed: speeds,
  generalSteady: [steady(18, "@85% half", davisHalf), steady(22, "@85% half", davisHalf)],
  // Adapted. The coaches read for this give no example for the half marathon.
  thresholdPlus: [thresholdPlus("8x1km @threshold", "6x400m @5k 90s jog")],
  // Speed at 105–110% next to endurance at 90%. Hills are in the earlier weeks of a long phase.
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
    [
      threshold(3000, 15),
      threshold(400, 10),
      speed(pyramid(3), davisHalf, "Fartlek 3×(4-3-2-1 min)"),
    ],
    [threshold(2000, 12), hills(20), steady(22, "@88% half", davisHalf)],
    [threshold(3000, 15), threshold(1000, 12), speed("10x600m @110% half 90s jog")],
    [threshold(2000, 12), hills(18), steady(20, "@85% half", davisHalf)],
  ],
  // Race pace comes first, then threshold reps, the long steady runs and one day of speed. The
  // runs grow to the hardest one three weeks before the race.
  specific: [
    [tuneUp("4x1200m")],
    [racePaceStep, threshold(1000, 8)],
    [threshold(5000, 15), nextOf("speed", speeds)],
    // It needs the recovery of a hard workout.
    [{ ...steady(20, "@95% goal", davisHalf), kind: "workout" }, threshold(2000, 10)],
    [racePaceStep, threshold(3000, 12)],
    [steady(16, "@91% goal", davisHalf), threshold(1000, 10)],
  ],
  blocks: {
    supportive: block("3x3km @threshold 90s jog", "8x400m @110% half 90s jog"),
    specific: block(
      "1x6km @90% goal 3min jog after last, 1x4km @101% goal",
      "1x6km @90% goal 3min jog after last, 4x1km @105% goal 2min jog",
    ),
  },
};
