import type { Intensity } from "@forma/contracts";

export const effortZones = {
  easy: "Easy",
  threshold: "Threshold",
  racePace: "Race pace",
  faster: "Faster",
} satisfies Record<keyof Intensity, string>;

export const effortKeys = Object.keys(effortZones) as (keyof Intensity)[];

export const totalS = (values: Intensity) => effortKeys.reduce((sum, key) => sum + values[key], 0);
