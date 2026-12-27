import { createHmac, randomBytes } from "node:crypto";
import type {
  IntervalsSnapshot,
  Receipt,
  ReviewRequest,
  ReviewResult,
  SendRequest,
} from "@forma/contracts";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { todayInZagreb } from "../../../common/dates";
import { garminError, identifiesRun, sameWorkout } from "../../intervals/calendar/calendar-event";
import { IntervalsService } from "../../intervals/services/intervals.service";
import { fingerprint, planDelivery } from "../delivery/delivery-plan";
import { preview } from "../language/preview";
import { SessionStore, savedRun, staleSession } from "./session-store.service";

@Injectable()
export class WorkoutReview {
  private readonly reviewKey = randomBytes(32);

  constructor(
    @Inject(IntervalsService) private readonly intervals: IntervalsService,
    @Inject(SessionStore) private readonly store: SessionStore,
  ) {}

  async today(): Promise<IntervalsSnapshot> {
    const read = await this.intervals.readToday("display");
    if (read.status !== "connected") return read;
    const { snapshot, accountId, events } = read.value;
    const rows = await this.store.list(accountId, snapshot.localDate).catch(() => null);
    if (!rows) return snapshot;
    const runs = rows.map((row) => {
      const session = savedRun(row);
      return { session, delivery: row.delivery, parsed: preview(session.workout) };
    });
    const workouts =
      snapshot.workouts?.map((planned) => {
        const event = events?.find((e) => e.id === planned.id);
        if (!event) return planned;
        const owned = runs.find(
          ({ delivery }) =>
            identifiesRun(event, delivery.uid) && delivery.remoteEventId === event.id,
        );
        const matching = runs.find(
          ({ parsed }) => parsed.intervalsText && sameWorkout(event, parsed.intervalsText),
        );
        const steps = matching?.parsed.definition.steps;
        return {
          ...planned,
          sessionId: owned?.session.id,
          identifierMismatch:
            !!matching &&
            (!identifiesRun(event, matching.delivery.uid) ||
              (matching.delivery.remoteEventId !== null &&
                matching.delivery.remoteEventId !== event.id)),
          steps,
          description: steps ? undefined : planned.description,
        };
      }) ?? null;
    return { ...snapshot, sessions: runs.map((run) => run.session), workouts };
  }

  async check(input: ReviewRequest): Promise<ReviewResult> {
    return (await this.inspect(input)).result;
  }

  private async inspect(input: ReviewRequest) {
    const workout = preview(input.workout);
    if (input.localDate !== todayInZagreb()) {
      throw new ConflictException({
        code: "dateChanged",
        message: "Review the workout again for today.",
      });
    }
    if (
      workout.warnings.length ||
      !workout.intervalsText ||
      workout.intervalsText !== input.intervalsText
    ) {
      throw new BadRequestException({
        code: "invalidReview",
        message: "Resolve all workout steps and review again.",
      });
    }
    const read = await this.intervals.readToday("review");
    const result: ReviewResult = {
      account: read.status === "connected" ? read.value.snapshot : read,
      calendar: "unavailable",
      garminError: false,
      settingsChanged: false,
    };
    const stop = (message: string) => {
      result.delivery = { action: "blocked", message };
      return { result, prepared: null };
    };
    if (read.status !== "connected") return stop("Reconnect to Intervals.icu before sending.");
    const { accountId, snapshot, events } = read.value;
    if (!events || snapshot.localDate !== input.localDate)
      return stop("Check today’s calendar again before sending.");
    const matches = events.filter((event) => sameWorkout(event, input.intervalsText));
    result.calendar = events.some((event) => /run/i.test(event.type ?? "")) ? "otherRun" : "clear";
    if (matches.length) result.calendar = matches.length > 1 ? "multiple" : "matched";
    result.garminError = matches.some(garminError);

    const zones = snapshot.thresholdSPerKm
      ? { thresholdSPerKm: snapshot.thresholdSPerKm, upperPercent: snapshot.zoneUpperPercent }
      : undefined;
    const live = preview({ ...input.workout, zones });
    result.settingsChanged = JSON.stringify(workout.definition) !== JSON.stringify(live.definition);
    if (result.settingsChanged) return stop("Refresh running zones and review the new targets.");
    const sessions = await this.store.list(accountId, input.localDate).catch(() => null);
    if (!sessions) return stop("Local storage unavailable. Start PostgreSQL to send from Forma.");
    const plan = planDelivery(input, sessions, events);
    if (plan.action === "blocked") return stop(plan.message);
    if (plan.action !== "posted" && plan.action !== "reconcile") {
      if (!snapshot.garminTraining || !snapshot.uploadWorkouts)
        return stop("Connect Garmin Training and enable planned workout uploads.");
      if (/ Pace$/m.test(input.intervalsText) && !snapshot.thresholdSPerKm)
        return stop("Set your running threshold on Intervals.icu before sending pace targets.");
    }

    // Bind approval to the server's view of this account, exact steps, revision and calendar.
    const reviewToken = createHmac("sha256", this.reviewKey)
      .update(
        JSON.stringify([
          accountId,
          input.localDate,
          input.session,
          input.name,
          workout.rawText,
          workout.definition,
          plan.action,
          plan.session?.id,
          plan.session?.revision,
          plan.session?.delivery.lastAttemptAt,
          events
            .map((e) => [e.id, e.uid, e.external_id, e.type, e.name, e.description])
            .sort((a, b) => Number(a[0]) - Number(b[0])),
        ]),
      )
      .digest("hex");
    result.delivery = { action: plan.action, message: plan.message, reviewToken };
    return { result, prepared: { accountId, workout, plan, reviewToken } };
  }

