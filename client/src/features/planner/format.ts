import {
  type DayKind,
  lengthOf,
  type Plan,
  type PlanDay,
  type RaceLength,
  raceDistanceM,
} from "@forma/contracts";
import { formatTime, readTime } from "@/shared/race-time";

const date = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options });
  return (day: string) => format.format(new Date(day)).replace(",", "");
};
export const longDate = date({ weekday: "long", day: "numeric", month: "long" });
export const dayDate = date({ weekday: "short", day: "numeric", month: "short" });
export const shortDate = date({ day: "numeric", month: "short" });
export const month = date({ month: "short" });
export const daysBetween = (from: string, to: string) =>
  (Date.parse(to) - Date.parse(from)) / 86400000;
export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * 86400000).toISOString().slice(0, 10);
/** Monday is 0. */
export const weekday = (day: string) => (new Date(day).getUTCDay() + 6) % 7;
export const monday = (day: string) => addDays(day, -weekday(day));
export const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Easy runs, cross-training and rest days let the athlete recover. */
export const isEasyDay = ({ kind }: Pick<PlanDay, "kind">) =>
  kind === "easy" || kind === "cross" || kind === "rest";

/** What the athlete can choose when changing a day. It sets the easy days that follow. */
export const kindLabels = {
  easy: "Easy run",
  cross: "Cross-training",
  threshold: "Threshold",
  steady: "Steady run",
  workout: "Other workout",
  tuneUp: "Tune-up",
  block: "Special block",
  rest: "Rest",
} satisfies Partial<Record<DayKind, string>>;

/** Splits a title such as “Hills 8×300 m” or “5×1 km at 5K pace” into the reps and their effort. */
export function headline({ kind, title }: Pick<PlanDay, "kind" | "title">) {
  if (kind === "block") return { main: "Special block", effort: title.split(", ")[1] ?? "" };
  const [, before, main, name, percent] =
    /^(?:(Hills|Fartlek) )?(.+?)(?: (threshold(?: \+ .+)?|race pace)| at (.+))?$/.exec(title) ?? [];
  return { main: main ?? title, effort: before ?? name ?? percent ?? "" };
}

export type Unit = "km" | "min";
type Amount = Pick<PlanDay, "distanceM" | "durationS">;
/** 45 min, or 1 h 23 from an hour on. */
export function minutes(seconds: number) {
  const total = Math.round(seconds / 60);
  if (total <= 60) return `${total} min`;
  return `${Math.floor(total / 60)} h ${String(total % 60).padStart(2, "0")}`;
}
/** The size of one or more runs together, in kilometres or as time. */
export function amount(runs: Amount[], unit: Unit, digits = 1) {
  const sum = (key: keyof Amount) => runs.reduce((total, run) => total + run[key], 0);
  return unit === "km" ? kilometres(sum("distanceM"), digits) : minutes(sum("durationS"));
}
/** Running and all training of some days. Cross-training takes time but adds no kilometres. */
export function weekLoad(days: PlanDay[], weeks = 1) {
  const sum = (list: PlanDay[], key: keyof Amount) =>
    list.reduce((total, day) => total + day[key], 0) / weeks;
  const crossS = sum(
    days.filter(({ kind }) => kind === "cross"),
    "durationS",
  );
  return {
    km: kilometres(sum(days, "distanceM"), 0),
    time: minutes(sum(days, "durationS")),
    cross: crossS ? minutes(crossS) : null,
  };
}
/** Two runs next to each other, such as 8 + 10 km. */
const both = (runs: Amount[], unit: Unit) =>
  runs.map((run) => amount([run], unit).replace(/ (km|min)$/, "")).join(" + ");

/** The kilometres when both easy runs of a day become one, without making it too long. */
export function oneRunKm([first, second]: PlanDay[], plan: Plan) {
  if (first?.kind !== "easy" || !second) return null;
  const [a, b] = [first.distanceM / 1000, second.distanceM / 1000];
  return Math.round(Math.min(a + b, Math.max(plan.longestEasyKm[first.phase], a, b)));
}

