"use client";

import type { Settings } from "@forma/contracts";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useUnsavedWarning } from "@/shared/unsaved";
import { saveSettings } from "./actions";
import { queryKey, useSettings } from "./queries";
import styles from "./settings.module.css";
import { readTimes, TimesFields, timeTexts } from "./times-fields";
import { readWeeks, WeekFields, weekTexts } from "./week-fields";

export function SettingsForm() {
  const { data, error, refetch } = useSettings();
  if (data) return <Form initial={data} />;
  return (
    <p role="status" className={styles.empty}>
      {error?.message ?? "Loading your settings…"}{" "}
      {error && (
        <button type="button" onClick={() => void refetch()}>
          Retry
        </button>
      )}
    </p>
  );
}

function Form({ initial }: { initial: Settings }) {
  const client = useQueryClient();
  // Later reads never reset what is being typed.
  const [loaded, setLoaded] = useState(initial);
  const [weeks, setWeeks] = useState(() => weekTexts(initial.values));
  const [times, setTimes] = useState(() => timeTexts(initial.values?.timesS));
  const [dirty, setDirty] = useState(false);
  const [failure, setFailure] = useState<{ error: string; code?: string }>();
  const [saving, startSave] = useTransition();
  const [discard] = useState(() => () => setDirty(false));
  useUnsavedWarning(dirty, discard);
  const { revision, recent } = loaded;

  function show(next: Settings) {
    setLoaded(next);
    setWeeks(weekTexts(next.values));
    setTimes(timeTexts(next.values?.timesS));
    setDirty(false);
    setFailure(undefined);
  }
  function save() {
    const training = readWeeks(weeks);
    if (!training) return setFailure({ error: "Enter your km a week now and the most you want." });
    const values = { ...training, timesS: readTimes(times) };
    setFailure(undefined);
    startSave(async () => {
      const result = await saveSettings({ revision, values }).catch(() => ({
        error: "Couldn’t confirm the save. Your edits are still here.",
      }));
      if ("error" in result) return setFailure(result);
      client.setQueryData(queryKey, result.data);
      show(result.data);
    });
  }

  return (
    <form
      className={styles.settings}
      aria-label="Settings"
      onChange={() => setDirty(true)}
      onSubmit={(event) => {
        event.preventDefault();
        const marked = event.currentTarget.querySelector<HTMLElement>('[aria-invalid="true"]');
        if (marked) return marked.focus();
        if (!saving) save();
      }}
    >
      <fieldset>
        <legend>Your training week</legend>
        <p>
          {recent
            ? `Your imported runs show ${recent.averageWeekKm} km a week in the last 4 weeks and ${recent.highestWeekKm} km in your highest week of the last 12.`
            : "Import your runs in Workouts to see how much you run now."}
        </p>
        <WeekFields weeks={weeks} onChange={setWeeks} />
      </fieldset>
      <fieldset>
        <legend>Times you can run now</legend>
        <p>One time is enough. Your training paces come from these, and Forma fills in the rest.</p>
        <div className={styles.fields}>
          <TimesFields times={times} onChange={setTimes} />
        </div>
      </fieldset>
      <div className={styles.foot}>
        <button type="submit" disabled={saving || (!dirty && revision > 0)}>
          Save settings
        </button>
        <div role="status">
          {failure ? (
            <p className={styles.warning}>
              {failure.error}{" "}
              {failure.code === "staleSettings" && (
                <button
                  type="button"
                  onClick={async () => {
                    await client.invalidateQueries({ queryKey });
                    const latest = client.getQueryData<Settings>(queryKey);
                    if (latest) show(latest);
                  }}
                >
                  Discard edits and reload
                </button>
              )}
            </p>
          ) : saving ? (
            <p>Saving…</p>
          ) : dirty ? (
            <p>Unsaved changes</p>
          ) : revision ? (
            <p>
              Saved. The next plan you build uses this.{" "}
              <Link href="/planner?view=setup">Build a new draft ↗</Link>
            </p>
          ) : (
            loaded.values && <p>Filled in from what Forma knows. Save to keep it.</p>
          )}
        </div>
      </div>
    </form>
  );
}
