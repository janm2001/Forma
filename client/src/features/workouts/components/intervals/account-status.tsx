import { settingText } from "../../utils/account";
import { formatPace } from "../../utils/format";
import { CalendarStatus, type Connected } from "./calendar-status";

/** What Forma reads from a connected account, and where a workout could get stuck. */
export function AccountStatus({ account, date }: { account: Connected; date: string }) {
  const { athlete, thresholdSPerKm, zoneUpperPercent, sessions } = account;
  return (
    <>
      <p>
        {athlete} · Threshold {thresholdSPerKm ? `${formatPace(thresholdSPerKm)}/km` : "unset"} ·{" "}
        {zoneUpperPercent.length || "No"} running pace zones
      </p>
      <CalendarStatus snapshot={account} date={date} />
      {!sessions && <p>Saved runs unavailable. Check that local PostgreSQL is running.</p>}
      <p>
        Garmin Training {settingText(account.garminTraining, "connected", "disconnected")} · Workout
        uploads {settingText(account.uploadWorkouts, "on", "off")}
        {account.hasUploadFilters && " · Upload filters active"}
      </p>
    </>
  );
}
