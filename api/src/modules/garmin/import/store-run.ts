import type { ImportedActivity, PrismaClient } from "../../../generated/prisma/client";
import type { GarminActivity } from "../services/garmin.service";
import type { ClassifiedRun } from "./classify-run";

interface NewRun {
  accountId: string;
  run: GarminActivity;
  startedAt: Date;
  localDate: string;
  note: string | null;
  fileHash?: string;
  classified: ClassifiedRun;
  existing: ImportedActivity | null;
}

/** Saves a new run, or adds laps to one that only had a summary. */
export async function storeRun(
  db: PrismaClient,
  { accountId, run, startedAt, localDate, note, fileHash, classified, existing }: NewRun,
) {
  const { laps, sets, intervals, sport, surface, intent, rpe } = classified;
  const externalId = String(run.activityId);
  const detail = laps.length
    ? { detailState: "COMPLETE" as const, fileHash, sets }
    : { detailState: "SUMMARY" as const };
  await db.$transaction(async (tx) => {
    const { id } = await tx.importedActivity.upsert({
      where: { accountId_externalId: { accountId, externalId } },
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
        intent,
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
            intent: existing?.intent ?? intent,
            rpe: existing?.rpe ?? rpe,
          }
        : {},
    });
    if (!laps.length) return;
    await tx.sourceLap.createMany({ data: laps.map((lap) => ({ ...lap, activityId: id })) });
    await tx.activityInterval.createMany({
      data: intervals.map((interval, sequence) => ({ ...interval, sequence, activityId: id })),
    });
  });
}
