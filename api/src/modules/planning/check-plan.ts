import type {
  Phase,
  PlanCheck,
  PlanSettings,
  Principle,
  PrincipleSource,
  Training,
} from "@forma/contracts";
import type { Ruled } from "./decisions";
import { easyPace } from "./paces";
import { type Counted, phaseNames, phases, samePresence } from "./rules";
import { beforeBlock, counts, easyDaysAfter } from "./schedule";
import { beforeRace, daysBetween, layWeeks, monday, planContext, type StoredDay } from "./weeks";

const names: Record<Training, string> = {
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

/** Reads the training from the day itself, so changed days count too. Past days have fixed paces. */
export function trainingOf({ kind, title, text, distanceM }: StoredDay): Training[] {
  const found: Training[] = [];
  const hard = kind !== "easy" && kind !== "rest" && kind !== "race";
  // A long steady run at 85–90% does the same work as long threshold reps.
  if (kind === "threshold" || kind === "steady" || (hard && /@\s*threshold/i.test(text)))
    found.push("threshold");
  if (/hill/i.test(title)) found.push("hills");
  if (/6x100m/.test(text) || /stride/i.test(title)) found.push("strides");
  if (hard && (/@\s*(100%\s*)?goal/i.test(text) || /race pace/i.test(title)))
    found.push("racePace");
  if (hard && /(@|at)\s*1(0[1-9]|[1-9]\d)\s*%/.test(`${title} ${text}`)) found.push("speed");
  if (kind === "steady" || (kind === "threshold" && distanceM >= 20000)) found.push("longFastRun");
  if (kind === "easy" && distanceM >= 16000) found.push("longRun");
  if (kind === "block") found.push("specialBlock");
  return found;
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const coaches: Record<PrincipleSource, string> = {
  own: "your own",
  davis: "John Davis",
  canova: "Renato Canova",
  bakken: "Marius Bakken",
};
const quoted = ({ title, source }: Pick<Principle, "title" | "source">) =>
  `“${title}” (${coaches[source]})`;

/** Lists where the plan misses a principle or a rule. Nothing here blocks the athlete. */
export function checkPlan(
  days: StoredDay[],
  settings: PlanSettings,
  principles: Principle[],
): PlanCheck[] {
  const context = planContext(settings, principles);
  const { decide, goal } = context;
  const checks: PlanCheck[] = [];
  const weeks = new Map<string, StoredDay[]>();
  for (const day of days) {
    const start = monday(day.localDate);
    weeks.set(start, [...(weeks.get(start) ?? []), day]);
  }
  // The first week can start in the middle.
  const firstOf = (start: string) => (start < settings.startsOn ? settings.startsOn : start);
  const isFull = (week: StoredDay[]) => week.filter(({ part }) => part === 1).length === 7;

  const events = days.filter(({ part, kind }) => part === 1 && counts(kind));
  for (const [i, next] of events.entries()) {
    const previous = events[i - 1];
    if (!previous) continue;
    const free = daysBetween(previous.localDate, next.localDate) - 1;
    const race = settings.races.find(({ localDate }) => localDate === next.localDate);
    const before = race ? beforeRace[race.priority] : next.kind === "block" ? beforeBlock : 0;
    const after = easyDaysAfter(previous.kind, decide.recovery(previous.phase));
    if (free >= Math.max(before, after)) continue;
    checks.push({
      localDate: next.localDate,
      message:
        after > free
          ? `${plural(free, "easy day")} after ${previous.title} instead of ${after}.`
          : `${plural(free, "easy day")} before ${next.title} instead of ${before}.`,
    });
  }

  const minutesOf = ({ distanceM }: StoredDay) => (distanceM * easyPace(context.paces)) / 60000;
  const tooLong = days.filter(
    (day) =>
      day.kind === "easy" &&
      !day.title.startsWith("Long") &&
      minutesOf(day) > decide.easyRun(day.phase).value + 1,
  );
  for (const day of tooLong)
    checks.push({
      localDate: day.localDate,
      message: `${day.title} takes about ${Math.round(minutesOf(day))} minutes. The longest easy run is ${decide.easyRun(day.phase).value}. Add an evening run instead.`,
    });

  const wantedKm = new Map(layWeeks(context).map((week) => [week.startsOn, week.targetKm]));
  let highest = settings.currentWeekKm;
  for (const [start, week] of weeks) {
    const phase = week[0]?.phase ?? "general";
    const km = week.reduce((sum, { distanceM }) => sum + distanceM, 0) / 1000;
    const wanted = wantedKm.get(start) ?? 0;
    // A few kilometres are too short for a run of their own.
    if (isFull(week) && wanted - km >= 6 && km < wanted * 0.92)
      checks.push({
        localDate: firstOf(start),
        message: `This week has ${Math.round(km)} of its ${Math.round(wanted)} km.${week.some(({ edited }) => edited) ? "" : " The rest doesn’t fit without longer easy runs."}`,
      });
    if (isFull(week)) {
      const { least, most } = decide.perWeek(phase);
      const inWeek = week.filter(({ part, kind }) => part === 1 && counts(kind));
      const races = inWeek.filter(({ kind }) => kind === "race").length;
      const workouts = inWeek.length - races;
      if (inWeek.length < least || (least > 1 && !workouts))
        checks.push({
          localDate: firstOf(start),
          message: `This week has ${plural(workouts, "workout")}${races ? ` and ${plural(races, "race")}` : ""}. The least is ${plural(least, "workout")}, or one less with a race.`,
        });
      if (inWeek.length > most)
        checks.push({
          localDate: firstOf(start),
          message: `This week has ${plural(inWeek.length, "hard day")}. The most is ${most}.`,
        });
    }
    if (km > settings.highestWeekKm * 1.05 && !week.some((day) => day.localDate === goal.localDate))
      checks.push({
        localDate: firstOf(start),
        message: `This week has ${Math.round(km)} km, above your highest week of ${settings.highestWeekKm} km.`,
      });
    else if (km > highest * 1.15)
      checks.push({
        localDate: firstOf(start),
        message: `Weekly distance goes up from ${Math.round(highest)} to ${Math.round(km)} km.`,
      });
    highest = Math.max(highest, km);
  }

  const toGoal = ({ localDate }: { localDate: string }) => daysBetween(localDate, goal.localDate);
  const lastWork = events.some((day) => {
    const left = toGoal(day);
    if (day.kind === "race") return left > 6 && left < 18;
    return trainingOf(day).includes("racePace") && left >= 10 && left <= 14;
  });
  if (!lastWork)
    checks.push({ message: "There is no race pace workout 10–14 days before the race." });

  for (const principle of decide.active) {
    const message = missed(principle);
    if (message)
      checks.push({ message, principle: { key: principle.key, title: principle.title } });
  }
  return checks;

  /** Says why a principle that is on is not followed. */
  function missed(principle: Ruled): string | null {
    const { rule, key } = principle;
    const other = (deciding?: string) =>
      decide.active.find((item) => item.key === deciding && item.key !== key);
    const inPhase = (phase: Phase) => days.filter((day) => day.phase === phase);
    const planned = phases.filter((phase) => inPhase(phase).length);
    switch (rule.affects) {
      case "training": {
        if (rule.training === "doubleThreshold")
          return phases.some((phase) => rule.phases[phase])
            ? "Forma plans one threshold workout a day for now."
            : null;
        const problems = planned.flatMap((phase) => {
          const value = rule.phases[phase];
          if (value === null) return [];
          const decided = decide.training(rule.training, phase);
          const winner = other(decided?.key);
          if (winner && !samePresence(value, decided?.value ?? null))
            return [`${quoted(winner)} decides instead.`];
          // A principle that says the same as a higher one is only checked once.
          if (winner && value === decided?.value) return [];
          const problem = presence(rule.training, value, phase, inPhase(phase));
          return problem ? [problem] : [];
        });
        return problems.length ? [...new Set(problems)].join(" ") : null;
      }
      case "workouts": {
        const winner = phases
          .filter((phase) => rule.phases[phase].trim())
          .map((phase) => other(decide.list(rule.training, phase)?.key))
          .find(Boolean);
        return winner
          ? `${quoted(winner)} is used instead. You can choose these workouts when you change a day.`
          : null;
      }
      case "mileage": {
        const winner = planned
          .filter((phase) => {
            const { startPercent, endPercent } = rule.phases[phase];
            const decided = decide.mileage(phase)?.value;
            return (
              startPercent !== null &&
              endPercent !== null &&
              (decided?.startPercent !== startPercent || decided.endPercent !== endPercent)
            );
          })
          .map((phase) => other(decide.mileage(phase)?.key))
          .find(Boolean);
        return winner ? `${quoted(winner)} decides instead.` : null;
      }
      case "easyDays": {
        const winner = decide.active.find((item) => item.rule.affects === "recovery");
        const fewer = planned.some(
          (phase) => decide.recovery(phase).workout < (rule.phases[phase] ?? 0),
        );
        return winner && fewer ? `${quoted(winner)} decides instead.` : null;
      }
      case "easyRun": {
        const winner = planned
          .filter((phase) => (rule.phases[phase] ?? Infinity) < decide.easyRun(phase).value)
          .map((phase) => other(decide.easyRun(phase).key))
          .find(Boolean);
        return winner ? `${quoted(winner)} decides instead.` : null;
      }
      case "phaseWeeks": {
        const length = (phase: Phase) =>
          new Set(inPhase(phase).map(({ localDate }) => monday(localDate))).size;
        const problems = phases.flatMap((phase) => {
          const wanted = decide.phaseWeeks(phase)?.key === key ? rule.phases[phase] : null;
          const weeksIn = length(phase);
          return wanted === null || weeksIn === wanted
            ? []
            : [`${phaseNames[phase]} has ${plural(weeksIn, "week")} instead of ${wanted}.`];
        });
        return problems.length ? problems.join(" ") : null;
      }
      default:
        // Recovery and the number of workouts are checked day by day above.
        return null;
    }
  }

  function presence(training: Training, value: Counted, phase: Phase, inPhase: StoredDay[]) {
    const matches = inPhase.filter((day) => day.part === 1 && trainingOf(day).includes(training));
    const where = phaseNames[phase];
    if (value === 0)
      return matches[0]
        ? `${where} has ${names[training]}, for example ${matches[0].title}.`
        : null;
    if (!matches.length) return `${where} has no ${names[training].replace(/^an? /, "")}.`;
    // A special block happens once, not every week.
    if (value === "include" || training === "specialBlock") return null;
    const normal = [...weeks.entries()].filter(
      ([, week]) =>
        week[0]?.phase === phase && isFull(week) && !week.some(({ kind }) => kind === "race"),
    );
    const enough = normal.filter(
      ([start]) => matches.filter(({ localDate }) => monday(localDate) === start).length >= value,
    );
    return enough.length < normal.length
      ? `${where} has ${names[training]} ${value > 1 ? `${value} times a week ` : ""}in ${enough.length} of ${plural(normal.length, "week")} without a race.`
      : null;
  }
}
