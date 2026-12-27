import {
  type Phase,
  type Plan,
  type PlanDay,
  type PlanSettings,
  type PlanWeek,
  type Principle,
  planSettingsSchema,
} from "@forma/contracts";
import { monday } from "../../../common/dates";
import { metresOf, type StoredDay } from "../builder/plan-context";
import { checkPlan } from "../checks/check-plan";
import { planLegend } from "../paces/legend";
import {
  durationOf,
  easyPace,
  goalRace,
  longestEasyKm,
  type Paces,
  paceAt,
  pacesOf,
  readWorkout,
  resolveText,
} from "../paces/paces";
import { decisions } from "../principles/decisions";
import { type PlanRow, toStored } from "../storage/plan-rows";
import { planOptions } from "../workouts/options";
import { dayResults } from "./completed";
import {
  addTo,
  type FinishedRun,
  finishedIntensity,
  noRunning,
  plannedIntensity,
  raceIntensity,
} from "./intensity";

/** What the watch recorded, and the last day an import covers. */
interface Finished {
  finished: FinishedRun[];
  until: string;
}

/** A race with its warm-up and cool-down. */
function raceParts(
  { localDate, distanceM }: Pick<StoredDay, "localDate" | "distanceM">,
  settings: PlanSettings,
  paces: Paces,
) {
  const race = settings.races.find((item) => item.localDate === localDate);
  if (!race) return null;
  const raceM = metresOf(race, { paces });
  const isGoal = race.priority === "A";
  const paceSPerKm = paceAt(raceM, paces.current);
  return {
    race: { paceSPerKm, isGoal, seconds: (raceM * paceSPerKm) / 1000 },
    easyS: ((distanceM - raceM) * easyPace(paces)) / 1000,
  };
}

function intensityOf(day: StoredDay, settings: PlanSettings, paces: Paces) {
  if (day.kind === "cross") return noRunning();
  const parts = day.kind === "race" && raceParts(day, settings, paces);
  return parts ? raceIntensity(parts.race, parts.easyS, paces) : plannedIntensity(day.text, paces);
}

const metres = (list: { distanceM: number | null }[]) =>
  Math.round(list.reduce((sum, { distanceM }) => sum + (distanceM ?? 0), 0));

/** Kilometres and intensity of each week, planned and done. */
function presentWeeks(
  days: StoredDay[],
  settings: PlanSettings,
  paces: Paces,
  { finished, until }: Finished,
): PlanWeek[] {
  const starts = [...new Set(days.map(({ localDate }) => monday(localDate)))];
  return starts.map((startsOn) => {
    const planned = days.filter(({ localDate }) => monday(localDate) === startsOn);
    const runs = finished.filter(({ activity }) => monday(activity.localDate) === startsOn);
    const hasPast = planned.some(({ localDate }) => localDate < until);
    return {
      startsOn,
      distanceM: metres(planned),
      planned: planned.map((day) => intensityOf(day, settings, paces)).reduce(addTo, noRunning()),
      done:
        hasPast || runs.length
          ? {
              distanceM: metres(runs.map(({ activity }) => activity)),
              ...runs.map((run) => finishedIntensity(run, paces)).reduce(addTo, noRunning()),
            }
          : null,
    };
  });
}

function presentDay(
  { principleKeys, ...day }: StoredDay,
  settings: PlanSettings,
  paces: Paces,
  titles: Map<string, string>,
): PlanDay {
  const steps = readWorkout(day.text, paces)?.definition.steps ?? [];
  const parts = day.kind === "race" ? raceParts(day, settings, paces) : null;
  return {
    ...day,
    resolvedText: resolveText(day.text, paces),
    steps,
    durationS: parts ? Math.round(parts.race.seconds + parts.easyS) : durationOf(steps, paces),
    // A principle can be deleted after the plan was built.
    principles: principleKeys.flatMap((key) => {
      const title = titles.get(key);
      return title ? [{ key, title }] : [];
    }),
  };
}

/** A stored plan with everything a page shows about it. */
export function presentPlan(
  row: PlanRow,
  state: Plan["state"],
  principles: Principle[],
  { finished, until }: Finished,
): Plan {
  const settings = planSettingsSchema.parse(row.settings);
  const paces = pacesOf(settings);
  const days = row.days.map(toStored);
  const { race, localDate: raceDate } = goalRace(settings);
  const { easyRun } = decisions(principles, race);
  const longest = (phase: Phase) => longestEasyKm(easyRun(phase).value, paces);
  const titles = new Map(principles.map(({ key, title }) => [key, title]));
  const firstDay = days[0]?.localDate ?? settings.startsOn;
  const inPlan = finished.filter(
    ({ activity: { localDate } }) => localDate >= firstDay && localDate <= raceDate,
  );
  const runs = inPlan.map(({ activity }) => activity);
  return {
    id: row.id,
    state,
    revision: row.revision,
    settings,
    pacesSPerKm: paces.current,
    goalPaceSPerKm: paces.goal,
    legend: planLegend(days, settings),
    longestEasyKm: {
      general: longest("general"),
      supportive: longest("supportive"),
      specific: longest("specific"),
    },
    days: days.map((day) => presentDay(day, settings, paces, titles)),
    weeks: presentWeeks(days, settings, paces, { finished: inPlan, until }),
    results: dayResults(days, settings, runs, until),
    checks: checkPlan(days, settings, principles),
    options: planOptions(settings, principles),
  };
}
