import type { DayKind, RecoveryDays } from "@forma/contracts";

export type Recovery = Record<keyof RecoveryDays, number>;

/** A race, or a day that has to stay as it is. Days run from Monday, 0, to Sunday, 6. */
export interface Fixed {
  day: number;
  kind: DayKind;
  racePace?: boolean;
  // Easy days needed before it.
  before: number;
  // Easy days needed after it, when its kind doesn't decide that.
  after?: number;
}
/** A workout that still needs a day. */
export interface Wish {
  kind: DayKind;
  // How far a day is from the best one. Most workouts can be on any day.
  away?: (day: number) => number;
  // How much it matters that this workout is in the plan.
  weight: number;
  // Only used to reach the weekly minimum.
  spare?: boolean;
  racePace?: boolean;
  allowed?: (day: number) => boolean;
}
export interface Week {
  // Days before the plan starts are not free.
  firstDay: number;
  fixed: Fixed[];
  wishes: Wish[];
  recovery: Recovery;
  least: number;
  most: number;
}

interface Placed extends Fixed {
  wish?: number;
  racePace?: boolean;
}
interface Layout {
  placed: Placed[];
  cost: number;
  // The weekdays that got a workout, one bit per day.
  chosen: number;
}
interface Path {
  cost: number;
  // The last day that counts, with the easy days it asks for.
  last?: { ago: number; after: number; kind: DayKind; racePace?: boolean; isSet: boolean };
  racePaceAgo: number;
  // The workout days of the last two weeks.
  days: [number, number];
  weeks: Placed[][];
}
/** A week with every layout that follows the rules. */
export interface Choices {
  week: Week;
  layouts: Layout[];
}

/** Easy runs, cross-training and rest days let the athlete recover. */
export const isEasyDay = (kind: DayKind) => kind === "easy" || kind === "rest" || kind === "cross";
const isWorkout = (kind: DayKind) => !isEasyDay(kind) && kind !== "race";
export const counts = (kind: DayKind) => isWorkout(kind) || kind === "race";

/** Easy days a day asks for afterwards. */
export const easyDaysAfter = (
  { kind, after }: { kind: DayKind; after?: number },
  recovery: Recovery,
) => after ?? (kind in recovery ? recovery[kind as keyof Recovery] : 0);
export const beforeBlock = 2;

/**
 * What is allowed, but not the best. A second easy day is better when the week has room, most of
 * all before race pace. More than three in a row are too many.
 */
function strain(
  previous: { kind: DayKind; racePace?: boolean },
  next: { racePace?: boolean },
  free: number,
  recovery: Recovery,
) {
  if (previous.kind === "block") return free <= recovery.block ? 5 : 0;
  if (previous.kind === "race") return 0;
  return (
    Math.max(0, free - 3) * 4 +
    (free < 2 ? 3 : 0) +
    (previous.racePace && free < 3 ? 1 : 0) +
    (next.racePace && free < 2 ? 3 : 0)
  );
}

const countDays = (days: number) => [0, 1, 2, 3, 4, 5, 6].filter((day) => days & (1 << day)).length;
/** Asks for other weekdays than in the last two weeks. It costs less than leaving a workout out. */
const repeated = (chosen: number, [last, before]: Path["days"]) =>
  countDays(chosen & last) ** 2 * 1.2 + countDays(chosen & before) ** 2 * 0.6;

