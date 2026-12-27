import {
  type AnswerFitness,
  type EditDay,
  type EditTimes,
  type Plan,
  type PlanSettings,
  type Plans,
  planSettingsSchema,
  type SwapDays,
  type TrainingSettings,
  trainingSettingsSchema,
} from "@forma/contracts";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { z } from "zod";
import { dateInZagreb, offset, todayInZagreb } from "../../../common/dates";
import type { PrismaClient } from "../../../generated/prisma/client";
import { include, segments, summarize } from "../../activities/runs/summary";
import { Database } from "../../database/database";
import { easierWeek } from "../analysis/completed";
import { readFitness } from "../analysis/fitness";
import type { FinishedRun } from "../analysis/intensity";
import { presentPlan } from "../analysis/present-plan";
import { recentKm } from "../analysis/recent-km";
import { buildPlan } from "../builder/build-plan";
import { easeWeek } from "../edits/ease-week";
import { editDay } from "../edits/edit-day";
import { editTimes } from "../edits/edit-times";
import { type EditablePlan, freeze, type PlanEdit } from "../edits/plan-edit";
import { swapDays } from "../edits/swap-days";
import { goalRace } from "../paces/paces";
import { onlyDraft, type PlanRow, stale, toRow, toStored, withDays } from "../storage/plan-rows";
import { fromPlan, keepTimes, settingsId, storeSettings } from "../storage/settings-row";
import { PrinciplesService } from "./principles.service";

const notArchived = { state: { not: "ARCHIVED" } } as const;

/** What the saved settings say about race times. The first ones had none. */
const { timesS, fitnessAnsweredOn } = trainingSettingsSchema.shape;
const savedTimesSchema = z.object({ timesS: timesS.optional(), fitnessAnsweredOn }).catch({});

async function finishedSince(db: PrismaClient, from: string): Promise<FinishedRun[]> {
  const activities = await db.importedActivity.findMany({
    where: { localDate: { gte: new Date(from) } },
    include,
    orderBy: { startedAt: "asc" },
  });
  return activities.map((row) => ({ activity: summarize(row), segments: segments(row) }));
}

/** What a new draft keeps: past days with their paces, and days the athlete changed. */
function keptDays(base: PlanRow | undefined, today: string) {
  if (!base) return [];
  const before = planSettingsSchema.parse(base.settings);
  const all = base.days.map(toStored);
  // A change to one run keeps the other run of that day too.
  const changed = new Set(all.filter(({ edited }) => edited).map(({ localDate }) => localDate));
  return all
    .filter(
      ({ kind, localDate }) => kind !== "race" && (changed.has(localDate) || localDate < today),
    )
    .map((day) => (day.localDate < today ? freeze(day, before) : day));
}

