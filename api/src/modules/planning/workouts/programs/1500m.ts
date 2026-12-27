import { canova, ingebrigtsen, rubio } from "../sources";
import { type Program, racePaceStep } from "../workout";
import {
  block,
  faster,
  fasterHills,
  near,
  slower,
  speed,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

const plus1500 = [
  thresholdPlus("10x400m @threshold", "6x200m @1500m 90s jog", ingebrigtsen),
  thresholdPlus("12x400m @threshold", "8x200m @1500m 90s jog", ingebrigtsen),
  thresholdPlus("12x400m @threshold", "10x200m @1500m 90s jog", ingebrigtsen),
] as const;
export const program1500m: Program = {
  thresholdKm: 9,
  racePace: steps(rubio, [
    "12x200m @goal 75s jog",
    "8x300m @goal 105s jog",
    "6x400m @goal 150s jog",
    "4x600m @goal 210s jog",
    "3x800m @goal 270s jog",
  ]),
  thresholdPlus: [
    ...plus1500,
    // As Jakob Ingebrigtsen ran it in 2024, with the first part at 5K effort.
    thresholdPlus("12x400m @5k", "10x200m @1500m 90s jog", ingebrigtsen),
  ],
  supportive: [
    [slower("4x1km @3k 150s jog"), faster("4x400m @800m 4min jog"), threshold(1000, 6)],
    [slower("5x800m @3k 2min jog"), fasterHills(20), plus1500[2]],
    [slower("3x1600m @5k 150s jog"), faster("6x300m @800m 3min jog"), threshold(2000, 6)],
    [slower("5x1km @5k 2min jog"), plus1500[1], fasterHills(20)],
    [slower("6x800m @5k 90s jog"), faster("8x200m @800m 2min jog"), threshold(2000, 6)],
    [slower("12x400m @5k 1min jog"), fasterHills(18), plus1500[0]],
  ],
  specific: [
    [tuneUp("4x800m")],
    [racePaceStep, threshold(1000, 6)],
    [near("8x600m @95% goal 150s jog"), threshold(2000, 6)],
    [threshold(1000, 6), racePaceStep],
    [speed("8x300m @105% goal 2min jog"), threshold(2000, 6)],
    [racePaceStep, threshold(1000, 7)],
    [racePaceStep, threshold(2000, 7)],
    [near("5x800m @95% goal 150s jog"), threshold(1000, 7)],
  ],
  blocks: {
    supportive: block("6x800m @90% 1500m 2min jog", "4x400m @105% 1500m 6min jog", canova),
    specific: block("6x600m @95% goal 150s jog", "10x200m @110% goal 2min jog"),
  },
};
