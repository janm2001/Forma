import type { Principle, PrincipleSource, Training } from "@forma/contracts";

export const trainingNames: Record<Training, string> = {
  threshold: "threshold",
  doubleThreshold: "double threshold",
  hills: "hills",
  speed: "speed work",
  racePace: "race pace work",
  longFastRun: "long fast runs",
  longRun: "an easy long run",
  specialBlock: "a special block",
  strides: "strides",
};

export const shortDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  day: "numeric",
  month: "short",
});
export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const coaches: Record<PrincipleSource, string> = {
  own: "your own",
  davis: "John Davis",
  canova: "Renato Canova",
  bakken: "Marius Bakken",
};
export const quoted = ({ title, source }: Pick<Principle, "title" | "source">) =>
  `“${title}” (${coaches[source]})`;
