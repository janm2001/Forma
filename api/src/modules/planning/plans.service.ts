import {
  dayKindSchema,
  type EditDay,
  type EditTimes,
  type Plan,
  type Phase,
  type PlanDay,
  type PlanSettings,
  type Plans,
  type Principle,
  phaseSchema,
  planSettingsSchema,
  type SwapDays,
} from "@forma/contracts";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { PlanDay as DayRow, Prisma, TrainingPlan } from "../../generated/prisma/client";
import { Database } from "../database/database";
import { todayInZagreb } from "../intervals/calendar";
import { buildPlan } from "./build-plan";
import { checkPlan } from "./check-plan";
import { decisions } from "./decisions";
import { planLegend } from "./legend";
import { planOptions } from "./options";
import {
  crossTitle,
  distanceOf,
  durationOf,
  easyPace,
  goalRace,
  longestEasyKm,
  nameWorkout,
  type Paces,
  paceAt,
  pacesOf,
  readWorkout,
  resolveText,
} from "./paces";
import { PrinciplesService } from "./principles.service";
import { recentKm } from "./recent-km";
import { fromPlan, keepTimes } from "./settings.service";
import { metresOf, type StoredDay } from "./weeks";

type Row = TrainingPlan & { days: DayRow[] };
const withDays = {
  days: { orderBy: [{ localDate: "asc" }, { part: "asc" }] },
} satisfies Prisma.TrainingPlanInclude;

const stale = () =>
  new ConflictException({
    code: "stalePlan",
    message: "This plan changed since you opened it. Reload the page before changing it.",
  });
/** Two requests at once would leave two drafts. The database only allows one. */
const onlyDraft = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "P2002" ? stale() : error;
const fixedDay = (message: string) => new ConflictException({ code: "fixedDay", message });

const toStored = ({ planId: _, localDate, part, phase, kind, ...day }: DayRow): StoredDay => ({
  ...day,
  localDate: localDate.toISOString().slice(0, 10),
  part: part === 2 ? 2 : 1,
  phase: phaseSchema.parse(phase),
  kind: dayKindSchema.parse(kind),
});
const toRow = (day: StoredDay) => ({ ...day, localDate: new Date(day.localDate) });

/** Writes the paces of a day into its text, so later race times don't change it. */
const freeze = (day: StoredDay, settings: PlanSettings): StoredDay => ({
  ...day,
  text: resolveText(day.text, pacesOf(settings)),
});

