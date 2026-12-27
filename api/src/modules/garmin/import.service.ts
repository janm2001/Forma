import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import {
  type ImportRange,
  type ImportStatus,
  type Intent,
  isImporting,
  type RaceTimes,
  type Surface,
  stepsSchema,
  type WorkSet,
} from "@forma/contracts";
import {
  HttpException,
  Inject,
  Injectable,
  type OnModuleDestroy,
  ServiceUnavailableException,
} from "@nestjs/common";
import { z } from "zod";
import { bestTimes } from "../activities/best-times";
import { effortOf } from "../activities/effort";
import { intentFromName, interpret } from "../activities/interpret";
import { behindBest, surelyRace } from "../activities/races";
import { hasSlowReps, mainOf } from "../activities/summary";
import { Database } from "../database/database";
import { storageFailure } from "../database/failure";
import { todayInZagreb } from "../intervals/calendar";
import { IntervalsService } from "../intervals/intervals.service";
import { offset } from "../intervals/overview";
import { decodeActivity } from "./fit";
import { type GarminActivity, GarminService, garminPage } from "./garmin.service";

type Client = NonNullable<Database["client"]>;
const parallelReads = 4;
const surfaces: Record<string, Surface> = {
  treadmill_running: "treadmill",
  track_running: "track",
  trail_running: "trail",
};
const prescriptionSchema = z.object({ definition: z.object({ steps: stepsSchema }) });

// Days before today. Runs older than a year are never read.
const daysBack: Record<ImportRange, number> = { recent: 89, year: 364 };
const mostFailures = 50;
// A connection that is down should not turn a whole year into summaries.
const mostInARow = 8;

const codeOf = (error: unknown) =>
  error instanceof ServiceUnavailableException
    ? (error.getResponse() as { code?: string }).code
    : undefined;
/** These would fail for every other run too. */
const stopsImport = (error: unknown) =>
  ["limited", "rejected", "missing"].includes(codeOf(error) ?? "");

/** What every run of one import needs. */
interface Pull {
  db: Client;
  start: string;
  end: string;
  bests: RaceTimes;
  signal: AbortSignal;
  // Runs in a row that Garmin gave no original for.
  unavailable: number;
}
const blank = (range: ImportRange, state: ImportStatus["state"]): ImportStatus => ({
  state,
  range,
  total: null,
  checked: 0,
  imported: 0,
  existing: 0,
  summaryOnly: 0,
  duplicates: 0,
  races: 0,
  notes: 0,
  failed: 0,
  failures: [],
  message: null,
});

@Injectable()
export class GarminImport implements OnModuleDestroy {
  status = blank("recent", "idle");
  private stopping?: AbortController;
  // Garmin gives no numbers for its limit, so each wait is longer.
  private readonly waitsS = [60, 120, 300];

  constructor(
    @Inject(GarminService) private readonly garmin: GarminService,
    @Inject(IntervalsService) private readonly intervals: IntervalsService,
    @Inject(Database) private readonly database: Database,
  ) {}

  onModuleDestroy() {
    this.stopping?.abort();
  }

  /** Starts an import and answers at once. A year of runs takes minutes. */
  async start(range: ImportRange): Promise<ImportStatus> {
    if (isImporting(this.status)) return this.status;
    const db = this.database.client;
    if (!db) throw storageFailure();
    const stopping = new AbortController();
    this.stopping = stopping;
    const status = blank(range, "listing");
    this.status = status;
    try {
      // Fail on a missing table or database before contacting Garmin.
      await db.garminAccount.count();
    } catch (error) {
      this.status = blank(range, "idle");
      throw storageFailure(error);
    }
    void this.pull(db, range, stopping.signal).then(
      () => {
        status.state = "done";
      },
      (error) => {
        status.state = stopping.signal.aborted ? "stopped" : "failed";
        status.message = stopping.signal.aborted
          ? "Import stopped. Saved runs stay. Start it again to continue."
          : `${this.reason(error)} Saved runs stay. Start the import again to continue.`;
      },
    );
    return status;
  }

  stop(): ImportStatus {
    this.stopping?.abort();
    return this.status;
  }

  private reason(error: unknown) {
    const failure = error instanceof HttpException ? error : storageFailure(error);
    return (failure.getResponse() as { message: string }).message;
  }

