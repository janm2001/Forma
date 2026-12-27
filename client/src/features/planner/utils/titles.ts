import { type DayKind, lengthOf, type Plan, type PlanDay } from "@forma/contracts";
import { type Amount, amount, both, type Unit } from "./amounts";
import { lengthText } from "./race-length";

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

/** A workout with its paces filled in. Sending it stays a separate step. */
export function openInWorkouts({ title, resolvedText }: Pick<PlanDay, "title" | "resolvedText">) {
  return {
    pathname: "/workouts",
    query: { view: "create", text: resolvedText, name: title },
  };
}
