BEGIN;
-- CreateEnum
CREATE TYPE "PlanState" AS ENUM ('DRAFT', 'APPROVED', 'ARCHIVED');

-- CreateTable
CREATE TABLE "TrainingPlan" (
    "id" UUID NOT NULL,
    "state" "PlanState" NOT NULL DEFAULT 'DRAFT',
    "revision" INTEGER NOT NULL DEFAULT 1,
    "settings" JSONB NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMPTZ(3),

    CONSTRAINT "TrainingPlan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlanDay" (
    "planId" UUID NOT NULL,
    "localDate" DATE NOT NULL,
    "part" INTEGER NOT NULL DEFAULT 1,
    "phase" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "distanceM" INTEGER NOT NULL,
    "why" TEXT NOT NULL,
    "link" TEXT,
    "principleKeys" TEXT[],
    "edited" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "PlanDay_pkey" PRIMARY KEY ("planId","localDate","part")
);

-- AddForeignKey
ALTER TABLE "PlanDay" ADD CONSTRAINT "PlanDay_planId_fkey" FOREIGN KEY ("planId") REFERENCES "TrainingPlan"("id") ON DELETE CASCADE ON UPDATE CASCADE;


ALTER TABLE "TrainingPlan" ADD CONSTRAINT "plan_revision" CHECK ("revision" > 0);
ALTER TABLE "PlanDay" ADD CONSTRAINT "plan_day_part" CHECK ("part" IN (1, 2));

-- At most one draft and one approved plan.
CREATE UNIQUE INDEX "TrainingPlan_current_state" ON "TrainingPlan"("state") WHERE "state" <> 'ARCHIVED';

COMMIT;
