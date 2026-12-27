import { canova, davisEvents, toga } from "../sources";
import { type Program, racePaceStep, type Workout } from "../workout";
import {
  block,
  faster,
  fasterHills,
  inSets,
  near,
  nextOf,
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

const endurances: Workout[] = [
  {
    ...near("1x5km @95% goal"),
    note: "John Davis gives 4 to 6 km without a break, instead of 4×2 km.",
  },
  {
    ...near("4x2km @95% goal 3min jog"),
    note: "The race specific endurance workout in John Davis’s 5K table. He says most 5K runners do too little of it.",
  },
];
const speeds: Workout[] = [
  speed("10x500m @105% goal 75s jog"),
  {
    ...speed(
      inSets(2, 6, "500m @105% goal", "45s jog", "4min jog"),
      davisEvents,
      "2×(6×500 m) at 105%",
    ),
    note: "The race specific speed workout in John Davis’s 5K table, with 5 or 6 reps in each set.",
  },
];

export const program5k: Program = {
  thresholdKm: 10,
  racePace: steps(davisEvents, [
    "12x400m @goal 60s jog",
    "6x800m @goal 2min jog",
    "5x1km @goal 150s jog",
    "5x1200m @goal 3min jog",
    "3x1600m @goal 3min jog",
  ]),
  endurance: endurances,
  speed: speeds,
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
  // Race pace takes turns with work at 105% and 95%, as in John Davis’s 5K table.
  specific: [
    [tuneUp("4x1km")],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("speed", speeds), threshold(2000, 8)],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("endurance", endurances), threshold(2000, 8)],
    [racePaceStep, threshold(1000, 7)],
    [nextOf("speed", speeds), threshold(2000, 8)],
    [racePaceStep, threshold(1000, 7)],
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
