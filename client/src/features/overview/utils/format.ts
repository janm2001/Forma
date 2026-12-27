import type { Activity, IntervalsSnapshot } from "@forma/contracts";

export type PeriodKey = "week" | "month";
/** A workout in today's calendar. */
export type CalendarWorkout = NonNullable<
  Extract<IntervalsSnapshot, { status: "connected" }>["workouts"]
>[number];

export function number(value: number | null, digits = 0) {
  return value === null ? "—" : value.toLocaleString("en-GB", { maximumFractionDigits: digits });
}

export function duration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds > 0 && seconds < 60) return `${Math.round(seconds)}s`;
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m`;
}

export function volume({
  unit,
  distanceM,
  count = 1,
}: Pick<Activity, "unit" | "distanceM"> & { count?: number }) {
  if (unit === "sessions") return `${count} session${count === 1 ? "" : "s"}`;
  if (distanceM === null) return "—";
  return unit === "km" ? `${number(distanceM / 1000, 2)} km` : `${number(distanceM)} m`;
}

export function shortDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}

export function sportColor(sport: string) {
  switch (sport) {
    case "Running":
      return "var(--plot)";
    case "Cycling":
      return "var(--gold)";
    case "Swimming":
      return "var(--blue)";
    case "Strength":
      return "var(--purple)";
    default: {
      let hue = 0;
      for (const char of sport) hue = (hue * 31 + char.charCodeAt(0)) % 360;
      return `hsl(${hue} 52% 52%)`;
    }
  }
}
