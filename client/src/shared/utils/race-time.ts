import type { PaceRace } from "@forma/contracts";

/** Reads 31:55 or 1:09:30 as seconds. */
export function readTime(text: string) {
  const match = /^(?:(\d):)?(\d{1,2}):([0-5]\d)$/.exec(text.trim());
  if (!match) return undefined;
  const [, hours = "0", minutes, seconds] = match;
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}
export function formatTime(exactSeconds: number) {
  const seconds = Math.round(exactSeconds);
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours ? `${hours}:${pad(minutes)}` : minutes}:${pad(seconds % 60)}`;
}

export const paceLabels: Record<PaceRace, string> = {
  "800m": "800 m",
  "1500m": "1500 m",
  "3k": "3K",
  "5k": "5K",
  "10k": "10K",
  half: "Half marathon",
};
