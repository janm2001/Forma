import { dayKindSchema, phaseSchema } from "@forma/contracts";
import { ConflictException } from "@nestjs/common";
import type { PlanDay as DayRow, Prisma, TrainingPlan } from "../../../generated/prisma/client";
import type { StoredDay } from "../builder/plan-context";

export type PlanRow = TrainingPlan & { days: DayRow[] };
export const withDays = {
  days: { orderBy: [{ localDate: "asc" }, { part: "asc" }] },
} satisfies Prisma.TrainingPlanInclude;

export const stale = () =>
  new ConflictException({
    code: "stalePlan",
    message: "This plan changed since you opened it. Reload the page before changing it.",
  });
/** Two requests at once would leave two drafts. The database only allows one. */
export const onlyDraft = (error: unknown) =>
  error instanceof Error && "code" in error && error.code === "P2002" ? stale() : error;

export const toStored = ({
  planId: _,
  localDate,
  part,
  phase,
  kind,
  ...day
}: DayRow): StoredDay => ({
  ...day,
  localDate: localDate.toISOString().slice(0, 10),
  part: part === 2 ? 2 : 1,
  phase: phaseSchema.parse(phase),
  kind: dayKindSchema.parse(kind),
});
export const toRow = (day: StoredDay) => ({ ...day, localDate: new Date(day.localDate) });
