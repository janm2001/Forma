BEGIN;
-- AlterTable
ALTER TABLE "ImportedActivity" ADD COLUMN "rating" TEXT;
ALTER TABLE "ImportedActivity" ADD CONSTRAINT "activity_rating" CHECK ("rating" IN ('good', 'okay', 'bad'));

-- CreateTable
CREATE TABLE "TrainingBlock" (
    "id" UUID NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "name" TEXT NOT NULL,
    "race" TEXT NOT NULL,
    "startsOn" DATE NOT NULL,
    "raceOn" DATE NOT NULL,
    "timeS" INTEGER,
    "activityId" UUID,
    "conclusion" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TrainingBlock_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TrainingBlock_raceOn_key" ON "TrainingBlock"("raceOn");
CREATE UNIQUE INDEX "TrainingBlock_activityId_key" ON "TrainingBlock"("activityId");

-- AddForeignKey
ALTER TABLE "TrainingBlock" ADD CONSTRAINT "TrainingBlock_activityId_fkey" FOREIGN KEY ("activityId") REFERENCES "ImportedActivity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "TrainingBlock" ADD CONSTRAINT "block_revision" CHECK ("revision" > 0);
ALTER TABLE "TrainingBlock" ADD CONSTRAINT "block_dates" CHECK ("startsOn" < "raceOn");
ALTER TABLE "TrainingBlock" ADD CONSTRAINT "block_time" CHECK ("timeS" > 0);

COMMIT;
