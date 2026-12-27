import type { IntervalsSnapshot } from "@forma/contracts";

/** An account that Intervals.icu answered for. */
export type Connected = Extract<IntervalsSnapshot, { status: "connected" }>;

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
