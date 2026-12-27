import type { JournalEntry } from "@forma/contracts";
import Link from "next/link";
import { principleLink } from "../../utils/journal";
import { list, phaseLabels, raceLabels, sourceLabels } from "../../utils/labels";
import shared from "../principles.module.css";
import styles from "./form.module.css";

/** Other principles that give another answer for the same race and phase. */
export function Disagreements({ entry }: { entry: JournalEntry }) {
  if (!entry.disagreements.length) return null;
  const blocking = entry.active && entry.disagreements.some(({ active }) => active);
  return (
    <div className={styles.disagreements}>
      <h3 className={shared.mono}>Disagrees with</h3>
      <ul>
        {entry.disagreements.map(({ key, title, source, active, races, phases }) => (
          <li key={key}>
            <Link href={principleLink(key)} scroll={false}>
              {title}
            </Link>{" "}
            <span>
              {sourceLabels[source]}, {active ? "on" : "draft"} ·{" "}
              {list.format(phases.map((phase) => phaseLabels[phase]))} ·{" "}
              {list.format(races.map((race) => raceLabels[race]))}
            </span>
          </li>
        ))}
      </ul>
      {blocking && (
        <p className={shared.warning}>
          Both are on. Plans follow your approach first, then John Davis, Renato Canova and Marius
          Bakken.
        </p>
      )}
    </div>
  );
}
