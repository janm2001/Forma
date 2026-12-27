import { davisEvents, marcus, rubio } from "../sources";
import type { Library } from "../workout";
import { atRacePace, inSets, near, speed, steady } from "../workout-parts";

const breakdown =
  "1x500m @1500m 3min jog after last, 1x300m @800m 3min jog after last, 1x200m @120% goal";
export const library3k: Library = {
  general: [
    {
      ...speed("10x150m @115% 3k 2min jog", davisEvents),
      note: "John Davis uses 10 to 12 reps for general speed and walks the recovery.",
    },
  ],
  supportive: [
    {
      ...steady(5, "@90% 3k", davisEvents),
      note: "John Davis gives 4 to 6 km without a break as race supportive endurance.",
    },
    {
      ...atRacePace(
        inSets(3, 4, "300m @3k", "100m jog", "400m jog"),
        rubio,
        "3×(4×300 m) at 3K pace",
      ),
      note: "Joe Rubio starts 3K pace with this one, before the reps get longer.",
    },
    {
      ...near("10x200m @1500m 200m float @70% 1500m", rubio),
      note: "Joe Rubio runs 8 to 12 of these without a break and counts them as 3K training. The slow 200 m is about 10 seconds slower.",
    },
  ],
  specific: [
    {
      ...atRacePace(
        `2x1km @goal 3min jog after last, ${breakdown} 3min jog after last, 1x1km @goal 3min jog after last, ${breakdown}`,
        marcus,
        "1 km reps with 500, 300 and 200 m",
      ),
      note: "Eleanor Fulton ran it about a month before a 9:02 3K. Jonathan Marcus uses it every three weeks from nine weeks out.",
    },
    {
      ...atRacePace("10x400m @goal 200m jog", rubio),
      note: "Joe Rubio gives 8 to 12 reps every second week.",
    },
  ],
};
