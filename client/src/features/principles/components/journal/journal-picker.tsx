import type { JournalSection } from "../../utils/journal";
import { sourceLabels, state } from "../../utils/labels";
import styles from "./journal.module.css";

/** Takes the place of the index on small screens. */
export function JournalPicker({
  sections,
  current,
  onPick,
}: {
  sections: JournalSection[];
  current?: string;
  onPick: (key: string) => void;
}) {
  return (
    <label className={styles.picker}>
      <span className={styles.hidden}>Principle</span>
      <select value={current} onChange={(event) => onPick(event.target.value)}>
        <option value="new">+ New principle</option>
        {sections.map(
          ({ source, entries }) =>
            entries.length > 0 && (
              <optgroup key={source} label={sourceLabels[source]}>
                {entries.map((entry) => (
                  <option key={entry.key} value={entry.key}>
                    {entry.title} · {state(entry)}
                  </option>
                ))}
              </optgroup>
            ),
        )}
      </select>
    </label>
  );
}
