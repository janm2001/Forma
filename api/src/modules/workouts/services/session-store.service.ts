import {
  previewRequestSchema,
  type ReviewRequest,
  type SavedRun,
  type WorkoutPreview,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable, ServiceUnavailableException } from "@nestjs/common";
import type { DeliveryState, Prisma } from "../../../generated/prisma/client";
import { Database } from "../../database/database";
import { storedName } from "../delivery/delivery-plan";

const include = { deliveries: { where: { provider: "intervals" } } } as const;
type Row = Prisma.PlannedSessionGetPayload<{ include: typeof include }>;
export type Session = Row & { delivery: Row["deliveries"][number] };
export const databaseUnavailable = () =>
  new ServiceUnavailableException({
    code: "databaseUnavailable",
    message: "Workout storage unavailable. Check the local database and review again.",
  });
export const staleSession = () =>
  new ConflictException({
    code: "staleSession",
    message: "The workout changed or is already being sent. Refresh before trying again.",
  });

export function savedRun(row: Session): SavedRun {
  return {
    id: row.id,
    name: storedName(row),
    revision: row.revision,
    state: row.delivery.state,
    workout: previewRequestSchema.parse((row.prescription as Prisma.JsonObject).workout),
  };
}

@Injectable()
export class SessionStore {
  constructor(@Inject(Database) private readonly database: Database) {}
  private get db() {
    if (!this.database.client) throw databaseUnavailable();
    return this.database.client;
  }

  async list(accountId: string, localDate: string): Promise<Session[]> {
    try {
      const rows = await this.db.plannedSession.findMany({
        where: { athlete: { intervalsAthleteId: accountId }, localDate: new Date(localDate) },
        orderBy: { createdAt: "asc" },
        include,
      });
      return rows.map((row) => {
        const delivery = row.deliveries[0];
        if (!delivery) throw databaseUnavailable();
        return { ...row, delivery };
      });
    } catch {
      throw databaseUnavailable();
    }
  }

  async claim(
    accountId: string,
    input: ReviewRequest,
    workout: WorkoutPreview,
    fingerprint: string,
    existing?: Session,
  ) {
    const lastAttemptAt = new Date();
    const prescription = {
      name: input.name,
      workout: input.workout,
      definition: workout.definition,
      intervalsText: input.intervalsText,
    };
    try {
      return await this.db.$transaction(async (tx) => {
        if (!existing) {
          const athlete = await tx.athlete.upsert({
            where: { intervalsAthleteId: accountId },
            create: { intervalsAthleteId: accountId },
            update: {},
          });
          const session = await tx.plannedSession.create({
            data: {
              athleteId: athlete.id,
              localDate: new Date(input.localDate),
              fingerprint,
              prescription,
            },
          });
          return tx.workoutDelivery.create({
            data: {
              plannedSessionId: session.id,
              uid: `forma-${session.id}`,
              state: "POSTING",
              attemptedRevision: 1,
              lastAttemptAt,
            },
          });
        }
        const { delivery, revision, id } = existing;
        const changed = existing.fingerprint !== fingerprint || storedName(existing) !== input.name;
        // A compare-and-swap also guards retries of the same revision across tabs.
        const claim = await tx.workoutDelivery.updateMany({
          where: {
            id: delivery.id,
            state: delivery.state,
            lastAttemptAt: delivery.lastAttemptAt,
            attemptedRevision: revision,
          },
          data: {
            state: "POSTING",
            attemptedRevision: changed ? revision + 1 : revision,
            lastAttemptAt,
            failureCode: null,
          },
        });
        if (claim.count !== 1) throw staleSession();
        if (changed) {
          if (!Array.isArray(existing.priorRevisions) || !existing.prescription)
            throw databaseUnavailable();
          await tx.plannedSession.update({
            where: { id, revision, athleteId: existing.athleteId },
            data: {
              revision: revision + 1,
              fingerprint,
              prescription,
              priorRevisions: [...existing.priorRevisions, existing.prescription],
            },
          });
        }
        return { ...delivery, attemptedRevision: changed ? revision + 1 : revision, lastAttemptAt };
      });
    } catch (error) {
      if (
        error instanceof ConflictException ||
        (error instanceof Error &&
          "code" in error &&
          ["P2002", "P2025"].includes(String(error.code)))
      )
        throw staleSession();
      throw databaseUnavailable();
    }
  }

  async finish(
    claim: Session["delivery"],
    outcome:
      | { state: "POSTED"; eventId: number }
      | { state: Extract<DeliveryState, "FAILED" | "UNCERTAIN">; code: string },
  ) {
    try {
      const result = await this.db.workoutDelivery.updateMany({
        where: {
          id: claim.id,
          state: "POSTING",
          attemptedRevision: claim.attemptedRevision,
          lastAttemptAt: claim.lastAttemptAt,
        },
        data:
          outcome.state === "POSTED"
            ? {
                state: "POSTED",
                remoteEventId: outcome.eventId,
                acceptedRevision: claim.attemptedRevision,
                failureCode: null,
              }
            : { state: outcome.state, failureCode: outcome.code },
      });
      if (!result.count) throw staleSession();
    } catch {
      throw new ServiceUnavailableException({
        code: "unconfirmed",
        message: "Delivery may have succeeded. Check again before retrying.",
      });
    }
  }
}
