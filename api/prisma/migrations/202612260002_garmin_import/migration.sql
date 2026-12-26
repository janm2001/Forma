BEGIN;
-- CreateEnum
CREATE TYPE "DetailState" AS ENUM ('SUMMARY', 'COMPLETE');

-- CreateEnum
CREATE TYPE "IntervalRole" AS ENUM ('warmup', 'work', 'recovery', 'cooldown', 'unknown');

-- CreateTable
CREATE TABLE "GarminAccount" (
    "id" UUID NOT NULL,
    "externalId" TEXT NOT NULL,
    "lastSuccessfulPullAt" TIMESTAMPTZ(3),

    CONSTRAINT "GarminAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ImportedActivity" (
    "id" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startedAt" TIMESTAMPTZ(3) NOT NULL,
    "localDate" DATE NOT NULL,
    "sport" TEXT NOT NULL,
    "distanceM" DOUBLE PRECISION,
    "timerS" DOUBLE PRECISION,
    "avgHrBpm" DOUBLE PRECISION,
    "fileHash" TEXT,
    "detailState" "DetailState" NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "intent" TEXT,
    "sets" JSONB NOT NULL DEFAULT '[]',
    "notes" TEXT,
    "rpe" INTEGER,
    "surface" TEXT,
    "importedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ImportedActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceLap" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "distanceM" DOUBLE PRECISION,
    "timerS" DOUBLE PRECISION,
    "avgHrBpm" DOUBLE PRECISION,
    "intensity" TEXT,
    "trigger" TEXT,
    "stepIndex" INTEGER,
    "repeatIndex" INTEGER,
    "plannedCount" INTEGER,
    "plannedDistanceM" DOUBLE PRECISION,
    "plannedDurationS" DOUBLE PRECISION,

    CONSTRAINT "SourceLap_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityInterval" (
    "id" UUID NOT NULL,
    "activityId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "setIndex" INTEGER,
    "role" "IntervalRole" NOT NULL,
    "firstLap" INTEGER NOT NULL,
    "lastLap" INTEGER NOT NULL,

    CONSTRAINT "ActivityInterval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GarminAccount_externalId_key" ON "GarminAccount"("externalId");

-- CreateIndex
CREATE INDEX "ImportedActivity_accountId_localDate_idx" ON "ImportedActivity"("accountId", "localDate");

-- CreateIndex
CREATE UNIQUE INDEX "ImportedActivity_accountId_externalId_key" ON "ImportedActivity"("accountId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "ImportedActivity_accountId_fileHash_key" ON "ImportedActivity"("accountId", "fileHash");

-- CreateIndex
CREATE UNIQUE INDEX "SourceLap_activityId_sequence_key" ON "SourceLap"("activityId", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "ActivityInterval_activityId_sequence_key" ON "ActivityInterval"("activityId", "sequence");

-- AddForeignKey
ALTER TABLE "ImportedActivity" ADD CONSTRAINT "ImportedActivity_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "GarminAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceLap" ADD CONSTRAINT "SourceLap_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "ImportedActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityInterval" ADD CONSTRAINT "ActivityInterval_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "ImportedActivity"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "ImportedActivity" ADD CONSTRAINT "activity_values" CHECK (
  "revision" > 0 AND
  ("rpe" IS NULL OR "rpe" BETWEEN 1 AND 10) AND
  ("distanceM" IS NULL OR "distanceM" >= 0) AND
  ("timerS" IS NULL OR "timerS" >= 0)
);
ALTER TABLE "ActivityInterval" ADD CONSTRAINT "interval_range" CHECK (
  "firstLap" >= 0 AND "lastLap" >= "firstLap" AND
  (("role" = 'work') = ("setIndex" IS NOT NULL)) AND
  ("setIndex" IS NULL OR "setIndex" > 0)
);

COMMIT;
