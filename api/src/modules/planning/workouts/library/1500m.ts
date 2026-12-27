import { canova, davisEvents, rubio } from "../sources";
import type { Library } from "../workout";
import { atRacePace, inSets, mixedSets, near, speed } from "../workout-parts";

export const library1500m: Library = {
  general: [
    {
      ...near("6x1km @85% 1500m 2min jog", davisEvents),
      note: "John Davis gives 5 to 7 reps. The pace is usually between 5K and 10K pace.",
    },
    {
      ...speed("8x120m @115% 1500m 3min jog", davisEvents),
      note: "John Davis uses 8 to 10 reps for general speed. Rest as long as you need to stay relaxed.",
    },
  ],
  supportive: [
    {
      ...near("6x800m @90% 1500m 150s jog", davisEvents),
      note: "The race supportive endurance workout in John Davis’s 1500 m table.",
    },
    {
      ...near("10x200m @1500m 200m float @70% 1500m", rubio),
      note: "Joe Rubio runs 8 to 12 of these without a break: 200 m at race pace, then 200 m about 10 seconds slower.",
    },
    {
      ...speed(
        [
          `${inSets(1, 3, "300m @3k", "100m jog", "")} 5min jog after last`,
          `${inSets(1, 3, "300m @1500m", "100m jog", "")} 5min jog after last`,
          inSets(1, 3, "300m @105% 1500m", "100m jog", ""),
        ].join(", "),
        rubio,
        "3×(3×300 m), each set faster",
      ),
      note: "Joe Rubio’s change of pace workout. The sets go from 3K pace to 1500 m pace and then faster.",
    },
    {
      ...speed("12x200m @110% 1500m 2min jog", davisEvents),
      note: "The race supportive speed workout in John Davis’s 1500 m table. He walks the recovery.",
    },
  ],
  specific: [
    {
      ...atRacePace(
        inSets(4, 2, "400m @goal", "30s jog", "4min jog"),
        rubio,
        "4×(2×400 m) race pace",
      ),
      note: "Joe Rubio’s next step after 8×400 m: the same metres, but each pair is close to an 800 m rep.",
    },
    {
      ...near(
        mixedSets(1, ["2km @95% goal", "1km @99% goal", "600m @goal"], "6min jog", ""),
        canova,
        "2 km, 1 km and 600 m to race pace",
      ),
      note: "Renato Canova’s example for a 3:30 runner. Very hard, so only when shorter reps went well.",
    },
    {
      ...atRacePace("3x1km @goal 7min jog", canova),
      note: "The hardest one here. Renato Canova gives it to a 3:30 runner with 6 to 8 minutes between reps.",
    },
    {
      ...atRacePace("4x400m @goal 400m jog", rubio),
      note: "Joe Rubio uses it in the racing season to stay sharp. It is short on purpose.",
    },
  ],
};
