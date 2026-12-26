BEGIN;
-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "DeliveryState" AS ENUM ('POSTING', 'POSTED', 'UNCERTAIN', 'FAILED');

-- CreateTable
CREATE TABLE "Athlete" (
    "id" UUID NOT NULL,
    "intervalsAthleteId" TEXT NOT NULL,
    "timeZone" TEXT NOT NULL DEFAULT 'Europe/Zagreb',

    CONSTRAINT "Athlete_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlannedSession" (
    "id" UUID NOT NULL,
    "athleteId" UUID NOT NULL,
    "localDate" DATE NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "prescription" JSONB NOT NULL,
    "priorRevisions" JSONB NOT NULL DEFAULT '[]',
    "fingerprint" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlannedSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkoutDelivery" (
    "id" UUID NOT NULL,
    "plannedSessionId" UUID NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'intervals',
    "uid" TEXT NOT NULL,
    "remoteEventId" INTEGER,
    "acceptedRevision" INTEGER,
    "attemptedRevision" INTEGER NOT NULL,
    "state" "DeliveryState" NOT NULL,
    "lastAttemptAt" TIMESTAMPTZ(3) NOT NULL,
    "failureCode" TEXT,

    CONSTRAINT "WorkoutDelivery_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Athlete_intervalsAthleteId_key" ON "Athlete"("intervalsAthleteId");

-- CreateIndex
CREATE UNIQUE INDEX "PlannedSession_athleteId_localDate_fingerprint_key" ON "PlannedSession"("athleteId", "localDate", "fingerprint");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutDelivery_uid_key" ON "WorkoutDelivery"("uid");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutDelivery_plannedSessionId_provider_key" ON "WorkoutDelivery"("plannedSessionId", "provider");

-- CreateIndex
CREATE UNIQUE INDEX "WorkoutDelivery_provider_remoteEventId_key" ON "WorkoutDelivery"("provider", "remoteEventId");

-- AddForeignKey
ALTER TABLE "PlannedSession" ADD CONSTRAINT "PlannedSession_athleteId_fkey" FOREIGN KEY ("athleteId") REFERENCES "Athlete"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkoutDelivery" ADD CONSTRAINT "WorkoutDelivery_plannedSessionId_fkey" FOREIGN KEY ("plannedSessionId") REFERENCES "PlannedSession"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "PlannedSession" ADD CONSTRAINT "positive_revision" CHECK ("revision" > 0);
ALTER TABLE "WorkoutDelivery" ADD CONSTRAINT "delivery_revision" CHECK (
  "attemptedRevision" > 0 AND
  ("acceptedRevision" IS NULL OR "acceptedRevision" BETWEEN 1 AND "attemptedRevision") AND
  ("state" <> 'POSTED' OR ("remoteEventId" IS NOT NULL AND "acceptedRevision" IS NOT NULL AND "acceptedRevision" = "attemptedRevision"))
);

COMMIT;
