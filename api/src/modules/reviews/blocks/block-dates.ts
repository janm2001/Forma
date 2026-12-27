import { monday, offset } from "../../../common/dates";

/** John Davis plans 16 weeks for a block, with the week of the race. */
const usualWeeks = 16;

/** A block starts after the race of the one before it, but at most 16 weeks before its own race. */
export function usualStart(raceOn: string, earlierRaces: string[]) {
  const earliest = offset(monday(raceOn), -7 * (usualWeeks - 1));
  const before = earlierRaces
    .filter((date) => date < raceOn)
    .sort()
    .at(-1);
  // The next Monday, unless both races are in the same week.
  const afterRace = before && offset(monday(before), 7);
  if (!afterRace || afterRace <= earliest) return earliest;
  return afterRace < raceOn ? afterRace : offset(before, 1);
}
