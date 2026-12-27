"use client";

import { type JournalEntry, type PrincipleSource, planRaceSchema } from "@forma/contracts";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { confirmLeave, useUnsavedWarning } from "@/shared/unsaved";
import { sourceLabels, state } from "./format";
import { PrincipleForm } from "./principle-form";
import styles from "./principles.module.css";
import { useJournal } from "./queries";

const link = (key: string) => `/principles?item=${key}`;

const blank = (key: string): JournalEntry => ({
  key,
  title: "",
  text: "",
  source: "own",
  link: null,
  races: [...planRaceSchema.options],
  rule: null,
  active: false,
  revision: 0,
  disagreements: [],
});

export function Principles({ item }: { item?: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const query = useJournal();
  const [dirty, setDirty] = useState(false);
  const [reloads, setReloads] = useState(0);
  const [search, setSearch] = useState("");
  const [draftKey, setDraftKey] = useState("");
  const [open, setOpen] = useState<Partial<Record<PrincipleSource, boolean>>>({});
  // Browsers create the key so that a repeated save cannot add the principle twice.
  useEffect(() => {
    setDirty(false);
    if (item === "new") setDraftKey(crypto.randomUUID());
  }, [item]);
  const [discard] = useState(() => () => setDirty(false));
  useUnsavedWarning(dirty, discard);

  const journal = query.data;
  // A link to a principle opens its group, so the athlete can see where it is.
  const linked = journal?.find(({ key }) => key === item)?.source;
  useEffect(() => {
    if (item && linked) setOpen((groups) => ({ ...groups, [linked]: true }));
  }, [item, linked]);
  if (!journal)
    return (
      <p role="status" className={styles.empty}>
        {query.error?.message ?? "Loading your principles…"}{" "}
        {query.error && (
          <button type="button" onClick={() => void query.refetch()}>
            Retry
          </button>
        )}
      </p>
    );
  const sections = (Object.keys(sourceLabels) as PrincipleSource[]).map((source) => ({
    source,
    items: journal.filter((entry) => entry.source === source),
  }));
  const isNew = item === "new" || !journal.length;
  const saved = journal.find(({ key }) => key === (isNew ? draftKey : item));
  const selected =
    saved ??
    (isNew ? (draftKey ? blank(draftKey) : undefined) : sections.find((s) => s.items[0])?.items[0]);
  const current = isNew ? "new" : selected?.key;
  const words = search.trim().toLowerCase();
  const matches = ({ title, text }: JournalEntry) =>
    `${title} ${text}`.toLowerCase().includes(words);
  const refresh = async () => {
    await query.refetch();
  };

  return (
    <div className={styles.book}>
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
          href={link("new")}
          scroll={false}
          aria-current={isNew ? "true" : undefined}
        >
          + New principle
        </Link>
        {sections.map(({ source, items }) => {
          const found = items.filter(matches);
          // A search shows every match, whether its group is open or not.
          const shown = Boolean(words) || Boolean(open[source]);
          return (
            found.length > 0 && (
              <section key={source}>
                <h2 className={styles.mono}>
                  {words ? (
                    <span className={styles.found}>{sourceLabels[source]}</span>
                  ) : (
                    <button
                      type="button"
                      className={styles.group}
                      aria-expanded={shown}
                      data-current={!shown && items.some(({ key }) => key === current)}
                      onClick={() =>
                        setOpen((groups) => ({ ...groups, [source]: !groups[source] }))
                      }
                    >
                      {sourceLabels[source]}
                      <small>{items.length}</small>
                    </button>
                  )}
                </h2>
                {shown &&
                  found.map((entry) => (
                    <Link
                      key={entry.key}
                      href={link(entry.key)}
                      scroll={false}
                      aria-current={entry.key === current ? "true" : undefined}
                    >
                      {entry.title}
                      <small data-on={entry.active}>{state(entry)}</small>
                    </Link>
                  ))}
              </section>
            )
          );
        })}
        {words && !journal.some(matches) && <p className={styles.empty}>No match.</p>}
      </nav>
      <label className={styles.picker}>
        <span className={styles.hidden}>Principle</span>
        <select
          value={current}
          onChange={(event) => {
            if (dirty && !confirmLeave()) return;
            setDirty(false);
            router.push(link(event.target.value), { scroll: false });
          }}
        >
          <option value="new">+ New principle</option>
          {sections.map(
            ({ source, items }) =>
              items.length > 0 && (
                <optgroup key={source} label={sourceLabels[source]}>
                  {items.map((entry) => (
                    <option key={entry.key} value={entry.key}>
                      {entry.title} · {state(entry)}
                    </option>
                  ))}
                </optgroup>
              ),
          )}
        </select>
      </label>
      {selected && (
        <PrincipleForm
          key={`${selected.key}-${reloads}`}
          entry={selected}
          dirty={dirty}
          onDirty={setDirty}
          onSaved={async (principle) => {
            // Show the new version at once. Disagreements follow with the next read.
            client.setQueryData<JournalEntry[]>(["principles"], (all = []) =>
              all.some(({ key }) => key === principle.key)
                ? all.map((entry) =>
                    entry.key === principle.key ? { ...entry, ...principle } : entry,
                  )
                : [...all, { ...principle, disagreements: [] }],
            );
            if (isNew) router.replace(link(principle.key), { scroll: false });
            await refresh();
          }}
          onRemoved={async () => {
            setDirty(false);
            router.replace("/principles", { scroll: false });
            await refresh();
          }}
          onReload={async () => {
            await refresh();
            setDirty(false);
            setReloads(reloads + 1);
          }}
        />
      )}
    </div>
  );
}
