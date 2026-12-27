import { type LibraryRange, libraryRangeSchema, type Variation } from "@forma/contracts";
import { useRouter } from "next/navigation";
import { intentLabels } from "../../utils/format";
import type { HistoryView } from "../../utils/history-view";
import shared from "../library.module.css";
import styles from "./history.module.css";

const ranges: Record<LibraryRange, string> = { recent: "Last 90 days", all: "All imported" };

/** The workout, and which of its sessions are shown. */
export function HistoryHeading({
  variation: { label, intent, recovery, completions, partials: partialCount },
  view: { range, partials },
  link,
}: {
  variation: Variation;
  view: HistoryView;
  link: (next: Partial<HistoryView>) => string;
}) {
  const router = useRouter();
  const show = (next: Partial<HistoryView>) => router.replace(link(next), { scroll: false });
  return (
    <header className={shared.heading}>
      <h1>
        {label} <span>{intent ? intentLabels[intent] : "Needs review"}</span>
      </h1>
      <div className={styles.controls}>
        <label>
          <span className={styles.hidden}>Period</span>
          <select
            value={range}
            onChange={(event) => show({ range: libraryRangeSchema.parse(event.target.value) })}
          >
            {libraryRangeSchema.options.map((option) => (
              <option key={option} value={option}>
                {ranges[option]}
              </option>
            ))}
          </select>
        </label>
        <p>
          {recovery ? `${recovery} recovery` : "No recovery"} · {completions} full · {partialCount}{" "}
          partial
        </p>
        {partialCount > 0 && (
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={partials}
              onChange={(event) => show({ partials: event.target.checked })}
            />
            Include partial sessions
          </label>
        )}
      </div>
    </header>
  );
}
