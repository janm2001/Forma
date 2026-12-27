import type { ReviewResult } from "@forma/contracts";
import { intervalsErrors } from "@/shared/utils/intervals-errors";
import { settingText } from "../../utils/account";
import { CalendarStatus } from "../intervals/calendar-status";

/** What the check of today's calendar found. */
export function CalendarResult({ result }: { result: ReviewResult | null }) {
  if (!result) return <p>Couldn’t check today’s calendar. Try again before adding the workout.</p>;
  const account = result.account;
  if (account.status !== "connected") return <p>{intervalsErrors[account.status]}</p>;
  return (
    <>
      <p>
        {account.athlete} · Garmin Training{" "}
        {settingText(account.garminTraining, "connected", "disconnected")} · Uploads{" "}
        {settingText(account.uploadWorkouts, "on", "off")}
      </p>
      {result.calendar === "matched" || result.calendar === "multiple" ? (
        <p>
          {result.calendar === "multiple"
            ? "Multiple matching runs found. Check the calendar for duplicates."
            : "Matching run found on Intervals.icu."}
        </p>
      ) : (
        result.delivery?.action !== "update" && (
          <CalendarStatus snapshot={account} date={account.localDate} />
        )
      )}
      {account.hasUploadFilters && <p>Check that Garmin upload filters allow running workouts.</p>}
      <strong>{result.delivery?.message}</strong>
    </>
  );
}