  /** Repeats one request to Garmin after a rate limit, up to three times. */
  private async patiently<T>(work: () => Promise<T>, signal: AbortSignal): Promise<T> {
    for (const [i, waitS] of this.waitsS.entries()) {
      signal.throwIfAborted();
      try {
        return await work();
      } catch (error) {
        if (codeOf(error) !== "limited") throw error;
        const { state } = this.status;
        this.status.state = "waiting";
        this.status.message = `Garmin asked Forma to slow down. Trying again in ${waitS >= 60 ? `${waitS / 60} min` : `${waitS} s`} (${i + 1} of ${this.waitsS.length}).`;
        await pause(waitS * 1000, undefined, { signal });
        this.status.state = state === "waiting" ? "saving" : state;
        this.status.message = null;
      }
    }
    signal.throwIfAborted();
    return work();
  }

  private async pull(db: Client, range: ImportRange, signal: AbortSignal) {
    const { status } = this;
    const end = todayInZagreb();
    const start = offset(end, -daysBack[range]);
    const pull: Pull = { db, start, end, signal, bests: await bestTimes(db), unavailable: 0 };
    const found: GarminActivity[] = [];
    for (;;) {
      const page = await this.patiently(() => this.garmin.runs(start, end, found.length), signal);
      found.push(...page);
      if (page.length < garminPage) break;
    }
    // A run that is recorded during the listing moves the pages, so one can come twice.
    const runs = [...new Map(found.map((run) => [run.activityId, run])).values()];
    status.total = runs.length;
    status.state = "saving";

    const accounts = new Map<number, string>();
    for (const ownerId of new Set(runs.map((run) => run.ownerId))) {
      const externalId = String(ownerId);
      const { id } = await db.garminAccount.upsert({
        where: { externalId },
        create: { externalId },
        update: {},
      });
      accounts.set(ownerId, id);
    }
    // One page after the other, from the newest run back.
    for (let i = 0; i < runs.length; i += garminPage)
      await this.savePage(pull, runs.slice(i, i + garminPage), accounts);
    if (!status.failures.length)
      await db.garminAccount.updateMany({
        where: { id: { in: Array.from(accounts.values()) } },
        data: { lastSuccessfulPullAt: new Date() },
      });
  }

  private async savePage(pull: Pull, runs: GarminActivity[], accounts: Map<number, string>) {
    const { status } = this;
    pull.signal.throwIfAborted();
    // Without Intervals.icu the runs still come in, only without their notes.
    const dates = runs.map((run) => run.startTimeLocal.slice(0, 10)).sort();
    const notes = await this.intervals.notes(dates[0] ?? pull.start, dates.at(-1) ?? pull.end);
    const queue = [...runs];
    let stopped: unknown;
    const worker = async () => {
      for (let run = queue.shift(); run && !stopped; run = queue.shift()) {
        const next = run;
        try {
          const note = notes.get(String(next.activityId)) ?? null;
          await this.patiently(
            () => this.importRun(pull, accounts.get(next.ownerId) ?? "", next, note),
            pull.signal,
          );
        } catch (error) {
          if (stopsImport(error) || pull.signal.aborted || pull.unavailable >= mostInARow) {
            stopped = error;
            return;
          }
          status.failed++;
          this.fail(next, "Could not save this run. Retry the import.");
        }
        status.checked++;
      }
    };
    await Promise.all(Array.from({ length: parallelReads }, worker));
    // Saved runs stay saved. The next import continues with the rest.
    if (stopped) throw stopped;
  }

  private fail(run: GarminActivity, message: string) {
    if (this.status.failures.length < mostFailures)
      this.status.failures.push({
        name: run.activityName,
        localDate: run.startTimeLocal.slice(0, 10),
        message,
      });
  }

