import type { ActivityDetail, ActivitySummary } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { ApiFailure } from "@/shared/api/local-api";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { saveActivity } from "../../api/actions";
import { useRefreshLibrary } from "../../api/queries";
import { runFormSchema } from "../../schemas/run-form";
import { RunFields } from "./run-fields";
import { SaveBar } from "./save-bar";

export function RunForm({
  activity,
  onSaved,
  onReload,
}: {
  activity: ActivitySummary;
  onSaved: (detail: ActivityDetail) => void;
  onReload: () => Promise<void>;
}) {
  const { id, revision, name, intent, surface, rpe, rating, notes } = activity;
  const refresh = useRefreshLibrary();
  const [failure, setFailure] = useState<ApiFailure>();
  const form = useForm({
    resolver: zodResolver(runFormSchema),
    mode: "onChange",
    defaultValues: { name, intent, surface, rpe, rating, notes: notes ?? "" },
  });
  const { isDirty, isValid, isSubmitting } = form.formState;
  useUnsavedWarning(isDirty, form.reset);

  const save = form.handleSubmit(async (values) => {
    setFailure(undefined);
    const result = await saveActivity(id, { revision, ...values }).catch(
      (): ApiFailure => ({ error: "Couldn’t confirm the save. Your edits are still here." }),
    );
    if ("error" in result) return setFailure(result);
    await refresh();
    onSaved(result.data);
  });

  return (
    <form onSubmit={save}>
      <RunFields form={form} activity={activity} />
      <SaveBar
        failure={failure}
        saving={isSubmitting}
        dirty={isDirty}
        disabled={!isValid || isSubmitting || !isDirty}
        isImported={revision === 1}
        onReload={onReload}
      />
    </form>
  );
}
