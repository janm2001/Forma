import { canova, ingebrigtsen, rubio } from "../sources";
import { type Program, racePaceStep, type Workout } from "../workout";
import {
  block,
  faster,
  fasterHills,
  inSets,
  near,
  nextOf,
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
const endurances: Workout[] = [
  near("6x600m @95% goal 150s jog"),
  near("8x600m @95% goal 150s jog"),
];
const speeds: Workout[] = [
  speed("8x300m @105% goal 2min jog"),
  {
    ...speed(inSets(2, 5, "300m @105% goal", "45s jog", "4min jog"), canova, "2×(5×300 m) at 105%"),
    note: "Shortened. Renato Canova gives 2×(8×300 m) to a 3:30 runner.",
  },
];

export const program1500m: Program = {
  thresholdKm: 9,
  racePace: steps(rubio, [
    "12x200m @goal 75s jog",
    "8x300m @goal 105s jog",
    "6x400m @goal 150s jog",
    "4x600m @goal 210s jog",
    "3x800m @goal 270s jog",
  ]),
  endurance: endurances,
  speed: speeds,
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
  // The endurance session is further from the race than the speed one.
  specific: [
    [tuneUp("4x800m")],
    [racePaceStep, threshold(1000, 6)],
    [nextOf("speed", speeds), threshold(2000, 6)],
    [threshold(1000, 6), racePaceStep],
    [nextOf("endurance", endurances), threshold(2000, 6)],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("speed", speeds), threshold(2000, 7)],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("endurance", endurances), threshold(2000, 7)],
  ],
  blocks: {
    supportive: block("6x800m @90% 1500m 2min jog", "4x400m @105% 1500m 6min jog", canova),
    specific: block("6x600m @95% goal 150s jog", "10x200m @110% goal 2min jog"),
  },
};