/** Every way to put this week's workouts on its days without breaking recovery inside the week. */
export function choicesFor(week: Week): Choices {
  const { firstDay, fixed, wishes, recovery, least, most } = week;
  // Two layouts that look the same to the weeks around them only differ in cost.
  const result = new Map<string, Layout>();
  const taken = new Set(fixed.map(({ day }) => day));
  const set = fixed.filter(({ kind }) => counts(kind)).length;

  function finish(chosen: Placed[]) {
    const placed: Placed[] = [...fixed.filter(({ kind }) => counts(kind)), ...chosen].sort(
      (a, b) => a.day - b.day,
    );
    let cost = 0;
    for (const [i, next] of placed.entries()) {
      const previous = placed[i - 1];
      const free = previous && next.day - previous.day - 1;
      if (previous && free !== undefined && (previous.wish ?? next.wish) !== undefined) {
        if (free < Math.max(easyDaysAfter(previous, recovery), next.before)) return;
        cost += strain(previous, next, free, recovery);
      }
      const wish = next.wish === undefined ? undefined : wishes[next.wish];
      cost += wish?.away?.(next.day) ?? 0;
      if (wish?.spare) cost += 45;
    }
    const workouts = placed.filter(({ kind }) => isWorkout(kind)).length;
    if (placed.length < least || (least > 1 && !workouts)) cost += 5000;
    for (const [i, wish] of wishes.entries())
      if (!wish.spare && !chosen.some((item) => item.wish === i)) cost += wish.weight;
    const days = chosen.reduce((sum, { day }) => sum | (1 << day), 0);
    const [first, last] = [placed[0], placed.at(-1)];
    const racePace = placed.flatMap((item) => (item.racePace ? item.day : []));
    const seen = `${days} ${racePace} ${first?.day} ${first?.before} ${first?.racePace} ${last?.kind} ${last?.day}`;
    if (cost < (result.get(seen)?.cost ?? Infinity))
      result.set(seen, { placed, cost, chosen: days });
  }
  function choose(index: number, chosen: Placed[]) {
    const wish = wishes[index];
    if (!wish) return finish(chosen);
    choose(index + 1, chosen);
    if (set + chosen.length >= most) return;
    for (let day = firstDay; day < 7; day++) {
      if (taken.has(day) || chosen.some((item) => item.day === day)) continue;
      if (wish.allowed && !wish.allowed(day)) continue;
      const before = wish.kind === "block" ? beforeBlock : 0;
      choose(index + 1, [
        ...chosen,
        { day, kind: wish.kind, before, wish: index, racePace: wish.racePace },
      ]);
    }
  }
  choose(0, []);
  return { week, layouts: [...result.values()] };
}

// Other weekdays only matter for the next two weeks, so a few alternatives per state are enough.
const alternatives = 4;

/**
 * Goes through the weeks in order and keeps the cheapest ways to reach each state. Two plans are in
 * the same state when their last workout and last race pace workout are equally long ago.
 * Returns the day of every wish, or undefined when it has no place.
 */
export function schedule(weeks: Choices[], racePaceEveryDays: number) {
  let paths: Path[] = [{ cost: 0, racePaceAgo: 14, days: [0, 0], weeks: [] }];
  for (const { week, layouts } of weeks) {
    const next = new Map<string, Path[]>();
    for (const path of paths)
      for (const { placed, cost: inWeek, chosen } of layouts) {
        let cost = path.cost + inWeek;
        const [first] = placed;
        if (first && path.last) {
          const free = first.day + path.last.ago - 1;
          const needed = Math.max(path.last.after, first.before);
          // Only two days that were already set can be closer than the rules allow.
          if (free < needed && !(path.last.isSet && first.wish === undefined)) continue;
          cost += strain(path.last, first, free, week.recovery);
        }
        cost += repeated(chosen, path.days);
        let racePaceAgo = path.racePaceAgo;
        for (const { day } of placed.filter((item) => item.racePace)) {
          // A day or two short is fine. Closer than that, one of them should go.
          cost += Math.max(0, racePaceEveryDays - (racePaceAgo + day)) ** 2 * 3;
          racePaceAgo = -day;
        }
        const last = placed.at(-1);
        const end: Path = {
          cost,
          last: last
            ? {
                ago: 7 - last.day,
                after: easyDaysAfter(last, week.recovery),
                kind: last.kind,
                racePace: last.racePace,
                isSet: last.wish === undefined,
              }
            : path.last && { ...path.last, ago: Math.min(path.last.ago + 7, 9) },
          racePaceAgo: Math.min(racePaceAgo + 7, 14),
          days: [chosen, path.days[0]],
          weeks: [...path.weeks, placed],
        };
        const { ago, after, kind, racePace, isSet } = end.last ?? {};
        const key = `${ago} ${after} ${kind} ${racePace} ${isSet} ${end.racePaceAgo}`;
        const best = next.get(key) ?? [];
        next.set(key, best);
        // Keeps the best path for each set of weekdays.
        const twin = best.findIndex(({ days }) => days[0] === chosen);
        if (twin >= 0) {
          if ((best[twin]?.cost ?? 0) <= cost) continue;
          best.splice(twin, 1);
        } else if (best.length === alternatives && cost >= (best.at(-1)?.cost ?? 0)) continue;
        best.push(end);
        best.sort((a, b) => a.cost - b.cost);
        best.length = Math.min(best.length, alternatives);
      }
    paths = [...next.values()].flat();
  }
  // Leaving every workout out is always possible, so there is at least one path.
  const [first, ...others] = paths;
  const best = others.reduce((a, b) => (a && b.cost >= a.cost ? a : b), first);
  const days = best?.weeks.map((placed, i) =>
    weeks[i]?.week.wishes.map((_, wish) => placed.find((item) => item.wish === wish)?.day),
  );
  return { cost: best?.cost ?? 0, days: days ?? [] };
}