  private async importRun(pull: Pull, accountId: string, run: GarminActivity, note: string | null) {
    const { db, bests } = pull;
    const result = this.status;
    const startedAt = new Date(`${run.startTimeGMT.replace(" ", "T")}Z`);
    const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zagreb" }).format(
      startedAt,
    );
    // Garmin filters by the watch's local date, which can differ from Zagreb while travelling.
    if (localDate < pull.start || localDate > pull.end) return;
    const externalId = String(run.activityId);
    const where = { accountId_externalId: { accountId, externalId } };
    const existing = await db.importedActivity.findUnique({ where });
    if (existing && note) {
      // Only an empty note is filled in. What the athlete wrote or removed in Forma stays.
      const { count } = await db.importedActivity.updateMany({
        where: { id: existing.id, notes: null },
        data: { notes: note, revision: { increment: 1 } },
      });
      result.notes += count;
    }
    if (existing?.detailState === "COMPLETE") {
      result.existing++;
      return;
    }
    let original: Uint8Array | undefined;
    let decoded: Awaited<ReturnType<typeof decodeActivity>> | undefined;
    try {
      original = await this.garmin.original(run.activityId);
      decoded = await decodeActivity(original);
      pull.unavailable = 0;
    } catch (error) {
      if (codeOf(error) === "unavailable") pull.unavailable++;
      if (stopsImport(error) || pull.unavailable >= mostInARow) throw error;
      this.fail(run, "Original laps unavailable. Summary kept. Retry the import for the laps.");
    }
    const fileHash = original && createHash("sha256").update(original).digest("hex");
    if (fileHash) {
      const twin = await db.importedActivity.findFirst({
        where: { accountId, fileHash, externalId: { not: externalId } },
        select: { id: true },
      });
      if (twin) {
        result.duplicates++;
        return;
      }
    }
    const laps = decoded?.laps ?? [];
    const interpretation = interpret(laps);
    const sport = run.activityType.typeKey;
    const isRace =
      run.eventType?.typeKey === "race" ||
      (behindBest(
        { sport, distanceM: run.distance ?? null, timerS: run.duration ?? null },
        bests,
      ) ?? Infinity) <= surelyRace;
    const surface = surfaces[sport] ?? null;
    const isSlow = hasSlowReps({
      ...interpretation,
      laps,
      surface,
      notes: note,
      distanceM: run.distance ?? null,
      timerS: run.duration ?? null,
    });
    // Without laps nobody knows whether the run had reps. Slow reps get no type, so they stay out.
    const suggestedIntent: Intent | null = interpretation.sets.length
      ? isSlow
        ? null
        : (intentFromName(decoded?.workoutName ?? null) ??
          intentFromName(run.activityName) ??
          (await this.prescribedIntent(db, localDate, interpretation.sets)))
      : laps.length && isRace
        ? "race"
        : null;
    const rpe = effortOf(suggestedIntent, mainOf(interpretation.sets)) ?? decoded?.rpe;
    const detail = laps.length
      ? {
          detailState: "COMPLETE" as const,
          fileHash,
          sets: interpretation.sets,
        }
      : { detailState: "SUMMARY" as const };
    await db.$transaction(async (tx) => {
      const { id } = await tx.importedActivity.upsert({
        where,
        create: {
          accountId,
          externalId,
          name: run.activityName,
          startedAt,
          localDate: new Date(localDate),
          sport,
          distanceM: run.distance,
          timerS: run.duration,
          avgHrBpm: run.averageHR || null,
          intent: suggestedIntent,
          rpe,
          surface,
          notes: note,
          ...detail,
        },
        // Adding laps to an earlier summary keeps everything the athlete entered.
        update: laps.length
          ? {
              ...detail,
              revision: { increment: 1 },
              intent: existing?.intent ?? suggestedIntent,
              rpe: existing?.rpe ?? rpe,
            }
          : {},
      });
      if (!laps.length) return;
      await tx.sourceLap.createMany({ data: laps.map((lap) => ({ ...lap, activityId: id })) });
      await tx.activityInterval.createMany({
        data: interpretation.intervals.map((interval, sequence) => ({
          ...interval,
          sequence,
          activityId: id,
        })),
      });
    });
    if (!existing && note) result.notes++;
    if (suggestedIntent === "race" && !existing?.intent) result.races++;
    if (laps.length) result.imported++;
    else result.summaryOnly++;
  }

  /** Use the target of a session prescribed in Forma when its reps match that day's run. */
  private async prescribedIntent(
    db: Client,
    localDate: string,
    sets: WorkSet[],
  ): Promise<Intent | null> {
    const sessions = await db.plannedSession.findMany({
      where: { localDate: new Date(localDate) },
      select: { prescription: true },
    });
    const intents = new Set<Intent>();
    for (const { prescription } of sessions) {
      const parsed = prescriptionSchema.safeParse(prescription);
      if (!parsed.success) continue;
      for (const step of parsed.data.definition.steps) {
        if (step.role !== "repeat") continue;
        const key = step.work.target?.key;
        const matches = sets.some(
          ({ parts }) =>
            parts.length === 1 &&
            JSON.stringify(parts[0]?.work) === JSON.stringify(step.work.duration),
        );
        if (matches && key && key !== "fixed" && !key.startsWith("z")) intents.add(key as Intent);
      }
    }
    const [only, ...others] = intents;
    return only && !others.length ? only : null;
  }
}
