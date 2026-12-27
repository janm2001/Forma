export function GarminNote({ error }: { error: boolean }) {
  return (
    <p>
      {error
        ? "Intervals.icu reports a Garmin upload error. Check the calendar entry."
        : "Garmin Connect sync and watch delivery are unverified. Sync your Forerunner 265 and check today’s workout."}
    </p>
  );
}