@Injectable()
export class PlansService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(PrinciplesService) private readonly principles: PrinciplesService,
  ) {}

  /** The draft and the approved plan, each with its paces and checks. */
  async current(): Promise<Plans> {
    const localDate = todayInZagreb();
    return this.database.run(async (db) => {
      const [rows, principles, recent] = await Promise.all([
        db.trainingPlan.findMany({ where: { state: { not: "ARCHIVED" } }, include: withDays }),
        this.principles.list(),
        recentKm(db, localDate),
      ]);
      const plan = (state: Plan["state"]) => {
        const row = rows.find((item) => item.state === state);
        return row ? present(row, state, principles) : null;
      };
      return { localDate, draft: plan("DRAFT"), approved: plan("APPROVED"), recent };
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
      const rows = await db.trainingPlan.findMany({
        where: { state: { not: "ARCHIVED" } },
        include: withDays,
      });
      const base = rows.find(({ state }) => state === "DRAFT") ?? rows[0];
      const before = base && planSettingsSchema.parse(base.settings);
      const all = base?.days.map(toStored) ?? [];
      // A change to one run keeps the other run of that day too.
      const changed = new Set(all.filter(({ edited }) => edited).map(({ localDate }) => localDate));
      const kept = before
        ? all
            .filter(
              ({ kind, localDate }) =>
                kind !== "race" && (changed.has(localDate) || localDate < today),
            )
            .map((day) => (day.localDate < today ? freeze(day, before) : day))
        : [];
      const days = buildPlan(settings, principles, kept);
      const values = fromPlan(settings);
      try {
        await db.$transaction([
          db.trainingPlan.deleteMany({ where: { state: "DRAFT" } }),
          db.trainingPlan.create({
            data: { settings, days: { createMany: { data: days.map(toRow) } } },
          }),
          // The plan form starts from Settings, so both keep the last answer.
          db.trainingSettings.upsert({
            where: { id: 1 },
            create: { values },
            update: { values, revision: { increment: 1 } },
          }),
        ]);
      } catch (error) {
        throw onlyDraft(error);
      }
    });
    return this.current();
  }

  /** Changes one run. The evening run of an easy or threshold day can be added and removed. */
  async editDay(
    id: string,
    { revision, localDate, part, kind, text, onlyRun }: EditDay,
  ): Promise<Plans> {
    const principles = await this.principles.list();
    return this.change(id, revision, ({ settings, days }) => {
      const same = this.openDay(days, localDate);
      const [first] = same;
      const isBlock = first?.kind === "block";
      const isEvening = part === 2 && !isBlock;
      const day = same.find((item) => item.part === part) ?? first;
      if (!day || (kind === "block" && !isBlock))
        throw fixedDay("A special block has two workouts. Swap days to move it.");
      if (isEvening && kind !== "easy" && kind !== "rest")
        throw fixedDay("An evening run can only be easy.");
      if (isEvening && first?.kind === "rest")
        throw fixedDay("This is a rest day. Change it to an easy run first.");
      if (onlyRun && (isBlock || isEvening))
        throw fixedDay("Change the first run of the day to make it the only one.");
      const dates = [localDate];
      const others = same.filter((item) => item.part !== part);
      if (isEvening && kind === "rest")
        return { days: others.map((item) => ({ ...item, edited: true })), dates };
      const paces = pacesOf(settings);
      const planned = kind === "rest" ? "" : text;
      const workout = readWorkout(planned, paces);
      const steps = workout?.definition.steps ?? [];
      const problem = workout?.warnings.find(({ code }) => code !== "missingPace");
      if (problem || (kind !== "rest" && !steps.length))
        throw new BadRequestException({
          code: "unreadableWorkout",
          message: `${problem?.message ?? "Enter a workout."} Paces can be @3:20/km, @goal, @threshold, @10k or @95% 10k.`,
        });
      const isCross = kind === "cross";
      const distanceM = isCross ? 0 : distanceOf(steps, paces);
      const next = { text: planned, distanceM, edited: true };
      // Other reps or kilometres leave it the same workout, with the same reason.
      if (
        !isCross &&
        !(onlyRun && others.length) &&
        day.part === part &&
        kind === day.kind &&
        shapeOf(planned) === shapeOf(day.text)
      ) {
        const title = resized(day, nameWorkout(planned, steps), paces);
        return { days: [...others, { ...day, ...next, title }], dates };
      }
      const option = planOptions(settings, principles).find((item) => item.text === planned);
      const changed: StoredDay = {
        ...day,
        ...next,
        // A block that becomes another workout has one part.
        part: isEvening || kind === "block" ? part : 1,
        kind,
        title:
          kind === "block"
            ? day.title
            : kind === "rest"
              ? "Rest"
              : isCross
                ? crossTitle(settings.crossTraining.sport, durationOf(steps, paces))
                : (option?.title ?? nameWorkout(planned, steps)),
        why: day.part === part ? "You changed this day." : "You added this run.",
        link: null,
        principleKeys: [],
      };
      const keepsOthers = kind === "block" || (!isBlock && kind !== "rest" && !onlyRun);
      return { days: [...(keepsOthers ? others : []), changed], dates };
    });
  }

  /** Moves everything on one day to another day and back. */
  swap(id: string, { revision, from, to }: SwapDays): Promise<Plans> {
    return this.change(id, revision, ({ days }) => {
      const [first, second] = [this.openDay(days, from), this.openDay(days, to)];
      if (from === to) throw fixedDay("Choose two different days.");
      const move = (items: StoredDay[], target?: StoredDay) =>
        items.map(
          (day): StoredDay => ({
            ...day,
            localDate: target?.localDate ?? day.localDate,
            phase: target?.phase ?? day.phase,
            edited: true,
          }),
        );
      return { days: [...move(first, second[0]), ...move(second, first[0])], dates: [from, to] };
    });
  }

  /** New race times change the pace of every coming workout. */
  editTimes(id: string, { revision, timesS, goalTimeS }: EditTimes): Promise<Plans> {
    const today = todayInZagreb();
    return this.change(id, revision, ({ settings, days }) => {
      const next = { ...settings, timesS, goalTimeS };
      const paces = pacesOf(next);
      return {
        settings: next,
        dates: days.map(({ localDate }) => localDate),
        days: days.map((day) =>
          day.localDate < today
            ? freeze(day, settings)
            : day.text && day.kind !== "cross"
              ? {
                  ...day,
                  distanceM: distanceOf(
                    readWorkout(day.text, paces)?.definition.steps ?? [],
                    paces,
                  ),
                }
              : day,
        ),
      };
    });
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

  /** The parts of a day that can still change. */
  private openDay(days: StoredDay[], localDate: string) {
    const same = days.filter((day) => day.localDate === localDate);
    if (!same.length) throw fixedDay("This day is not in the plan.");
    if (localDate < todayInZagreb()) throw fixedDay("Past days can’t be changed.");
    if (same.some(({ kind }) => kind === "race"))
      throw fixedDay("Change the races of the plan to move a race.");
    return same;
  }

  /** Replaces the given dates of a draft, unless it changed in the meantime. */
  private async change(
    id: string,
    revision: number,
    edit: (plan: { settings: PlanSettings; days: StoredDay[] }) => {
      days: StoredDay[];
      dates: string[];
      settings?: PlanSettings;
    },
  ): Promise<Plans> {
    await this.database.run(async (db) => {
      const row = await db.trainingPlan.findFirst({
        where: { id, state: { not: "ARCHIVED" } },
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

/** The text without its reps and kilometres. */
const shapeOf = (text: string) => text.replace(/\d+(?=\s*[x×])|\d+(\.\d+)?(?=\s*km\b)/gi, "#");
/** Puts the new reps or kilometres into a title such as “Hills 12×200 m”. */
function resized({ title, text }: StoredDay, name: string, paces: Paces) {
  const before = nameWorkout(text, readWorkout(text, paces)?.definition.steps ?? []);
  const at = title.toLowerCase().indexOf(before.toLowerCase());
  if (at < 0) return title;
  return `${title.slice(0, at)}${at ? name.replace(/^Easy/, "easy") : name}${title.slice(at + before.length)}`;
}

function present(row: Row, state: Plan["state"], principles: Principle[]): Plan {
  const settings = planSettingsSchema.parse(row.settings);
  const paces = pacesOf(settings);
  const days = row.days.map(toStored);
  const { easyRun } = decisions(principles, goalRace(settings).race);
  const longest = (phase: Phase) => longestEasyKm(easyRun(phase).value, paces);
  const titles = new Map(principles.map(({ key, title }) => [key, title]));
  const raceDuration = ({ localDate, distanceM }: Pick<StoredDay, "localDate" | "distanceM">) => {
    const race = settings.races.find((item) => item.localDate === localDate);
    if (!race) return 0;
    const raceM = metresOf(race, { paces });
    const pace = paceAt(raceM, paces.current);
    return Math.round((raceM * pace + (distanceM - raceM) * easyPace(paces)) / 1000);
  };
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
    days: days.map(({ principleKeys, ...day }): PlanDay => {
      const steps = readWorkout(day.text, paces)?.definition.steps ?? [];
      return {
        ...day,
        resolvedText: resolveText(day.text, paces),
        steps,
        durationS: day.kind === "race" ? raceDuration(day) : durationOf(steps, paces),
        // A principle can be deleted after the plan was built.
        principles: principleKeys.flatMap((key) => {
          const title = titles.get(key);
          return title ? [{ key, title }] : [];
        }),
      };
    }),
    checks: checkPlan(days, settings, principles),
    options: planOptions(settings, principles),
  };
}
