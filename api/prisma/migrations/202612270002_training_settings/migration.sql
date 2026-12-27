BEGIN;
-- CreateTable
CREATE TABLE "TrainingSettings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "values" JSONB NOT NULL,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "TrainingSettings_pkey" PRIMARY KEY ("id")
);

-- One athlete has one row.
ALTER TABLE "TrainingSettings" ADD CONSTRAINT "settings_single_row" CHECK ("id" = 1);
ALTER TABLE "TrainingSettings" ADD CONSTRAINT "settings_revision" CHECK ("revision" > 0);

COMMIT;
