import { createHash } from "node:crypto";
import type { ReviewRequest, ReviewResult } from "@forma/contracts";
import { z } from "zod";
import { type CalendarEvent, sameWorkout } from "../intervals/calendar";
import type { Session } from "./session-store";

type Action = NonNullable<ReviewResult["delivery"]>["action"];
export type Plan = {
  action: Action;
  message: string;
  session?: Session;
  remote?: CalendarEvent;
};

export function fingerprint(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

const blocked = (message: string): Plan => ({ action: "blocked", message });
const storedText = z.object({ intervalsText: z.string() });

export function planDelivery(
  input: ReviewRequest,
  sessions: Session[],
  events: CalendarEvent[],
): Plan {
  const hash = fingerprint(input.intervalsText);
  const same = sessions.find((row) => row.fingerprint === hash);
  const selected = input.session;
  const session = selected ? sessions.find((row) => row.id === selected.id) : same;
  if (selected && (!session || (selected.revision !== session.revision && session !== same))) {
    return blocked("This edit is out of date. Refresh and load the saved run again.");
  }
  if (same && session !== same) return blocked("Another Forma session already has these steps.");
  const matches = events.filter((event) => sameWorkout(event, input.intervalsText));
  if (
    matches.some((event) => event.uid !== session?.delivery.uid) ||
    (!session && matches.length)
  ) {
    return blocked("These steps are already on today’s calendar. No duplicate will be added.");
  }
  if (!session) {
    if (sessions.some((s) => s.delivery.state === "UNCERTAIN" || s.delivery.state === "POSTING")) {
      return blocked("Resolve the pending run first. Refresh and load it to check delivery.");
    }
    const another = events.some((event) => /run/i.test(event.type ?? ""));
    return {
      action: "create",
      message: another
        ? "This adds a separate run. To change a Forma run, refresh and load it first."
        : "This adds a Run to today’s Intervals.icu calendar and can trigger Garmin sync.",
    };
  }

  const d = session.delivery;
  const owned = events.filter((event) => event.uid === d.uid);
  const remote = owned[0];
  if (
    owned.length > 1 ||
    (d.remoteEventId !== null && d.remoteEventId !== remote?.id) ||
    (remote && remote.type !== "Run")
  ) {
    return blocked(
      "The original calendar entry is missing, moved or ambiguous. Check Intervals.icu before editing.",
    );
  }
  if (d.state === "POSTING" && Date.now() - d.lastAttemptAt.getTime() < 30000) {
    return blocked("A send is in progress. Check again in 30 seconds.");
  }

  if (remote && sameWorkout(remote, input.intervalsText) && session === same) {
    return d.state === "POSTED"
      ? {
          action: "posted",
          session,
          remote,
          message: "Posted to Intervals.icu. No further send needed.",
        }
      : {
          action: "reconcile",
          session,
          remote,
          message: "The event was found. Confirm the local record without uploading again.",
        };
  }
  if (remote) {
    const accepted = d.acceptedRevision;
    const history = Array.isArray(session.priorRevisions) ? session.priorRevisions : [];
    const previous = storedText.safeParse(
      accepted === session.revision ? session.prescription : history[(accepted ?? 0) - 1],
    );
    if (!previous.success || !sameWorkout(remote, previous.data.intervalsText)) {
      return blocked(
        "This event was changed outside Forma. Check its current steps in Intervals.icu.",
      );
    }
  }

  if (session === same) {
    return {
      action: "retry",
      session,
      remote,
      message: "Retry this approved revision using its existing calendar identifier.",
    };
  }
  if (d.state === "POSTING" || d.state === "UNCERTAIN") {
    return blocked("Load and resolve the previous attempt before changing the steps.");
  }
  return {
    action: remote ? "update" : "create",
    session,
    remote,
    message: remote
      ? "This replaces the steps of the loaded run on Intervals.icu."
      : "This sends the edited run for the first time.",
  };
}
