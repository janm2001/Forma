import { lengthOf, type PaceRace, type Plan, type PlanDay, raceDistanceM } from "@forma/contracts";
import { paceLabels } from "@/shared/utils/race-time";
import { lengthText } from "./race-length";

const isRace = (key: string): key is PaceRace => key in raceDistanceM;
/** Turns 95% 10k into “95% 10K” and goal into “goal pace”, as the legend names them. */
function paceText(text: string) {
  const [, percent = "", name = text] =
    /^(\d+(?:\.\d+)?%)?\s*(?:of\s+)?(.+?)(?:\s+pace)?$/i.exec(text.trim()) ?? [];
  const key = /^(half|hm)/i.test(name) ? "half" : name.toLowerCase();
  // Fixed paces such as 3:20/km stay as they are.
  if (!isRace(key) && key !== "goal" && key !== "threshold") return text.trim();
  const label = key === "half" ? "half marathon" : isRace(key) ? paceLabels[key] : key;
  if (percent && percent !== "100%") return `${percent} ${label}`;
  return key === "threshold" ? label : `${label} pace`;
}

/** 60s is 1 min, 90s stays 90 s and 270s is 4.5 min. The number never leaves its unit. */
function lengthOfPart(amount: string, unit: string) {
  const value = Number(amount);
  if (unit.toLowerCase() === "s" && (value % 60 === 0 || (value > 120 && value % 30 === 0)))
    return `${value / 60}\u00a0min`;
  return `${amount}\u00a0${unit.toLowerCase()}`;
}

const size = String.raw`(\d+(?:\.\d+)?)\s*(km|min|m|s)`;
const rest = String.raw`(?:on\s+)?['‘’@]?\s*${size}\s*(jog|recovery|r|off|float)\b`;
const repeat = new RegExp(
  String.raw`^(\d+)\s*[x×]\s*${size}\b\s*(?:@\s*(.+?)(?=\s+${rest}|\s*$))?\s*(.*)$`,
  "i",
);
const recovery = new RegExp(
  String.raw`^${rest}(?:\s*@\s*(.+?))?(?:\s+after\s+(?:the\s+)?last)?$`,
  "i",
);
const setup = /^\d+(?:\.\d+)?\s*(?:min|km|m|s)?\s*(?:wu|warm[ -]?up|cd|cool[ -]?down)$/i;

interface Part {
  count: number;
  // One rep, such as 500 m at 105% 10K.
  rep: string;
  gap: string;
}
const line = ({ count, rep, gap }: Part) =>
  `${count > 1 ? `${count}\u00a0×\u00a0` : ""}${rep}${gap && `, ${gap}`}`;
function readPart(text: string): Part {
  const match = repeat.exec(text);
  if (!match) return { count: 1, rep: text.replace(/(\d)\s*(km|min)\b/i, "$1\u00a0$2"), gap: "" };
  const [, count, amount = "", unit = "", pace] = match;
  const gap = recovery.exec(match.at(-1) ?? "");
  const [, gapAmount = "", gapUnit = "", kind = "", gapPace] = gap ?? [];
  const names: Record<string, string> = { r: "recovery", off: "rest" };
  return {
    count: Number(count),
    rep: `${lengthOfPart(amount, unit)}${pace ? ` at ${paceText(pace)}` : ""}`,
    gap: gap
      ? `${lengthOfPart(gapAmount, gapUnit)} ${names[kind.toLowerCase()] ?? kind.toLowerCase()}${gapPace ? ` at ${paceText(gapPace)}` : ""}`
      : "",
  };
}

/** Reads 5 × 500 m, 1 × 500 m with a longer jog and 6 × 500 m as two sets of 6 × 500 m. */
function equalSets(parts: Part[]): string[] | null {
  const last = parts.at(-1);
  if (!last || parts.length < 3 || parts.length % 2 === 0) return null;
  const isSet = parts.every(({ count, rep, gap }, i) => {
    if (rep !== last.rep) return false;
    if (i === parts.length - 1) return true;
    return i % 2
      ? count === 1 && gap === parts[1]?.gap
      : count + 1 === last.count && gap === last.gap;
  });
  return isSet
    ? [`${(parts.length + 1) / 2} sets of:`, line(last), `${parts[1]?.gap} between sets`]
    : null;
}
/** Folds a ladder that repeats into sets. The parts before it stay. */
function inSets(parts: Part[]): string[] {
  const sets = equalSets(parts);
  if (sets) return sets;
  for (let start = 0; start <= 1; start++)
    for (let period = 2; period <= (parts.length - start) / 2; period++) {
      const ladder = parts.slice(start);
      const repeats = ladder.every((part, i) => {
        const first = ladder[i % period];
        // The last part has no recovery after it.
        return (
          part.rep === first?.rep &&
          part.count === first.count &&
          (part.gap === first.gap || i === ladder.length - 1)
        );
      });
      if (repeats && ladder.length % period === 0)
        return [
          ...parts.slice(0, start).map(line),
          `${ladder.length / period} sets of:`,
          ...ladder.slice(0, period).map(line),
        ];
    }
  return parts.map(line);
}

/** One run without its warm-up and cool-down, such as “6 × 1 km at threshold, 1 min jog”. */
function runLines({ kind, title, text }: PlanDay): string[] {
  if (kind === "rest" || kind === "cross") return [title];
  const parts = text
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => part && !setup.test(part))
    .map(readPart);
  const [first, ...others] = inSets(parts);
  if (!first) return [title];
  if (/^Hills/.test(title)) return [`Hills: ${first}`, ...others];
  if (kind !== "easy") return [first, ...others];
  const extra = title.includes("hill sprints") ? "Hill sprints" : "Strides";
  return [first, ...others.map((line) => `${extra}: ${line}`)];
}

/** Everything on one day, as lines of the printed schedule. */
export function dayLines(parts: PlanDay[], plan: Plan): string[] {
  const [day, second] = parts;
  if (!day) return [];
  if (day.kind === "race") {
    const race = plan.settings.races.find(({ localDate }) => localDate === day.localDate);
    return race ? [race.name, `${lengthText(lengthOf(race))}, ${race.priority} race`] : [day.title];
  }
  if (!second) return runLines(day);
  const labeled = (label: string, [first = "", ...others]: string[]) => [
    `${label}: ${first}`,
    ...others,
  ];
  return [
    ...(day.kind === "block" ? ["Special block"] : []),
    ...labeled("AM", runLines(day)),
    ...labeled("PM", runLines(second)),
  ];
}
