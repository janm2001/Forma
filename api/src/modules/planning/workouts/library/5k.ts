import { canova, davisEvents, davisPeak, ritzenhein, rubio, runnersConnect5k } from "../sources";
import type { Library } from "../workout";
import { atRacePace, mixedSets, near, speed } from "../workout-parts";

export const library5k: Library = {
  general: [
    {
      ...speed("10x200m @115% 5k 2min jog", davisEvents),
      note: "John Davis uses 10 to 12 reps for general speed.",
    },
  ],
  specific: [
    {
      ...atRacePace("8x600m @goal 200m jog", runnersConnect5k),
      note: "The step between 12×400 m and 6×800 m on RunnersConnect. The recovery is a jog, never standing.",
    },
    {
      ...atRacePace(
        mixedSets(5, ["800m @goal", "200m @3k"], "", "400m jog"),
        rubio,
        "5×1 km race pace, last 200 m faster",
      ),
      note: "Joe Rubio gives 5 or 6 reps: 800 m at 5K pace, then 200 m at 3K pace without a stop.",
    },
    {
      ...atRacePace(
        mixedSets(1, ["3km @98% goal", "2km @98% goal", "1km @goal"], "5min jog", ""),
        canova,
        "3-2-1 km to race pace",
      ),
      note: "Renato Canova’s example for a 13:00 runner, with 5 to 6 minutes between reps.",
    },
    {
      ...atRacePace(
        mixedSets(4, ["1km @goal", "300m @115% goal"], "2min jog", "5min jog"),
        davisPeak,
        "4×(1 km race pace, 300 m fast)",
      ),
      note: "The last hard session of Renato Canova’s runners before the 2011 World Championships. They did 4 to 6 sets.",
    },
    {
      ...near(
        "1x3km @94% goal 5min jog after last, 1x2km @98% goal 5min jog after last, 6x400m @104% goal 1min jog",
        davisPeak,
        "3 km, 2 km and 6×400 m",
      ),
      note: "Shortened. Renato Canova’s 5K runners added another 6×400 m at 109% in the last month before the 2011 World Championships.",
    },
    {
      ...near(
        mixedSets(3, ["600m @10k", "400m @5k", "300m @3k", "200m @1500m"], "90s jog", "4min jog"),
        ritzenhein,
        "3×(600, 400, 300, 200 m)",
      ),
      note: "Dathan Ritzenhein runs it about 10 days before a race. Professionals do up to 5 sets.",
    },
    {
      ...near(
        mixedSets(3, ["1km @10k", "600m @5k", "400m @3k"], "150s jog", "5min jog"),
        ritzenhein,
        "3×(1 km, 600 m, 400 m)",
      ),
      note: "Dathan Ritzenhein runs 2 to 4 sets about 10 days before a race.",
    },
  ],
};
