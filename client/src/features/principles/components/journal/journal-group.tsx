import type { JournalEntry, PrincipleSource } from "@forma/contracts";
import Link from "next/link";
import { principleLink } from "../../utils/journal";
import { sourceLabels, state } from "../../utils/labels";
import shared from "../principles.module.css";
import styles from "./journal.module.css";

/** The principles of one coach. A search shows every match, whether the group is open or not. */
export function JournalGroup({
  source,
  entries,
  found,
  isSearch,
  isOpen,
  current,
  onToggle,
}: {
  source: PrincipleSource;
  entries: JournalEntry[];
  // The ones that match the search.
  found: JournalEntry[];
  isSearch: boolean;
  isOpen: boolean;
  current?: string;
  onToggle: () => void;
}) {
  if (!found.length) return null;
  const shown = isSearch || isOpen;
  return (
    <section>
      <h2 className={shared.mono}>
        {isSearch ? (
          <span className={styles.found}>{sourceLabels[source]}</span>
        ) : (
          <button
            type="button"
            className={styles.group}
            aria-expanded={shown}
            data-current={!shown && entries.some(({ key }) => key === current)}
            onClick={onToggle}
          >
            {sourceLabels[source]}
            <small>{entries.length}</small>
          </button>
        )}
      </h2>
      {shown &&
        found.map((entry) => (
          <Link
            key={entry.key}
            href={principleLink(entry.key)}
            scroll={false}
            aria-current={entry.key === current ? "true" : undefined}
          >
            {entry.title}
            <small data-on={entry.active}>{state(entry)}</small>
          </Link>
        ))}
    </section>
  );
}