@Injectable()
export class PlansService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(PrinciplesService) private readonly principles: PrinciplesService,
  ) {}

  /** The draft and the approved plan, each with its paces, checks and finished runs. */
  async current(): Promise<Plans> {
    const localDate = todayInZagreb();
    return this.database.run(async (db) => {
      const [rows, principles, recent, account, saved] = await Promise.all([
        db.trainingPlan.findMany({ where: notArchived, include: withDays }),
        this.principles.list(),
        recentKm(db, localDate),
        db.garminAccount.findFirst({ orderBy: { lastSuccessfulPullAt: "desc" } }),
        db.trainingSettings.findUnique({ where: { id: settingsId } }),
      ]);
      const settings = rows.map((row) => planSettingsSchema.parse(row.settings));
      // Fitness looks back eight weeks, and a plan to its first day.
      const from = [offset(localDate, -56), ...settings.map(({ startsOn }) => startsOn)].sort()[0];
      const finished = await finishedSince(db, from ?? localDate);
      const runs = finished.map(({ activity }) => activity);
      const pull = account?.lastSuccessfulPullAt;
      const until = [localDate, pull ? dateInZagreb(pull) : "2000-01-01"].sort()[0] ?? localDate;
      const plan = (state: Plan["state"]) => {
        const row = rows.find((item) => item.state === state);
        return row ? presentPlan(row, state, principles, { finished, until }) : null;
      };
      const [draft, approved] = [plan("DRAFT"), plan("APPROVED")];
      const values = savedTimesSchema.parse(saved?.values ?? {});
      const timesS = values.timesS ?? (draft ?? approved)?.settings.timesS;
      const stored = rows.find(({ state }) => state === "APPROVED")?.days.map(toStored) ?? [];
      return {
        localDate,
        draft,
        approved,
        recent,
        // A draft that is easier already needs no second suggestion.
        easierWeek:
          approved && !draft
            ? easierWeek(stored, approved.settings, approved.results, runs, localDate, until)
            : null,
        fitness:
          timesS && Object.keys(timesS).length
            ? readFitness(runs, timesS, localDate, values.fitnessAnsweredOn)
            : null,
      };
    });
  }

  /** Builds a new draft. Past days and days the athlete changed stay from the current plan. */
  async build(settings: PlanSettings): Promise<Plans> {
    const today = todayInZagreb();
    if (goalRace(settings).localDate <= today)
      throw new BadRequestException({
        code: "pastRace",
        message: "The A race must be in the future.",
      });
    const principles = await this.principles.list();
    await this.database.run(async (db) => {
      const rows = await db.trainingPlan.findMany({ where: notArchived, include: withDays });
      const base = rows.find(({ state }) => state === "DRAFT") ?? rows[0];
      const days = buildPlan(settings, principles, keptDays(base, today));
      try {
        await db.$transaction(async (tx) => {
          await tx.trainingPlan.deleteMany({ where: { state: "DRAFT" } });
          await tx.trainingPlan.create({
            data: { settings, days: { createMany: { data: days.map(toRow) } } },
          });
          // The plan form starts from Settings, so both keep the last answer.
          await storeSettings(tx, fromPlan(settings));
        });
      } catch (error) {
        throw onlyDraft(error);
      }
    });
    return this.current();
  }

  async editDay(id: string, input: EditDay): Promise<Plans> {
    const principles = await this.principles.list();
    return this.change(id, input.revision, (plan) => editDay(plan, input, principles));
  }

  swap(id: string, input: SwapDays): Promise<Plans> {
    return this.change(id, input.revision, (plan) => swapDays(plan, input));
  }

  editTimes(id: string, input: EditTimes): Promise<Plans> {
    return this.change(id, input.revision, (plan) => editTimes(plan, input));
  }

  /**
   * Uses the suggested times, or puts the question off. An approved plan is final, so new times
   * open a draft of it.
   */
  async answerFitness({ timesS }: AnswerFitness): Promise<Plans> {
    const { draft, approved, localDate } = await this.current();
    const plan = draft ?? approved;
    if (plan && timesS) {
      const isOver = plan.settings.races.every((race) => race.localDate < localDate);
      const open = isOver
        ? null
        : plan.state === "DRAFT"
          ? plan
          : (await this.adjust(plan.id, plan.revision)).draft;
      if (open) {
        const { goalTimeS } = open.settings;
        await this.editTimes(open.id, { revision: open.revision, timesS, goalTimeS });
      }
    }
    await this.database.run(async (db) => {
      const row = await db.trainingSettings.findUnique({ where: { id: settingsId } });
      const known = row
        ? trainingSettingsSchema.parse({ timesS: {}, ...Object(row.values) })
        : plan && fromPlan(plan.settings);
      if (!known) return;
      const change: Partial<TrainingSettings> = {
        fitnessAnsweredOn: localDate,
        ...(timesS && { timesS }),
      };
      await storeSettings(db, { ...known, ...change }, change);
    });
    return this.current();
  }

  /** Copies the approved plan into a draft with an easier coming week. */
  async ease(id: string, revision: number): Promise<Plans> {
    const { easierWeek: suggestion } = await this.current();
    if (!suggestion) throw stale();
    const { draft } = await this.adjust(id, revision);
    if (!draft) throw stale();
    return this.change(draft.id, draft.revision, (plan) => easeWeek(plan, suggestion));
  }

  /** Makes the draft the plan to follow. The old plan is kept, but no longer shown. */
  async approve(id: string, revision: number): Promise<Plans> {
    await this.database.run((db) =>
      db.$transaction(async (tx) => {
        await tx.trainingPlan.updateMany({
          where: { state: "APPROVED" },
          data: { state: "ARCHIVED" },
        });
        const { count } = await tx.trainingPlan.updateMany({
          where: { id, revision, state: "DRAFT" },
          data: { state: "APPROVED", approvedAt: new Date(), revision: { increment: 1 } },
        });
        if (!count) throw stale();
      }),
    );
    return this.current();
  }

  /** Copies the approved plan into a draft. It stays active until the draft is approved. */
  async adjust(id: string, revision: number): Promise<Plans> {
    await this.database.run(async (db) => {
      const row = await db.trainingPlan.findFirst({
        where: { id, revision, state: "APPROVED" },
        include: withDays,
      });
      if (!row) throw stale();
      const days = row.days.map(({ planId: _, ...day }) => day);
      try {
        await db.trainingPlan.create({
          data: {
            settings: planSettingsSchema.parse(row.settings),
            days: { createMany: { data: days } },
          },
        });
      } catch (error) {
        throw onlyDraft(error);
      }
    });
    return this.current();
  }

  async discard(id: string): Promise<Plans> {
    await this.database.run(async (db) => {
      const { count } = await db.trainingPlan.deleteMany({ where: { id, state: "DRAFT" } });
      if (!count)
        throw new NotFoundException({
          code: "missingDraft",
          message: "This draft was already approved or discarded.",
        });
    });
    return this.current();
  }

  /** Replaces the given dates of a draft, unless it changed in the meantime. */
  private async change(
    id: string,
    revision: number,
    edit: (plan: EditablePlan) => PlanEdit,
  ): Promise<Plans> {
    await this.database.run(async (db) => {
      const row = await db.trainingPlan.findFirst({
        where: { id, ...notArchived },
        include: withDays,
      });
      if (row?.state === "APPROVED")
        throw new ConflictException({
          code: "approvedPlan",
          message: "This plan is approved. Choose Adjust plan to change it.",
        });
      if (row?.revision !== revision) throw stale();
      const { settings, days, dates } = edit({
        settings: planSettingsSchema.parse(row.settings),
        days: row.days.map(toStored),
      });
      await db.$transaction(async (tx) => {
        const { count } = await tx.trainingPlan.updateMany({
          where: { id, revision, state: row.state },
          data: { revision: { increment: 1 }, ...(settings && { settings }) },
        });
        if (!count) throw stale();
        // Only new race times change the settings of a plan.
        if (settings) await keepTimes(tx, settings);
        await tx.planDay.deleteMany({
          where: { planId: id, localDate: { in: dates.map((date) => new Date(date)) } },
        });
        await tx.planDay.createMany({ data: days.map((day) => ({ ...toRow(day), planId: id })) });
      });
    });
    return this.current();
  }
}
