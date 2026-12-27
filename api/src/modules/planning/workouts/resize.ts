import type { Workout } from "./workout";

/** Fewer reps or a shorter run for a smaller training load. Ladders keep their shape. */
export function resize(workout: Workout, share: number): Workout {
  if (share >= 1 || !workout.text || workout.kind === "tuneUp") return workout;
  const shrink = (text: string) => {
    const repeats = text.match(/\d+x/g) ?? [];
    return text.replace(/(\d+)x(\d+(?:\.\d+)?)(km|m|min)/g, (match, count, length, unit) => {
      if (Number(count) > 1 && repeats.length < 3)
        return `${Math.max(2, Math.round(Number(count) * share))}x${length}${unit}`;
      if (Number(count) === 1 && unit === "km" && Number(length) >= 5)
        return `1x${Math.max(3, Math.round(Number(length) * share))}${unit}`;
      return match;
    });
  };
  const text = shrink(workout.text);
  return {
    ...workout,
    text,
    afternoon: workout.afternoon && shrink(workout.afternoon),
    // Titles with a rep count follow the new count.
    title: workout.title?.replace(/(\d+)×(?=\d)/, () => `${/(\d+)x/.exec(text)?.[1]}×`),
  };
}
