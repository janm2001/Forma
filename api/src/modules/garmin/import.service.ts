import { createHash } from "node:crypto";
import type { ImportResult, Intent, Surface, WorkSet } from "@forma/contracts";
import { stepsSchema } from "@forma/contracts";
import {
  ConflictException,
  HttpException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { z } from "zod";
import { intentFromName, interpret } from "../activities/interpret";
import { Database } from "../database/database";
import { storageFailure } from "../database/failure";
import { todayInZagreb } from "../intervals/calendar";
import { IntervalsService } from "../intervals/intervals.service";
import { offset } from "../intervals/overview";
import { decodeActivity } from "./fit";
import { type GarminActivity, GarminService } from "./garmin.service";

type Client = NonNullable<Database["client"]>;
const parallelReads = 4;
const surfaces: Record<string, Surface> = {
  treadmill_running: "treadmill",
  track_running: "track",
  trail_running: "trail",
};
const prescriptionSchema = z.object({ definition: z.object({ steps: stepsSchema }) });

function stopsImport(error: unknown) {
  if (!(error instanceof ServiceUnavailableException)) return false;
  const { code } = error.getResponse() as { code?: string };
  return code === "limited" || code === "rejected" || code === "missing";
}

@Injectable()
export class GarminImport {
  private running = false;
  constructor(
    @Inject(GarminService) private readonly garmin: GarminService,
    @Inject(IntervalsService) private readonly intervals: IntervalsService,
    @Inject(Database) private readonly database: Database,
  ) {}

  async import(): Promise<ImportResult> {
    if (this.running)
      throw new ConflictException({
        code: "importRunning",
        message: "A Garmin import is already running.",
      });
    this.running = true;
    try {
      if (!this.database.client) throw storageFailure();
      return await this.pull(this.database.client);
    } catch (error) {
      throw error instanceof HttpException ? error : storageFailure(error);
    } finally {
      this.running = false;
    }
  }

  private async pull(db: Client) {
    // Fail on a missing table or database before contacting Garmin.
    await db.garminAccount.count();
    const end = todayInZagreb();
    const start = offset(end, -89);
    // Without Intervals.icu the runs still come in, only without their notes.
    const [found, notes] = await Promise.all([
      this.garmin.runs(start, end),
      this.intervals.notes(start, end),
    ]);
    const result: ImportResult = {
      start,
      end,
      imported: 0,
      existing: 0,
      summaryOnly: 0,
      notes: 0,
      failed: 0,
      failures: [],
    };
    const accounts = new Map<number, string>();
    for (const ownerId of new Set(found.map((run) => run.ownerId))) {
      const externalId = String(ownerId);
      const { id } = await db.garminAccount.upsert({
        where: { externalId },
        create: { externalId },
        update: {},
      });
      accounts.set(ownerId, id);
    }
    const queue = [...found];
    let stopped: unknown;
    const worker = async () => {
      for (let run = queue.shift(); run && !stopped; run = queue.shift()) {
        try {
          const note = notes.get(String(run.activityId)) ?? null;
          await this.importRun(db, accounts.get(run.ownerId) ?? "", run, note, result);
        } catch (error) {
          if (stopsImport(error)) {
            stopped = error;
            return;
          }
          result.failed++;
          result.failures.push({
            name: run.activityName,
            localDate: run.startTimeLocal.slice(0, 10),
            message: "Could not save this run. Retry the import.",
          });
        }
      }
    };
    await Promise.all(Array.from({ length: parallelReads }, worker));
    // Saved runs stay saved. The next import continues with the rest.
    if (stopped) throw stopped;
    if (!result.failures.length)
      await db.garminAccount.updateMany({
        where: { id: { in: Array.from(accounts.values()) } },
        data: { lastSuccessfulPullAt: new Date() },
      });
    return result;
  }

  private async importRun(
    db: Client,
    accountId: string,
    run: GarminActivity,
    note: string | null,
    result: ImportResult,
  ) {
    const startedAt = new Date(`${run.startTimeGMT.replace(" ", "T")}Z`);
    const localDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zagreb" }).format(
      startedAt,
    );
    // Garmin filters by the watch's local date, which can differ from Zagreb while travelling.
    if (localDate < result.start || localDate > result.end) return;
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
    } catch (error) {
      if (stopsImport(error)) throw error;
      result.failures.push({
        name: run.activityName,
        localDate,
        message: "Original laps unavailable. Summary kept. Retry the import for the laps.",
      });
    }
    const laps = decoded?.laps ?? [];
    const interpretation = interpret(laps);
    const suggestedIntent =
      interpretation.sets.length > 0
        ? (intentFromName(decoded?.workoutName ?? null) ??
          intentFromName(run.activityName) ??
          (await this.prescribedIntent(db, localDate, interpretation.sets)))
        : null;
    const detail = laps.length
      ? {
          detailState: "COMPLETE" as const,
          fileHash: original && createHash("sha256").update(original).digest("hex"),
          sets: interpretation.sets,
        }
      : { detailState: "SUMMARY" as const };
    const surface = surfaces[run.activityType.typeKey] ?? null;
    await db.$transaction(async (tx) => {
      const { id } = await tx.importedActivity.upsert({
        where,
        create: {
          accountId,
          externalId,
          name: run.activityName,
          startedAt,
          localDate: new Date(localDate),
          sport: run.activityType.typeKey,
          distanceM: run.distance,
          timerS: run.duration,
          avgHrBpm: run.averageHR || null,
          intent: suggestedIntent,
          rpe: decoded?.rpe,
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
              rpe: existing?.rpe ?? decoded?.rpe,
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
