import type { Settings } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import type { ApiFailure } from "@/shared/api/local-api";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { saveSettings } from "../api/actions";
import { useSettingsCache } from "../api/queries";
import { settingsFormSchema, settingsFormValues } from "../schemas/settings-form";
import styles from "./settings.module.css";
import { SettingsStatus } from "./settings-status";
import { TimesFields } from "./times-fields";
import { WeekFields } from "./week-fields";

export function SettingsForm({ initial }: { initial: Settings }) {
  const cache = useSettingsCache();
  // Later reads never reset what is being typed.
  const [loaded, setLoaded] = useState(initial);
  const [failure, setFailure] = useState<ApiFailure>();
  const form = useForm({
    resolver: zodResolver(settingsFormSchema),
    mode: "onChange",
    defaultValues: settingsFormValues(initial),
  });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedWarning(isDirty, form.reset);
  const { revision, recent, values: saved } = loaded;

  function show(next: Settings) {
    setLoaded(next);
    form.reset(settingsFormValues(next));
    setFailure(undefined);
  }
  const save = form.handleSubmit(async ({ weeks, times }) => {
    setFailure(undefined);
    const values = { ...weeks, timesS: times };
    const result = await saveSettings({ revision, values }).catch(
      (): ApiFailure => ({ error: "Couldn’t confirm the save. Your edits are still here." }),
    );
    if ("error" in result) return setFailure(result);
    cache.set(result.data);
    show(result.data);
  });
  async function reload() {
    const latest = await cache.reload();
    if (latest) show(latest);
  }

  return (
    <FormProvider {...form}>
      <form className={styles.settings} aria-label="Settings" onSubmit={save}>
        <fieldset>
          <legend>Your training week</legend>
          <p>
            {recent
              ? `Your imported runs show ${recent.averageWeekKm} km a week in the last 4 weeks and ${recent.highestWeekKm} km in your highest week of the last 12.`
              : "Import your runs in Workouts to see how much you run now."}
          </p>
          <WeekFields />
        </fieldset>
        <fieldset>
          <legend>Times you can run now</legend>
          <p>
            One time is enough. Your training paces come from these, and Forma fills in the rest.
          </p>
          <div className={styles.fields}>
            <TimesFields />
          </div>
        </fieldset>
        <div className={styles.foot}>
          <button type="submit" disabled={isSubmitting || (!isDirty && revision > 0)}>
            Save settings
          </button>
          <SettingsStatus
            failure={failure}
            saving={isSubmitting}
            dirty={isDirty}
            isSaved={revision > 0}
            hasValues={!!saved}
            onReload={reload}
          />
        </div>
      </form>
    </FormProvider>
  );
}
