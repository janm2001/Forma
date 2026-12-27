import { bakken, davisEvents, marcus, rubio } from "../sources";
import { type Program, racePaceStep, type Workout } from "../workout";
import {
  block,
  faster,
  fasterHills,
  near,
  nextOf,
  slower,
  speed,
  steps,
  threshold,
  thresholdPlus,
  tuneUp,
} from "../workout-parts";

// Marius Bakken runs both parts close to 3K pace. Here the first part stays at threshold.
const plus3k = [
  thresholdPlus("5x1km @threshold", "4x300m @3k 90s jog", bakken),
  thresholdPlus("5x1km @threshold", "5x300m @3k 90s jog", bakken),
  thresholdPlus("5x1km @threshold", "6x300m @3k 90s jog", bakken),
] as const;
const endurances: Workout[] = [
  near("6x800m @95% goal 2min jog"),
  near("8x800m @95% goal 2min jog"),
];
const breakdown =
  "1x500m @1500m 3min jog after last, 1x300m @800m 3min jog after last, 1x200m @120% goal";
const speeds: Workout[] = [
  speed("6x500m @105% goal 150s jog"),
  {
    ...speed(
      `1x1km @goal 3min jog after last, ${breakdown} 3min jog after last, ${breakdown}`,
      marcus,
      "1 km + 2×(500, 300, 200 m)",
    ),
    note: "Jonathan Marcus starts with this one, before a second 1 km rep.",
  },
];

export const program3k: Program = {
  thresholdKm: 9,
  racePace: steps(rubio, [
    "12x300m @goal 60s jog",
    "6x600m @goal 105s jog",
    "5x800m @goal 150s jog",
    "4x1km @goal 3min jog",
  ]),
  endurance: endurances,
  speed: speeds,
  thresholdPlus: [
    ...plus3k,
    // Four days before a race, both parts close to 3K pace.
    thresholdPlus("4x1km @3k", "4x300m @3k 90s jog", bakken),
  ],
  supportive: [
    [slower("4x1200m @5k 2min jog"), faster("6x400m @1500m 3min jog"), threshold(1000, 6)],
    [slower("3x1600m @5k 150s jog"), fasterHills(20), plus3k[2]],
    [slower("5x1km @5k 2min jog"), faster("8x300m @1500m 2min jog"), threshold(2000, 6)],
    [slower("6x800m @5k 90s jog"), plus3k[1], fasterHills(20)],
    [
      slower("4x1600m @90% 3k 3min jog", davisEvents),
      faster("16x200m @110% 3k 2min jog", davisEvents),
      threshold(2000, 6),
    ],
    [slower("5x1km @10k 90s jog"), fasterHills(18), plus3k[0]],
  ],
  // The endurance session is further from the race than the speed one.
  specific: [
    [tuneUp("4x800m")],
    [racePaceStep, threshold(1000, 6)],
    [nextOf("speed", speeds), threshold(2000, 6)],
    [threshold(1000, 6), racePaceStep],
    [nextOf("endurance", endurances), threshold(2000, 7)],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("speed", speeds), threshold(2000, 7)],
    [racePaceStep, threshold(1000, 7)],
  ],
  blocks: {
    supportive: block("5x1km @threshold 60s jog", "10x200m @110% 3k 90s jog"),
    specific: block("5x600m @goal 150s jog", "10x200m @110% goal 90s jog"),
  },
};
