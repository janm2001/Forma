import type { Plan, PlanDay } from "@forma/contracts";

export type Unit = "km" | "min";

export type Amount = Pick<PlanDay, "distanceM" | "durationS">;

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
export const both = (runs: Amount[], unit: Unit) =>
  runs.map((run) => amount([run], unit).replace(/ (km|min)$/, "")).join(" + ");

/** The kilometres when both easy runs of a day become one, without making it too long. */
export function oneRunKm([first, second]: PlanDay[], plan: Plan) {
  if (first?.kind !== "easy" || !second) return null;
  const [a, b] = [first.distanceM / 1000, second.distanceM / 1000];
  return Math.round(Math.min(a + b, Math.max(plan.longestEasyKm[first.phase], a, b)));
}

const kilometres = (metres: number, digits: number) =>
  `${(metres / 1000).toLocaleString("en-GB", { maximumFractionDigits: digits })} km`;
