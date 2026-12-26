import { type Activity, fitnessSchema, overviewSchema, type Period } from "@forma/contracts";
import { z } from "zod";

const metric = z.number().nullish();
export const activities = z.array(
  z.object({
    id: z.union([z.string(), z.number()]).nullish(),
    name: z.string().nullish(),
    type: z.string().nullish(),
    start_date_local: z.string().nullish(),
    moving_time: metric,
    elapsed_time: metric,
    distance: metric,
    icu_training_load: metric,
    total_elevation_gain: metric,
  }),
);
export const wellness = z.array(
  z.object({
    id: z.iso.date(),
    ctl: metric,
    atl: metric,
    ctlLoad: metric,
    atlLoad: metric,
  }),
);

// Arithmetic on calendar dates, independent of DST and the server's own zone.
export function offset(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86400000).toISOString().slice(0, 10);
}

export function periods(today: string) {
  const week = offset(today, -((new Date(today).getUTCDay() + 6) % 7));
  const month = `${today.slice(0, 8)}01`;
  return { week, month, oldest: week.localeCompare(month) < 0 ? week : month };
}

export function sportName(type: string) {
  switch (type) {
    case "Run":
    case "TrailRun":
    case "VirtualRun":
      return "Running";
    case "Ride":
    case "VirtualRide":
    case "MountainBikeRide":
    case "GravelRide":
    case "EBikeRide":
    case "EMountainBikeRide":
    case "Handcycle":
    case "Velomobile":
      return "Cycling";
    case "Swim":
    case "OpenWaterSwim":
      return "Swimming";
    case "WeightTraining":
    case "StrengthTraining":
      return "Strength";
    default:
      return type.replace(/([a-z])([A-Z])/g, "$1 $2");
  }
}

function unitFor(sport: string, distanceM: number | null): Activity["unit"] {
  if (sport === "Swimming") return "m";
  if (sport === "Strength") return "sessions";
  return sport === "Running" || sport === "Cycling" || (distanceM ?? 0) > 0 ? "km" : "sessions";
}

function total(rows: Activity[], key: "durationS" | "distanceM" | "elevationM" | "load") {
  if (!rows.length) return 0;
  if (rows.every((row) => row[key] === null)) return null;
  return rows.reduce((sum, row) => sum + (row[key] ?? 0), 0);
}

function summarize(start: string, today: string, all: Activity[]): Period {
  const activities = all.filter((a) => a.startLocal >= start);
  const groups = new Map<string, Activity[]>();
  for (const activity of activities) {
    const group = groups.get(activity.sport) ?? [];
    group.push(activity);
    groups.set(activity.sport, group);
  }
  const sports = Array.from(groups, ([sport, rows]) => {
    const distanceM = total(rows, "distanceM");
    return {
      sport,
      unit: unitFor(sport, distanceM),
      distanceM,
      count: rows.length,
      durationS: total(rows, "durationS"),
    };
  }).sort((a, b) => (b.durationS ?? 0) - (a.durationS ?? 0));
  const days: Period["days"] = [];
  for (let date = start; date <= today; date = offset(date, 1)) {
    const durationsS = sports.map(({ sport }) =>
      total(
        (groups.get(sport) ?? []).filter((a) => a.startLocal.startsWith(date)),
        "durationS",
      ),
    );
    days.push({ date, durationsS });
  }
  return {
    start,
    activities,
    sports,
    days,
    durationS: total(activities, "durationS"),
    elevationM: total(activities, "elevationM"),
    load: total(activities, "load"),
    incomplete: activities.some(
      (a) =>
        a.durationS === null ||
        a.load === null ||
        a.elevationM === null ||
        (a.unit !== "sessions" && a.distanceM === null),
    ),
  };
}

export function overview(today: string, records: z.infer<typeof activities>) {
  const { week, month, oldest } = periods(today);
  let restricted = 0;
  const rows: Activity[] = [];
  for (const record of records) {
    // The provider can return an empty stub for restricted activities.
    const startLocal = record.start_date_local;
    if (!startLocal || record.id == null) {
      restricted++;
      continue;
    }
    const date = startLocal.slice(0, 10);
    if (date < oldest || date > today) continue;
    const sport = sportName(record.type || "Other");
    const distanceM = record.distance ?? null;
    rows.push({
      id: String(record.id),
      sport,
      startLocal,
      name: record.name?.trim() || sport,
      durationS: record.moving_time ?? record.elapsed_time ?? null,
      distanceM,
      unit: unitFor(sport, distanceM),
      load: record.icu_training_load ?? null,
      elevationM: record.total_elevation_gain ?? null,
    });
  }
  rows.sort((a, b) => a.startLocal.localeCompare(b.startLocal));
  return overviewSchema.parse({
    localDate: today,
    week: summarize(week, today, rows),
    month: summarize(month, today, rows),
    restricted,
  });
}

export function fitness(today: string, records: z.infer<typeof wellness>) {
  const byDay = new Map(records.map((row) => [row.id, row]));
  const days = Array.from({ length: 90 }, (_, i) => {
    const date = offset(today, i - 89);
    const row = byDay.get(date);
    const fitness = row?.ctl ?? null;
    const fatigue = row?.atl ?? null;
    return {
      date,
      fitness,
      fatigue,
      form: fitness === null || fatigue === null ? null : fitness - fatigue,
      load: row?.atlLoad ?? null,
      fitnessLoad: row?.ctlLoad ?? null,
    };
  });
  return fitnessSchema.parse({ localDate: today, days });
}
