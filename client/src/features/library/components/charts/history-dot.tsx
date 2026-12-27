import { isPartial } from "../../utils/format";
import type { HistoryPoint } from "../../utils/metrics";
import styles from "./charts.module.css";

/** Opens a session. A partial one is hollow. */
export function HistoryDot({
  point: { id, value, session },
  cx,
  cy,
  onSelect,
}: {
  point: HistoryPoint;
  cx?: number;
  cy?: number;
  onSelect: (id: string) => void;
}) {
  if (value === null || cx === undefined || cy === undefined) return <g />;
  return (
    // The session rows below offer the same action to keyboard users.
    // biome-ignore lint/a11y/noStaticElementInteractions: duplicates the row link
    <g onClick={() => onSelect(id)} className={styles.dot}>
      <circle cx={cx} cy={cy} r={16} fill="transparent" />
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={isPartial(session) ? "var(--canvas)" : "var(--plot)"}
        stroke="var(--plot)"
        strokeWidth={2}
      />
    </g>
  );
}
