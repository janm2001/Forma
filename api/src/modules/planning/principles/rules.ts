import {
  type JournalEntry,
  type Phase,
  type Presence,
  type Principle,
  type PrincipleRule,
  phaseSchema,
} from "@forma/contracts";
import { type Paces, readWorkout } from "../paces/paces";

export const phaseNames: Record<Phase, string> = {
  general: "General",
  supportive: "Race supportive",
  specific: "Race specific",
};
export const phases = phaseSchema.options;
export type Counted = Exclude<Presence, null>;
// Any pace will do to check that a line can be read.
const samplePaces: Paces = {
  current: { "800m": 168, "1500m": 180, "3k": 190, "5k": 200, "10k": 210, half: 220 },
  goal: 210,
};

/** One workout per line. Empty lines are ignored. */
export const workoutLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

function decided(rule: PrincipleRule, phase: Phase) {
  if (rule.affects === "recovery")
    return Object.values(rule.easyDays).some((count) => count !== null);
  if (rule.affects === "workoutsPerWeek") {
    const { least, most } = rule.phases[phase];
    return least !== null || most !== null;
  }
  if (rule.affects === "mileage") {
    const { startPercent, endPercent } = rule.phases[phase];
    if (startPercent !== null && endPercent !== null) return true;
    // The race week ends the race specific phase.
    return phase === "specific" && typeof rule.raceWeekPercent === "number";
  }
  if (rule.affects === "workouts") return workoutLines(rule.phases[phase]).length > 0;
  return rule.phases[phase] !== null;
}

/** Lists what the planner would still need. An empty list means the principle can be turned on. */
export function missingFrom({ races, rule }: Pick<Principle, "races" | "rule">): string[] {
  if (!rule) return ["what it affects. Without that it stays a note"];
  const missing: string[] = [];
  if (!races.length) missing.push("at least one race");
  if (!phases.some((phase) => decided(rule, phase)))
    missing.push(
      rule.affects === "recovery" ? "at least one number" : "a value for at least one phase",
    );
  for (const phase of phases) {
    if (rule.affects === "mileage") {
      const { startPercent, endPercent } = rule.phases[phase];
      if ((startPercent === null) !== (endPercent === null))
        missing.push(`both percentages for ${phaseNames[phase]}`);
    }
    if (rule.affects === "workoutsPerWeek") {
      const { least, most } = rule.phases[phase];
      if (least !== null && most !== null && least > most)
        missing.push(`a highest number that isn’t below the lowest for ${phaseNames[phase]}`);
    }
    if (rule.affects === "workouts")
      for (const line of workoutLines(rule.phases[phase])) {
        const problem = readWorkout(line, samplePaces)?.warnings.find(
          ({ code }) => code !== "missingPace",
        );
        if (problem) missing.push(`a workout Forma understands instead of “${line}”`);
      }
  }
  return missing;
}

export function samePresence(a: Presence, b: Presence) {
  if (a === null || b === null || a === b) return true;
  // "include" agrees with any number of days except none.
  return a !== 0 && b !== 0 && (a === "include" || b === "include");
}
const sameNumber = (a: number | null, b: number | null) => a === null || b === null || a === b;
function agrees(a: PrincipleRule, b: PrincipleRule, phase: Phase): boolean {
  if (!decided(a, phase) || !decided(b, phase)) return true;
  if (a.affects === "recovery") {
    if (b.affects === "recovery")
      return (Object.keys(a.easyDays) as (keyof typeof a.easyDays)[]).every((key) =>
        sameNumber(a.easyDays[key], b.easyDays[key]),
      );
    if (b.affects !== "easyDays") return true;
    // One number for every workout asks for at least that many days after each of them.
    const { threshold, steady, workout } = a.easyDays;
    const needed = b.phases[phase] ?? 0;
    return [threshold, steady, workout].every((count) => count === null || count >= needed);
  }
  if (b.affects === "recovery") return agrees(b, a, phase);
  if (a.affects === "workoutsPerWeek" && b.affects === "workoutsPerWeek") {
    const [x, y] = [a.phases[phase], b.phases[phase]];
    return sameNumber(x.least, y.least) && sameNumber(x.most, y.most);
  }
  if (a.affects === "training" && b.affects === "training")
    return a.training !== b.training || samePresence(a.phases[phase], b.phases[phase]);
  if (a.affects === "mileage" && b.affects === "mileage") {
    const [x, y] = [a.phases[phase], b.phases[phase]];
    return (
      sameNumber(x.startPercent, y.startPercent) &&
      sameNumber(x.endPercent, y.endPercent) &&
      (phase !== "specific" || sameNumber(a.raceWeekPercent ?? null, b.raceWeekPercent ?? null))
    );
  }
  if (
    (a.affects === "easyDays" && b.affects === "easyDays") ||
    (a.affects === "easyRun" && b.affects === "easyRun") ||
    (a.affects === "phaseWeeks" && b.affects === "phaseWeeks")
  )
    return a.phases[phase] === b.phases[phase];
  // Lists of workouts add up, and different subjects never compete.
  return true;
}

/** Finds the principles that give another answer for the same race and phase. */
export function disagreements(
  principle: Principle,
  all: Principle[],
): JournalEntry["disagreements"] {
  const { key: own, rule, races: ownRaces } = principle;
  if (!rule) return [];
  return all.flatMap(({ key, title, source, active, races: others, rule: other }) => {
    if (key === own || !other) return [];
    const races = ownRaces.filter((race) => others.includes(race));
    const different = phases.filter((phase) => !agrees(rule, other, phase));
    if (!races.length || !different.length) return [];
    return [{ key, title, source, active, races, phases: different }];
  });
}
