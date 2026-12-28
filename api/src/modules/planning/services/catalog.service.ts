import {
  type Catalog,
  type CatalogQuery,
  type PlannedRace,
  type PlanSettings,
  planSettingsSchema,
  raceDistanceM,
  type TrainingSettings,
} from "@forma/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { todayInZagreb } from "../../../common/dates";
import { include, summarize } from "../../activities/runs/summary";
import { Database } from "../../database/database";
import { catalogWorkouts, phaseOn } from "../analysis/catalog";
import { planContext } from "../builder/plan-context";
import { currentPaces, goalRace } from "../paces/paces";
import { toStored, withDays } from "../storage/plan-rows";
import { PrinciplesService } from "./principles.service";
import { SettingsService } from "./settings.service";

/** Settings for a race without a plan. Its goal is the time the athlete can run now. */
function settingsFor(race: PlannedRace, values: TrainingSettings, today: string): PlanSettings {
  const { currentWeekKm, highestWeekKm, crossTraining, timesS } = values;
  return {
    races: [{ name: race, localDate: today, race, priority: "A" }],
    goalTimeS: Math.round((currentPaces(timesS)[race] * raceDistanceM[race]) / 1000),
    timesS,
    currentWeekKm,
    highestWeekKm,
    crossTraining,
    startsOn: today,
    sick: [],
  };
}

@Injectable()
export class CatalogService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(PrinciplesService) private readonly principles: PrinciplesService,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  /** Every workout for a race. Without a race it is the one of the current plan. */
  async read({ race: asked }: CatalogQuery): Promise<Catalog> {
    const today = todayInZagreb();
    const [principles, { values }, [rows, runs]] = await Promise.all([
      this.principles.list(),
      this.settings.read(),
      this.database.run((db) =>
        Promise.all([
          db.trainingPlan.findMany({
            where: { state: { not: "ARCHIVED" } },
            include: withDays,
          }),
          db.importedActivity.findMany({
            // A run without reps can't be compared with a workout.
            where: { intervals: { some: { role: "work" } } },
            include,
            orderBy: { startedAt: "desc" },
          }),
        ]),
      ),
    ]);
    const plans = rows
      // The approved plan is the one the athlete follows.
      .sort((a, b) => a.state.localeCompare(b.state))
      .map((row) => ({ row, settings: planSettingsSchema.parse(row.settings) }));
    const race = asked ?? (plans[0] ? goalRace(plans[0].settings).race : "10k");
    const plan = plans.find((item) => goalRace(item.settings).race === race);
    const hasTimes = values && Object.keys(values.timesS).length > 0;
    const settings = plan?.settings ?? (hasTimes ? settingsFor(race, values, today) : null);
    if (!settings) return { race, phase: null, workouts: [] };
    const phase = plan ? phaseOn(plan.row.days.map(toStored), today) : null;
    return {
      race,
      phase,
      workouts: catalogWorkouts(planContext(settings, principles), runs.map(summarize), today),
    };
  }
}
