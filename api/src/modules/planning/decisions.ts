import type {
  Phase,
  PlannedRace,
  Principle,
  PrincipleRule,
  PrincipleSource,
  RecoveryDays,
  RuleFor,
  Training,
} from "@forma/contracts";
import { workoutLines } from "./rules";

// When principles disagree, the athlete's own approach decides.
export const authority: PrincipleSource[] = ["own", "davis", "canova", "bakken"];

export type Ruled<R extends PrincipleRule = PrincipleRule> = Omit<Principle, "rule"> & { rule: R };
const defaultRecovery: Record<keyof RecoveryDays, number> = {
  threshold: 1,
  steady: 1,
  workout: 2,
  block: 3,
  race: 3,
};

/** Answers what the principles that are on say about a plan for one race. */
export function decisions(principles: Principle[], race: PlannedRace) {
  const active = principles
    .filter((item): item is Ruled => item.active && !!item.rule && item.races.includes(race))
    .sort((a, b) => authority.indexOf(a.source) - authority.indexOf(b.source));
  const of = <A extends PrincipleRule["affects"]>(affects: A) =>
    active.filter((item): item is Ruled<RuleFor<A>> => item.rule.affects === affects);
  /** The first principle with an answer decides. */
  function first<A extends PrincipleRule["affects"], T>(
    affects: A,
    read: (rule: RuleFor<A>) => T | null,
  ) {
    for (const item of of(affects)) {
      const value = read(item.rule);
      if (value !== null) return { value, key: item.key };
    }
    return null;
  }

  const listFor = (training: Training, phase: Phase) =>
    first("workouts", (rule) => {
      const lines = rule.training === training ? workoutLines(rule.phases[phase]) : [];
      return lines.length ? lines : null;
    });

  return {
    active,
    /** Whether a kind of training is in a phase, and on how many days. */
    training(training: Training, phase: Phase) {
      const answers = of("training").flatMap(({ rule, key, source }) => {
        const value = rule.training === training ? rule.phases[phase] : null;
        return value === null ? [] : [{ value, key, source }];
      });
      const [first] = answers;
      // “Include” leaves the number open, so another principle from the same person can set it.
      return first?.value === "include"
        ? (answers.find(({ value, source }) => source === first.source && Number(value) > 0) ??
            first)
        : (first ?? null);
    },
    list: listFor,
    mileage: (phase: Phase) =>
      first("mileage", ({ phases }) => {
        const { startPercent, endPercent } = phases[phase];
        return startPercent === null || endPercent === null ? null : { startPercent, endPercent };
      }),
    /** Percent of the highest weekly distance in the week of the A race. */
    raceWeek: (): { value: number; key?: string } =>
      first("mileage", (rule) => rule.raceWeekPercent ?? null) ?? { value: 65 },
    /** The longest easy run in minutes, unless it is a long run. */
    easyRun: (phase: Phase): { value: number; key?: string } =>
      first("easyRun", (rule) => rule.phases[phase]) ?? { value: race === "half" ? 80 : 60 },
    phaseWeeks: (phase: Phase) => first("phaseWeeks", (rule) => rule.phases[phase]),
    perWeek: (phase: Phase) => ({
      least: first("workoutsPerWeek", (rule) => rule.phases[phase].least)?.value ?? 2,
      most: first("workoutsPerWeek", (rule) => rule.phases[phase].most)?.value ?? 3,
    }),
    recovery(phase: Phase): Record<keyof RecoveryDays, number> {
      const days = { ...defaultRecovery };
      const keys = Object.keys(days) as (keyof RecoveryDays)[];
      for (const key of keys)
        days[key] = first("recovery", (rule) => rule.easyDays[key])?.value ?? days[key];
      // One number for the phase only counts when no principle ranks above it.
      const general = active.find(
        ({ rule }) =>
          rule.affects === "recovery" ||
          (rule.affects === "easyDays" && rule.phases[phase] !== null),
      )?.rule;
      if (general?.affects === "easyDays")
        for (const key of keys) days[key] = Math.max(days[key], general.phases[phase] ?? 0);
      return days;
    },
    /** Principles behind a kind of training, to explain a day. */
    reasons: (training: Training, phase: Phase) =>
      active
        .filter(({ key, rule }) =>
          rule.affects === "training"
            ? rule.training === training && !!rule.phases[phase]
            : key === listFor(training, phase)?.key,
        )
        .map(({ key }) => key),
  };
}
export type Decisions = ReturnType<typeof decisions>;
