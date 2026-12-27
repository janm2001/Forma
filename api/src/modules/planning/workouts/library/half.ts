import { canova, davisEvents, davisHalf, outsideHalf, runnersConnectHalf } from "../sources";
import type { Library } from "../workout";
import { atRacePace, inSets, mixedSets, near, speed } from "../workout-parts";

const float = "1km float @85% goal";
const down = `1x3km @goal ${float} after last, 1x2km @goal ${float} after last, 1x1km @goal`;
export const libraryHalf: Library = {
  general: [
    {
      ...speed("12x300m @115% half 100m jog", davisEvents),
      note: "The general speed workout in John Davis’s half marathon table.",
    },
  ],
  supportive: [
    {
      kind: "steady",
      training: "longFastRun",
      title: "16 km from 91% to 97%",
      text: "1x4km @91% half, 1x4km @93% half, 1x4km @95% half, 1x4km @97% half",
      link: davisHalf,
      note: "One of John Davis’s runners used it to build toward 21 km at 95%. Each 4 km is a little faster.",
    },
    {
      ...speed(
        "8x2min @5k pace on 1min off, 8x1min @3k pace on 1min off",
        davisHalf,
        "Fartlek 8×2 min and 8×1 min",
      ),
      note: "One of John Davis’s runners did it on cross-country ground, by effort.",
    },
    {
      ...speed(
        `1x3km @105% half 3min jog after last, ${inSets(2, 6, "500m @109% half", "1min jog", "4min jog")}`,
        davisHalf,
        "3 km and 2×(6×500 m)",
      ),
      note: "John Davis gave it to a marathon runner who needed more speed.",
    },
  ],
  specific: [
    {
      ...atRacePace(`3x5km @99% goal ${float}`, canova),
      note: "Renato Canova’s longest reps for the half marathon. John Davis would use them only at the end of 12 weeks or more.",
    },
    {
      ...atRacePace("7x2km @101% goal 2min jog", canova),
      note: "Renato Canova’s example for a 59:47 runner. The jog makes it faster than the version with a float.",
    },
    {
      ...atRacePace(
        `${down} 4min jog after last, ${down}`,
        davisHalf,
        "2×(3-2-1 km) race pace with float",
      ),
      note: "The last big session of one of John Davis’s runners, 12 days before the race.",
    },
    {
      ...atRacePace("4x4km @98% goal 4min jog", davisHalf),
      note: "John Davis suggests it with 4 minutes of walking, so the pace can rise to race pace.",
    },
    {
      ...atRacePace("1x10km @goal", runnersConnectHalf),
      note: "Without a break. RunnersConnect uses it in the middle of the race specific weeks.",
    },
    {
      ...atRacePace(
        "3km WU, 12km easy, 1x6km @goal, 2km CD",
        outsideHalf,
        "12 km easy, then 6 km race pace",
      ),
      note: "Race pace on tired legs. Outside gives 21 to 29 km with the last 5 to 8 km at race pace.",
    },
    {
      ...near("6x1600m @102% goal 400m float @88% goal", davisHalf),
      note: "John Davis uses it as a step toward 1 km and 2 km reps with a float. It is hard in the heat.",
    },
    {
      ...speed(
        mixedSets(
          1,
          ["3km @103% goal", "2km @105% goal", "2km @105% goal", "1km @108% goal"],
          "4min jog",
          "",
        ),
        davisHalf,
        "3-2-2-1 km, each faster",
      ),
      note: "John Davis starts at 102–103% and ends at 107–108%.",
    },
    {
      ...speed("16x500m @105% goal 30s jog", davisHalf),
      note: "For runners with more endurance than speed. John Davis walks the 30 seconds.",
    },
  ],
};
