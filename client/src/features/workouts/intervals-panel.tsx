import type { IntervalsSnapshot } from "@forma/contracts";
import { formatPace } from "./format";
import styles from "./workouts.module.css";

export const errors = {
  missing: "Add INTERVALS_API_KEY to api/.env and restart Forma.",
  rejected: "Access denied. Check your Intervals.icu key and permissions.",
  limited: "Intervals.icu rate limit reached. Try again later.",
  unavailable: "Couldn’t read Intervals.icu. Check your connection and retry.",
  offline: "Can’t reach the local API. Restart Forma and retry.",
};

type Connected = Extract<IntervalsSnapshot, { status: "connected" }>;

export function CalendarStatus({ snapshot, date }: { snapshot?: Connected; date: string }) {
  if (!snapshot) return <p>Today’s calendar hasn’t been checked.</p>;
  if (date !== snapshot.localDate) return <p>Refresh to check today’s calendar.</p>;
  if (!snapshot.workouts)
    return <p>Calendar unavailable. Existing workouts couldn’t be checked.</p>;
  if (!snapshot.workouts.length) return <p>No workouts planned today.</p>;
  const runs = snapshot.workouts.some((w) => /run/i.test(w.sport));
  return (
    <div>
      {runs && <strong>Run already planned today. Check for duplicates.</strong>}
      <p>
        Today on Intervals.icu · {snapshot.workouts.map((w) => `${w.name} (${w.sport})`).join(", ")}
      </p>
    </div>
  );
}

export function IntervalsPanel({
  result,
  refresh,
  pending,
  date,
}: {
  result: IntervalsSnapshot | { status: "offline" } | null;
  refresh: () => void;
  pending: boolean;
  date: string;
}) {
  return (
    <section className={styles.provider} aria-label="Intervals.icu">
      <div className={styles.row}>
        <strong>Intervals.icu</strong>
        <button type="button" onClick={refresh} disabled={pending}>
          {pending ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div role="status">
        {pending ? (
          <p>Checking running settings, calendar and Garmin connection…</p>
        ) : !result ? (
          <p>Refresh to check your running paces, today’s workouts and Garmin sync settings.</p>
        ) : result.status !== "connected" ? (
          <p>{errors[result.status]}</p>
        ) : (
          <>
            <p>
              {result.athlete} · Threshold{" "}
              {result.thresholdSPerKm ? `${formatPace(result.thresholdSPerKm)}/km` : "unset"} ·{" "}
              {result.zoneUpperPercent.length || "No"} running pace zones
            </p>
            <CalendarStatus snapshot={result} date={date} />
            {!result.sessions && (
              <p>Saved runs unavailable. Check that local PostgreSQL is running.</p>
            )}
            <p>
              Garmin Training{" "}
              {result.garminTraining === null
                ? "unknown"
                : result.garminTraining
                  ? "connected"
                  : "disconnected"}{" "}
              · Workout uploads{" "}
              {result.uploadWorkouts === null ? "unknown" : result.uploadWorkouts ? "on" : "off"}
              {result.hasUploadFilters && " · Upload filters active"}
            </p>
          </>
        )}
      </div>
    </section>
  );
}
