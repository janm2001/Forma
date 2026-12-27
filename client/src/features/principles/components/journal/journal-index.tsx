import type { JournalEntry, PrincipleSource } from "@forma/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type JournalSection, principleLink } from "../../utils/journal";
import shared from "../principles.module.css";
import styles from "./journal.module.css";
import { JournalGroup } from "./journal-group";

export function JournalIndex({
  sections,
  current,
  item,
}: {
  sections: JournalSection[];
  current?: string;
  // The principle in the address.
  item?: string;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Partial<Record<PrincipleSource, boolean>>>({});
  // A link to a principle opens its group, so the athlete can see where it is.
  const linked = sections.find(({ entries }) => entries.some(({ key }) => key === item))?.source;
  useEffect(() => {
    if (item && linked) setOpen((groups) => ({ ...groups, [linked]: true }));
  }, [item, linked]);
  const words = search.trim().toLowerCase();
  const matches = ({ title, text }: JournalEntry) =>
    `${title} ${text}`.toLowerCase().includes(words);
  const hasMatch = sections.some(({ entries }) => entries.some(matches));

  return (
    <nav className={styles.index} aria-label="Principles">
      <input
        type="search"
        aria-label="Search principles"
        placeholder="Search principles"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <Link
        className={styles.add}
        href={principleLink("new")}
        scroll={false}
        aria-current={current === "new" ? "true" : undefined}
      >
        + New principle
      </Link>
      {sections.map(({ source, entries }) => (
        <JournalGroup
          key={source}
          source={source}
          entries={entries}
          found={entries.filter(matches)}
          isSearch={!!words}
          isOpen={!!open[source]}
          current={current}
          onToggle={() => setOpen((groups) => ({ ...groups, [source]: !groups[source] }))}
        />
      ))}
      {words && !hasMatch && <p className={shared.empty}>No match.</p>}
    </nav>
  );
}
