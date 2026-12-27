import { canova, davisEvents, toga } from "../sources";
import { type Program, racePaceStep } from "../workout";
import {
  block,
  faster,
  fasterHills,
  speed,
  steadySide,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

const plus5k = [
  thresholdPlus("6x1km @threshold", "4x200m @1500m 90s jog", toga),
  thresholdPlus("6x1km @threshold", "6x200m @1500m 90s jog", toga),
  thresholdPlus("6x1km @threshold", "8x200m @1500m 90s jog", toga),
] as const;

export const program5k: Program = {
  thresholdKm: 10,
  racePace: steps(davisEvents, [
    "12x400m @goal 60s jog",
    "6x800m @goal 2min jog",
    "5x1km @goal 150s jog",
    "5x1200m @goal 3min jog",
    "3x1600m @goal 3min jog",
  ]),
  thresholdPlus: [...plus5k],
  supportive: [
    [steadySide(10, "@90% 5k"), faster("10x400m @3k 90s jog"), threshold(1000, 8)],
    [steadySide(14, "@85% 5k"), fasterHills(20), plus5k[2]],
    [
      steadySide(9, "@90% 5k"),
      faster("12x300m @107% 5k 105s jog", davisEvents),
      threshold(2000, 8),
    ],
    [steadySide(8, "@90% 5k"), plus5k[1], fasterHills(20)],
    [steadySide(7, "@90% 5k"), faster("16x200m @110% 5k 90s jog", davisEvents), threshold(2000, 8)],
    [steadySide(12, "@85% 5k"), fasterHills(18), plus5k[0]],
  ],
  specific: [
    [tuneUp("4x1km")],
    [racePaceStep, threshold(1000, 7)],
    [racePaceStep, threshold(2000, 8)],
    [racePaceStep, threshold(1000, 7)],
    [racePaceStep, threshold(2000, 8)],
    [speed("10x500m @105% goal 75s jog"), threshold(2000, 8)],
  ],
  blocks: {
    supportive: block("4x2km @threshold 75s jog", "10x300m @110% 5k 90s jog"),
    specific: block(
      "3x1600m @goal 4min jog",
      "4x200m @110% goal 45s jog after last, 1x200m @110% goal 4min jog after last, 5x200m @110% goal 45s jog",
      canova,
    ),
  },
};
