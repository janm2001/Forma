import type { IntervalsSnapshot } from "@forma/contracts";
import { intervalsErrors } from "@/shared/utils/intervals-errors";
import shared from "../workouts.module.css";
import { AccountStatus } from "./account-status";
import styles from "./intervals.module.css";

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
      <div className={shared.row}>
        <strong>Intervals.icu</strong>
        <button type="button" onClick={refresh} disabled={pending}>
          {pending ? "Refreshing…" : "Refresh"}
        </button>
      </div>
      <div role="status">
        {pending && !result ? (
          <p>Checking running settings, calendar and Garmin connection…</p>
        ) : !result ? (
          <p>Waiting for running paces, today’s workouts and Garmin sync settings.</p>
        ) : result.status !== "connected" ? (
          <p>{intervalsErrors[result.status]}</p>
        ) : (
          <AccountStatus account={result} date={date} />
        )}
      </div>
    </section>
  );
}