/** What a whole day is called. An easy day can have two runs, and threshold an evening run. */
export function dayTitle([first, second]: PlanDay[], unit: Unit = "km"): string {
  if (!first) return "";
  if (first.kind === "block") return "Special block";
  if (first.kind !== "easy")
    return second ? `${first.title} and ${amount([second], unit)} easy` : first.title;
  if (second) return `Easy ${both([first, second], unit)} ${unit}`;
  return unit === "km"
    ? first.title
    : first.title.replace(/[\d.]+ km/, amount([{ ...first, ...easyPart(first) }], unit));
}
/** An easy run without its strides, which the title names next to it. */
function easyPart({ steps, distanceM, durationS }: PlanDay): Amount {
  const easy = steps.find(({ role }) => role === "easy");
  if (!easy || !("duration" in easy) || !("distanceM" in easy.duration) || !distanceM)
    return { distanceM, durationS };
  const metres = easy.duration.distanceM;
  return { distanceM: metres, durationS: (durationS * metres) / distanceM };
}

/** One or two words for a day in the calendar. A phone has no room for the ending. */
export function calendarLabel(
  parts: PlanDay[],
  plan: Plan,
  unit: Unit,
): { main: string; effort: string; ending?: string } {
  const [day, second] = parts;
  if (!day) return { main: "", effort: "" };
  if (day.kind === "race") {
    const race = plan.settings.races.find(({ localDate }) => localDate === day.localDate);
    return {
      main: race ? lengthText(lengthOf(race)) : "Race",
      effort: `${race?.priority ?? "A"} race`,
    };
  }
  if (day.kind === "block") return { main: "Block", effort: "2 workouts" };
  if (day.kind === "cross") {
    // Bike 45 min.
    const [, sport = "", time = ""] = /^(.+?) (\d+ min)$/.exec(day.title) ?? [];
    return { main: time, effort: second ? `${sport} + ${amount([second], unit)}` : sport };
  }
  if (day.kind === "easy") {
    const extra = /strides|hill sprints/.exec(day.title)?.[0];
    const name = day.title.startsWith("Long") ? "Long easy" : "Easy";
    return second
      ? { main: both(parts, unit), ending: unit === "km" ? unit : "", effort: "Easy, 2 runs" }
      : { main: amount([easyPart(day)], unit), effort: extra ? `${name} + ${extra}` : name };
  }
  const { main, effort: name } = headline(day);
  const effort = second ? `${name} + ${amount([second], unit)}` : name;
  // 3-2-2-1 km, 2×(400, 300, 200 m) and 2×(6×500 m) are too long for a phone.
  const short = main
    .replace(/(\d-\d) km$/, "$1")
    .replace(/(\d+)×\([^)]*,.*\)/, "$1 ladders")
    .replace(/(\d+×)\((\d+×\d+ m)\)/, "$1$2");
  const [, reps, ending] = /^((?:\d+×)+\d+) (m)$/.exec(short) ?? [];
  return { main: reps ?? short, ending, effort };
}

/** Today's workout with its paces filled in. Sending it stays a separate step. */
export function openInWorkouts({ title, resolvedText }: PlanDay) {
  return {
    pathname: "/workouts",
    query: { view: "create", text: resolvedText, name: title },
  };
}

const kilometres = (metres: number, digits: number) =>
  `${(metres / 1000).toLocaleString("en-GB", { maximumFractionDigits: digits })} km`;

