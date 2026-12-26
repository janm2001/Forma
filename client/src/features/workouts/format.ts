import type { Duration, Target, WorkoutPreview } from "@forma/contracts";

export function formatPace(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function readPace(text: string) {
  const match = /^([1-9]\d?):([0-5]\d)$/.exec(text.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : undefined;
}

export function targetLabel(key: Target["key"]) {
  switch (key) {
    case "fixed":
      return "Target pace";
    case "half":
      return "Half-marathon pace";
    case "marathon":
      return "Marathon pace";
    case "threshold":
      return "Threshold pace";
    default:
      return `${key.toUpperCase()} pace`;
  }
}

export function measure(length: Duration | WorkoutPreview["totals"]["work"]) {
  const items = [];
  if ("distanceM" in length && length.distanceM) {
    items.push(
      length.distanceM >= 1000 ? `${length.distanceM / 1000} km` : `${length.distanceM} m`,
    );
  }
  if ("durationS" in length && length.durationS) {
    items.push(length.durationS % 60 ? `${length.durationS} s` : `${length.durationS / 60} min`);
  }
  return items.join(" + ") || "—";
}

export function describeTarget(target: Target) {
  if (!target.paceSPerKm) return targetLabel(target.key);
  const pace = `${formatPace(target.paceSPerKm)}/km`;
  if (target.slowLimitSPerKm) return `${formatPace(target.slowLimitSPerKm)}–${pace}`;
  return target.key === "z1" ? `≥ ${pace}` : pace;
}
