import type { CrossSport, CrossTraining } from "@forma/contracts";

export const sportLabels: Record<CrossSport, string> = {
  bike: "Bike",
  elliptical: "Elliptical",
  swim: "Swimming",
  aquaJog: "Aqua jogging",
};

/** Such as “2 days a week of cross-training”. Empty without any. */
export const crossText = ({ daysPerWeek }: CrossTraining) =>
  daysPerWeek ? `${daysPerWeek} day${daysPerWeek === 1 ? "" : "s"} a week of cross-training` : "";
