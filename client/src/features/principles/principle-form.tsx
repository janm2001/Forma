import {
  type JournalEntry,
  type PlanRace,
  type Principle,
  type PrincipleSource,
  planRaceSchema,
} from "@forma/contracts";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { removePrinciple, savePrinciple } from "./actions";
import { list, phaseLabels, raceLabels, sourceLabels, state } from "./format";
import styles from "./principles.module.css";
import { RuleEditor } from "./rule-editor";

function Disagreements({ entry }: { entry: JournalEntry }) {
  if (!entry.disagreements.length) return null;
  const blocking = entry.active && entry.disagreements.some(({ active }) => active);
  return (
    <div className={styles.disagreements}>
      <h3 className={styles.mono}>Disagrees with</h3>
      <ul>
        {entry.disagreements.map(({ key, title, source, active, races, phases }) => (
          <li key={key}>
            <Link href={`/principles?item=${key}`} scroll={false}>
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
        <p className={styles.warning}>
          Both are on. Plans follow your approach first, then John Davis, Renato Canova and Marius
          Bakken.
        </p>
      )}
    </div>
  );
}

export function PrincipleForm({
  entry,
  dirty,
  onDirty,
  onSaved,
  onRemoved,
  onReload,
}: {
  entry: JournalEntry;
  dirty: boolean;
  onDirty: (dirty: boolean) => void;
  onSaved: (principle: Principle) => Promise<void>;
  onRemoved: () => Promise<void>;
  onReload: () => Promise<void>;
}) {
  const { key, active, revision } = entry;
  const [title, setTitle] = useState(entry.title);
  const [text, setText] = useState(entry.text);
  const [source, setSource] = useState(entry.source);
  const [link, setLink] = useState(entry.link ?? "");
  const [races, setRaces] = useState(entry.races);
  const [rule, setRule] = useState(entry.rule);
  const [failure, setFailure] = useState<{ error: string; code?: string }>();
  const [pending, start] = useTransition();
  const form = useRef<HTMLFormElement>(null);
  const url = link.trim();
  // Only the rule reaches a plan, so new numbers in the text alone would change nothing.
  const onlyText = !!rule && text.trim() !== entry.text.trim() && rule === entry.rule;
  const badLink = !!url && !/^https?:\/\/\S+$/.test(url);

  function edit<T>(set: (value: T) => void) {
    return (value: T) => {
      onDirty(true);
      // A correction answers the last message. A conflict stays until the page is reloaded.
      setFailure((last) => (last?.code === "stalePrinciple" ? last : undefined));
      set(value);
    };
  }
  function toggle(race: PlanRace) {
    const next = races.includes(race) ? races.filter((r) => r !== race) : [...races, race];
    edit(setRaces)(planRaceSchema.options.filter((option) => next.includes(option)));
  }

  function save(nextActive: boolean) {
    const marked = form.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    if (marked) {
      marked.focus();
      setFailure({ error: "Correct the marked value first." });
      return;
    }
    if (!title.trim()) {
      form.current?.querySelector("textarea")?.focus();
      setFailure({ error: "Give this principle a short title first." });
      return;
    }
    setFailure(undefined);
    start(async () => {
      const result = await savePrinciple(key, {
        revision,
        title: title.trim(),
        text: text.trim(),
        source,
        link: url || null,
        races,
        rule,
        // A note has nothing for a plan to follow.
        active: nextActive && !!rule,
      }).catch(() => ({ error: "Couldn’t confirm the save. Your edits are still here." }));
      if ("error" in result) setFailure(result);
      else {
        onDirty(false);
        await onSaved(result.data);
      }
    });
  }
  function remove() {
    if (!window.confirm(`Delete “${entry.title}”?`)) return;
    setFailure(undefined);
    start(async () => {
      const result = await removePrinciple(key).catch(() => ({
        error: "Couldn’t confirm the deletion. Reload the page to check.",
      }));
      if ("error" in result) setFailure(result);
      else await onRemoved();
    });
  }

  return (
    <form
      ref={form}
      className={styles.entry}
      noValidate
      aria-label={entry.title || "New principle"}
      onSubmit={(event) => {
        event.preventDefault();
        if (!pending) save(active);
      }}
    >
      <p className={styles.crumb}>
        {revision ? `Version ${revision} / ${state(entry)}` : "Not saved yet"}
      </p>
      <textarea
        className={styles.title}
        aria-label="Title"
        rows={1}
        maxLength={120}
        value={title}
        placeholder="New principle"
        // Titles stay on one line, however long they wrap.
        onKeyDown={(event) => event.key === "Enter" && event.preventDefault()}
        onChange={(event) => edit(setTitle)(event.target.value.replace(/\s*\n\s*/g, " "))}
      />
      <textarea
        className={styles.text}
        aria-label="Principle"
        rows={3}
        maxLength={6000}
        value={text}
        placeholder="Write what you want in your training, and why."
        onChange={(event) => edit(setText)(event.target.value)}
      />
      <fieldset className={styles.races} aria-labelledby="races">
        <span id="races" className={styles.mono}>
          Plans for
        </span>
        {planRaceSchema.options.map((race) => (
          <button
            type="button"
            key={race}
            aria-pressed={races.includes(race)}
            onClick={() => toggle(race)}
          >
            {raceLabels[race]}
          </button>
        ))}
      </fieldset>
      <RuleEditor rule={rule} onChange={edit(setRule)} />
      <Disagreements entry={entry} />
      <div className={styles.source}>
        <label>
          <span className={styles.mono}>From</span>
          <select
            value={source}
            onChange={(event) => edit(setSource)(event.target.value as PrincipleSource)}
          >
            {(Object.keys(sourceLabels) as PrincipleSource[]).map((option) => (
              <option key={option} value={option}>
                {sourceLabels[option]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={styles.mono}>Link</span>
          <input
            type="url"
            value={link}
            maxLength={500}
            placeholder="Optional"
            aria-invalid={badLink}
            onChange={(event) => edit(setLink)(event.target.value)}
          />
        </label>
        {url && !badLink && (
          <a className={styles.read} href={url} target="_blank" rel="noreferrer">
            Read source ↗
          </a>
        )}
      </div>
      <div className={styles.foot}>
        <div role="status">
          {failure ? (
            <p className={styles.warning}>
              {failure.error}{" "}
              {failure.code === "stalePrinciple" && (
                <button type="button" onClick={() => void onReload()}>
                  Discard edits and reload
                </button>
              )}
            </p>
          ) : (
            <p>
              {pending
                ? "Saving…"
                : dirty
                  ? onlyText
                    ? "Unsaved changes. Plans follow the numbers, not the text."
                    : "Unsaved changes."
                  : active
                    ? "On. Your plans will follow this."
                    : rule
                      ? "Drafts stay out of your plans."
                      : "A note. Choose what it decides if a plan should follow it."}
            </p>
          )}
        </div>
        {(active || rule) && (
          <button
            type={active ? "submit" : "button"}
            disabled={pending || (active && !dirty)}
            onClick={active ? undefined : () => save(true)}
          >
            {active ? "Save changes" : "Turn on ↗"}
          </button>
        )}
        <button
          type={active ? "button" : "submit"}
          className={styles.quiet}
          disabled={pending || (!active && !dirty)}
          onClick={active ? () => save(false) : undefined}
        >
          {active ? "Turn off" : rule ? "Save draft" : "Save note"}
        </button>
        {revision > 0 && (
          <button type="button" className={styles.quiet} disabled={pending} onClick={remove}>
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
