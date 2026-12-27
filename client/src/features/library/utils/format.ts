import type {
  ActivitySummary,
  ImportStatus,
  Intent,
  PaceRace,
  Rating,
  Segment,
  Surface,
} from "@forma/contracts";
import { paceLabels } from "@/shared/utils/race-time";

export const intentLabels: Record<Intent, string> = {
  threshold: "Threshold",
  "5k": "5K pace",
  "10k": "10K pace",
  half: "Half marathon",
  marathon: "Marathon",
  speed: "Speed",
  hills: "Hills",
  fartlek: "Fartlek",
  race: "Race",
  group: "Slower group",
};
export const surfaceLabels: Record<Surface, string> = {
  road: "Road",
  track: "Track",
  trail: "Trail",
  treadmill: "Treadmill",
};
export const ratingLabels: Record<Rating, string> = { good: "Good", okay: "Okay", bad: "Bad" };

export function clock(seconds: number | null) {
  if (seconds === null) return "—";
  const total = Math.round(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, "0");
  return hours ? `${hours}:${String(minutes).padStart(2, "0")}:${rest}` : `${minutes}:${rest}`;
}
export const pace = (value: number | null) => (value === null ? "—" : `${clock(value)}/km`);
export const heart = (value: number | null) => (value === null ? "—" : `${Math.round(value)} bpm`);
export const effort = (value: number | null) => (value === null ? "—" : `${value}/10`);
export function distance(metres: number | null) {
  if (metres === null) return "—";
  return metres >= 1000
    ? `${(metres / 1000).toLocaleString("en-GB", { maximumFractionDigits: 2 })} km`
    : `${Math.round(metres)} m`;
}
export function day(date: string, year = false) {
  return new Date(date).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: year ? "numeric" : undefined,
  });
}
export function segmentPace({ kind, distanceM, timerS }: Segment) {
  if (!distanceM || !timerS) return null;
  const value = (1000 * timerS) / distanceM;
  // Standing or walking recoveries have no meaningful running pace. A jog does.
  return kind === "recovery" && value > 540 ? null : value;
}
const segmentLabels: Record<Segment["kind"], string> = {
  warmup: "Warm-up",
  work: "Rep",
  recovery: "Recovery",
  cooldown: "Cool-down",
  stride: "Stride",
  lap: "Lap",
};
export function segmentName({ kind, number }: Segment) {
  return number === null ? segmentLabels[kind] : `${segmentLabels[kind]} ${number}`;
}

export const raceName = (race: PaceRace | null) =>
  race === null ? "Other distance" : race === "half" ? "Half marathon" : paceLabels[race];

export const mainSet = (activity: ActivitySummary) => activity.sets.find((set) => set.main);
export function isPartial(activity: ActivitySummary) {
  const main = mainSet(activity);
  return !main || main.completedReps < main.plannedReps;
}

export const number = (value: number) => value.toLocaleString("en-GB");

export const plural = (count: number, word: string) =>
  `${number(count)} ${word}${count === 1 ? "" : "s"}`;

/** How many runs an import added, and why it left others out. */
export const importCounts = (status: ImportStatus) =>
  [
    `${number(status.imported)} imported`,
    `${number(status.existing)} already present`,
    status.races > 0 && plural(status.races, "race"),
    status.summaryOnly > 0 && `${number(status.summaryOnly)} summary only`,
    status.duplicates > 0 && plural(status.duplicates, "duplicate"),
    status.failed > 0 && `${number(status.failed)} failed`,
    status.notes > 0 && `${plural(status.notes, "note")} added`,
  ]
    .filter(Boolean)
    .join(" · ");
