import type { ActivitySummary } from "@forma/contracts";
import { day } from "../../utils/format";
import { type Metric, metrics } from "../../utils/metrics";
import shared from "../library.module.css";
import styles from "./history.module.css";

function change(metric: Metric, first: number, latest: number) {
  const difference = Math.round(latest) - Math.round(first);
  if (!difference) return "Same as";
  const size = Math.abs(difference);
  if (metric === "pace") return `${size} s/km ${difference < 0 ? "faster" : "slower"} than`;
  return `${size}${metric === "heart" ? " bpm" : ""} ${difference < 0 ? "lower" : "higher"} than`;
}

export function Latest({ sessions, metric }: { sessions: ActivitySummary[]; metric: Metric }) {
  const { latest: title, read, format } = metrics[metric];
  const measured = sessions.flatMap((session) => {
    const value = read(session);
    return value === null ? [] : [{ session, value }];
  });
  const first = measured[0];
  const latest = measured.at(-1);
  const [value = "—", unit] = latest ? format(latest.value).split(/(?=\/)|\s/) : [];
  return (
    <aside className={`${shared.side} ${styles.latest}`}>
      <h2 className={shared.mono}>{title}</h2>
      <p>
        <strong>{value}</strong> {unit}
      </p>
      {latest && (
        <p>
          {day(latest.session.localDate)}
          {first && first !== latest
            ? ` · ${change(metric, first.value, latest.value)} ${day(first.session.localDate)}`
            : " · One session, nothing to compare yet"}
        </p>
      )}
      <p>
        {measured.length} of {sessions.length} {sessions.length === 1 ? "session" : "sessions"}{" "}
        measured
      </p>
    </aside>
  );
}
