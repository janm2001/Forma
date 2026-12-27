import { createHash } from "node:crypto";
import type { ReviewRequest, ReviewResult } from "@forma/contracts";
import { z } from "zod";
import {
  type CalendarEvent,
  identifiesRun,
  sameWorkout,
} from "../../intervals/calendar/calendar-event";
import type { Session } from "../services/session-store.service";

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
// Sessions written before custom names were always posted under this title.
const storedText = z.object({ intervalsText: z.string(), name: z.string().default("Forma · Run") });

export function storedName(session: Session) {
  return storedText.parse(session.prescription).name;
}

export function planDelivery(
  input: ReviewRequest,
  sessions: Session[],
  events: CalendarEvent[],
): Plan {
  const hash = fingerprint(input.intervalsText);
  const same = sessions.find((row) => row.fingerprint === hash);
  const selected = input.session;
  const session = selected ? sessions.find((row) => row.id === selected.id) : same;
  if (selected && (!session || selected.revision !== session.revision)) {
    return blocked("This edit is out of date. Refresh and load the saved run again.");
  }
  if (same && session !== same) return blocked("Another Forma session already has these steps.");
  const matches = events.filter((event) => sameWorkout(event, input.intervalsText));
  if (matches.some((event) => !session || !identifiesRun(event, session.delivery.uid))) {
    if (session === same && session)
      return blocked(
        "Matching steps have a different calendar identifier. Check Intervals.icu before editing or retrying.",
      );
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

  const unchanged = session === same && storedName(session) === input.name;
  if (!selected && !unchanged) return blocked("Load the saved run to rename it.");
  const d = session.delivery;
  const owned = events.filter((event) => identifiesRun(event, d.uid));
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

  if (
    remote &&
    unchanged &&
    remote.name === input.name &&
    sameWorkout(remote, input.intervalsText)
  ) {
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
    if (
      !previous.success ||
      remote.name !== previous.data.name ||
      !sameWorkout(remote, previous.data.intervalsText)
    ) {
      return blocked(
        "This event was changed outside Forma. Check its name and steps in Intervals.icu.",
      );
    }
  }

  if (unchanged) {
    return {
      action: "retry",
      session,
      remote,
      message: "Retry this approved revision using its existing calendar identifier.",
    };
  }
  if (d.state === "POSTING" || d.state === "UNCERTAIN") {
    return blocked("Load and resolve the previous attempt before editing the run.");
  }
  return {
    action: remote ? "update" : "create",
    session,
    remote,
    message: remote
      ? "This updates the loaded run on Intervals.icu."
      : "This sends the edited run for the first time.",
  };
}
