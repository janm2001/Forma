import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import {
  type ImportRequest,
  type ImportStatus,
  isImporting,
  type RaceTimes,
} from "@forma/contracts";
import {
  HttpException,
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleDestroy,
} from "@nestjs/common";
import { dateInZagreb, offset, todayInZagreb } from "../../../common/dates";
import type { PrismaClient } from "../../../generated/prisma/client";
import { bestTimes } from "../../activities/races/best-times";
import { Database } from "../../database/database";
import { storageFailure } from "../../database/failure";
import { IntervalsService } from "../../intervals/services/intervals.service";
import { type DecodedActivity, decodeActivity } from "../files/fit";
import { classifyRun } from "../import/classify-run";
import { addFailure, blankStatus, codeOf, stopsImport } from "../import/import-status";
import { storeRun } from "../import/store-run";
import { type GarminActivity, GarminService, garminPage } from "./garmin.service";

const parallelReads = 4;
// Days before today. Older runs are only read for a past block.
const daysBack = { recent: 89, year: 364 };
// A connection that is down should not turn a whole year into summaries.
const mostInARow = 8;

interface Dates {
  start: string;
  end: string;
}
async function datesOf(db: PrismaClient, request: ImportRequest): Promise<Dates> {
  const today = todayInZagreb();
  if (request.range !== "block")
    return { start: offset(today, -daysBack[request.range]), end: today };
  const block = await db.trainingBlock.findUnique({ where: { id: request.blockId } });
  if (!block)
    throw new NotFoundException({ code: "missingBlock", message: "This block was not found." });
  const raceOn = block.raceOn.toISOString().slice(0, 10);
  return {
    start: block.startsOn.toISOString().slice(0, 10),
    end: [raceOn, today].sort()[0] ?? today,
  };
}

/** What every run of one import needs. */
interface Pull extends Dates {
  db: PrismaClient;
  bests: RaceTimes;
  signal: AbortSignal;
  // Runs in a row that Garmin gave no original for.
  unavailable: number;
}

@Injectable()
export class GarminImport implements OnModuleDestroy {
  status = blankStatus("recent", "idle");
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
  async start(request: ImportRequest): Promise<ImportStatus> {
    if (isImporting(this.status)) return this.status;
    const db = this.database.client;
    if (!db) throw storageFailure();
    const stopping = new AbortController();
    this.stopping = stopping;
    const status = blankStatus(request.range, "listing");
    this.status = status;
    let dates: Dates;
    try {
      // Fail on a missing table or database before contacting Garmin.
      await db.garminAccount.count();
      dates = await datesOf(db, request);
    } catch (error) {
      this.status = blankStatus(request.range, "idle");
      throw error instanceof HttpException ? error : storageFailure(error);
    }
    void this.pull(db, dates, stopping.signal).then(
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

  private async pull(db: PrismaClient, { start, end }: Dates, signal: AbortSignal) {
    const { status } = this;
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
    // The import of an old block says nothing about the newest runs.
    if (!status.failures.length && status.range !== "block")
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
          addFailure(status, next, "Could not save this run. Retry the import.");
        }
        status.checked++;
      }
    };
    await Promise.all(Array.from({ length: parallelReads }, worker));
    // Saved runs stay saved. The next import continues with the rest.
    if (stopped) throw stopped;
  }

  private async importRun(pull: Pull, accountId: string, run: GarminActivity, note: string | null) {
    const { db, bests } = pull;
    const result = this.status;
    const startedAt = new Date(`${run.startTimeGMT.replace(" ", "T")}Z`);
    const localDate = dateInZagreb(startedAt);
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
    let decoded: DecodedActivity | undefined;
    try {
      original = await this.garmin.original(run.activityId);
      decoded = await decodeActivity(original);
      pull.unavailable = 0;
    } catch (error) {
      if (codeOf(error) === "unavailable") pull.unavailable++;
      if (stopsImport(error) || pull.unavailable >= mostInARow) throw error;
      addFailure(
        result,
        run,
        "Original laps unavailable. Summary kept. Retry the import for the laps.",
      );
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
    const about = { localDate, note, bests };
    const classified = await classifyRun(db, run, decoded, about);
    await storeRun(db, {
      accountId,
      run,
      startedAt,
      localDate,
      note,
      fileHash,
      classified,
      existing,
    });
    if (!existing && note) result.notes++;
    if (classified.intent === "race" && !existing?.intent) result.races++;
    if (classified.laps.length) result.imported++;
    else result.summaryOnly++;
  }
}