  async send(input: SendRequest): Promise<Receipt> {
    const { prepared, result } = await this.inspect(input);
    if (!prepared)
      throw new ConflictException({ code: "cannotSend", message: result.delivery?.message });
    const { plan, reviewToken, accountId, workout } = prepared;
    if (plan.action === "posted" && plan.remote && plan.session) {
      return {
        session: { id: plan.session.id, revision: plan.session.revision },
        eventId: plan.remote.id,
        reused: true,
        garminError: garminError(plan.remote),
      };
    }
    if (reviewToken !== input.reviewToken || input.localDate !== todayInZagreb())
      throw staleSession();
    const claim = await this.store.claim(
      accountId,
      input,
      workout,
      fingerprint(input.intervalsText),
      plan.session,
    );
    let event = plan.remote;
    if (plan.action !== "reconcile") {
      const response = await this.intervals.postRun({
        uid: claim.uid,
        name: input.name,
        eventId: plan.remote?.id ?? claim.remoteEventId,
        localDate: input.localDate,
        description: input.intervalsText,
      });
      if (response.status !== "connected") {
        const uncertain = response.status === "unavailable";
        await this.store.finish(claim, {
          state: uncertain ? "UNCERTAIN" : "FAILED",
          code: response.status,
        });
        throw new ServiceUnavailableException({
          code: response.status,
          message: uncertain
            ? "No confirmation received. Check again to reconcile the calendar before retrying."
            : response.status === "limited"
              ? "Rate limited. Wait and check again."
              : "Intervals.icu rejected the workout. Check write permissions and steps.",
        });
      }
      event = response.value;
    }
    if (
      !event ||
      !identifiesRun(event, claim.uid) ||
      event.name !== input.name ||
      (plan.remote && event.id !== plan.remote.id) ||
      event.start_date_local.slice(0, 10) !== input.localDate ||
      !sameWorkout(event, input.intervalsText)
    ) {
      await this.store.finish(claim, { state: "UNCERTAIN", code: "unexpectedEvent" });
      throw new ConflictException({
        code: "unexpectedEvent",
        message: "The returned calendar entry did not match. Check again before retrying.",
      });
    }
    await this.store.finish(claim, { state: "POSTED", eventId: event.id });
    return {
      session: { id: claim.plannedSessionId, revision: claim.attemptedRevision },
      eventId: event.id,
      reused: plan.action === "reconcile",
      garminError: garminError(event),
    };
  }
}