/** A part of a workout that can grow or shrink with one press. */
export interface Step {
  id: number;
  name: string;
  label: string;
  // The whole workout with one rep or one kilometre more or less.
  less?: string;
  more?: string;
}
/** Finds the reps and kilometres to adjust. Ladders with many parts have none. */
export function stepsOf({ kind, text }: Pick<PlanDay, "kind" | "text">): Step[] {
  const found = [
    ...text.matchAll(/(\d+)\s*[x×]\s*(\d+(?:\.\d+)?)\s*(km|min|m|s)\b|(\d+)\s*km(?=\s+easy)/gi),
  ];
  const put = (match: RegExpExecArray, at: number, before: string, value: number) =>
    text.slice(0, match.index + at) + value + text.slice(match.index + at + before.length);
  const steps = found.flatMap((match, id): Step[] => {
    const [whole, reps, length = "", unit = "km", easyKm] = match;
    // One long run changes by a kilometre, and everything else by a rep.
    const single = reps === "1";
    const value = single || easyKm ? (easyKm ?? length) : (reps ?? "");
    if (single && unit !== "km") return [];
    const at = single ? whole.indexOf(length, whole.search(/[x×]/i)) : 0;
    const [least, most] = single || easyKm ? [3, 45] : [2, 40];
    const count = Number(value);
    return [
      {
        id,
        name: single || easyKm ? "kilometre" : "rep",
        label: single || easyKm ? `${value} km` : `${reps} × ${length} ${unit}`,
        less: count > least ? put(match, at, value, count - 1) : undefined,
        more: count < most ? put(match, at, value, count + 1) : undefined,
      },
    ];
  });
  if (kind === "easy") return steps.slice(0, 1);
  return found.length > 2 ? [] : steps;
}

const mileM = 1609.344;
const named: [number, string][] = [
  [mileM, "Mile"],
  [raceDistanceM.half, "Half"],
  [42195, "Marathon"],
];
/** A race as runners write it, such as 800 m, 10K, 10 miles or 1 h. It can be typed back in. */
export function lengthText(length: RaceLength): string {
  if ("durationS" in length) {
    const { durationS } = length;
    if (durationS % 3600 === 0) return `${durationS / 3600} h`;
    return durationS % 60 === 0 ? `${durationS / 60} min` : formatTime(durationS);
  }
  const { distanceM } = length;
  const name = named.find(([metres]) => Math.abs(metres - distanceM) < 1)?.[1];
  if (name) return name;
  if (distanceM >= 3000 && distanceM % 100 === 0) return `${distanceM / 1000}K`;
  const miles = distanceM / mileM;
  if (miles > 1 && Math.abs(miles - Math.round(miles * 10) / 10) < 0.001)
    return `${Math.round(miles * 10) / 10} miles`;
  return `${distanceM} m`;
}
const units: [RegExp, (value: number) => RaceLength][] = [
  [/^(m|met(er|re)s?)$/, (value) => ({ distanceM: value })],
  [/^(k|km)$/, (value) => ({ distanceM: Math.round(value * 1000) })],
  [/^(mi|miles?)$/, (value) => ({ distanceM: value * mileM })],
  [/^(h|hrs?|hours?)$/, (value) => ({ durationS: Math.round(value * 3600) })],
  [/^(min|mins|minutes?)$/, (value) => ({ durationS: Math.round(value * 60) })],
];
/** Reads 800, 400 m, 10 miles, half, 1 h or 1:00:00. A small number needs its unit. */
export function readLength(text: string): RaceLength | undefined {
  const clean = text.trim().toLowerCase().replace(",", ".");
  if (/^mile$/.test(clean)) return { distanceM: mileM };
  if (/^(half([ -]?marathon)?|hm)$/.test(clean)) return { distanceM: raceDistanceM.half };
  if (/^marathon$/.test(clean)) return { distanceM: 42195 };
  const time = /^\d+:\d\d:\d\d$/.test(clean) ? readTime(clean) : undefined;
  if (time) return inRange({ durationS: time });
  const [, amount, unit = ""] = /^(\d+(?:\.\d+)?)\s*([a-z]*)$/.exec(clean) ?? [];
  const value = Number(amount);
  if (!value) return undefined;
  if (!unit) return value >= 100 ? inRange({ distanceM: value }) : undefined;
  const length = units.find(([name]) => name.test(unit))?.[1](value);
  return length && inRange(length);
}
/** The same limits as the API. */
const inRange = (length: RaceLength) =>
  "distanceM" in length
    ? length.distanceM >= 60 && length.distanceM <= 200000
      ? length
      : undefined
    : length.durationS >= 60 && length.durationS <= 86400
      ? length
      : undefined;
