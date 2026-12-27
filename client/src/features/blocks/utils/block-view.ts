import { type Block, type BlockNumbers, raceDistanceM } from "@forma/contracts";
import { plural } from "@/features/library";
import { formatTime } from "@/shared/utils/race-time";

/** Opens this form instead of a block. */
export const newItem = "new";
export const blockHref = (item: string) => ({ pathname: "/blocks", query: { item } });

export const resultOf = ({ timeS }: Pick<Block, "timeS">) => (timeS ? formatTime(timeS) : "—");

export const workoutsOf = ({ sessions }: BlockNumbers["threshold"]) =>
  sessions ? plural(sessions, "workout") : "None";
/** A few fast minutes inside other workouts are not worth a number. */
export const minutesOf = ({ sessions, minutesPerWeek }: BlockNumbers["threshold"]) =>
  sessions && minutesPerWeek !== null ? `${minutesPerWeek} min a week` : null;

export const repLength = (metres: number) =>
  metres >= 1000 ? `${(metres / 1000).toFixed(1)} km` : `${Math.round(metres / 50) * 50} m`;

/** Whole weeks at the start of a block that Forma has no runs of. */
export function missingWeeks({ startsOn, raceOn, runsFrom }: Block) {
  const until = Date.parse(runsFrom ?? raceOn);
  return Math.floor((until - Date.parse(startsOn)) / (7 * 86400000));
}

export const racePaceOf = ({ race, timeS }: Pick<Block, "race" | "timeS">) =>
  timeS && (timeS * 1000) / raceDistanceM[race];
