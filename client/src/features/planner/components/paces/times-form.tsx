import type { Plan } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { TimeField, TimesFields, timesValues, useSettingsCache } from "@/features/settings";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { formatTime } from "@/shared/utils/race-time";
import { editTimes } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { timesFormSchema } from "../../schemas/times-form";
import styles from "../planner.module.css";

export function TimesForm({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const { goalTimeS, timesS } = plan.settings;
  const form = useForm({
    resolver: zodResolver(timesFormSchema),
    mode: "onChange",
    defaultValues: { goalTime: formatTime(goalTimeS), times: timesValues(timesS) },
  });
  const { isDirty } = form.formState;
  useUnsavedWarning(isDirty, form.reset);
  const { pending, error, run } = usePlanChange();
  const settings = useSettingsCache();
  const save = form.handleSubmit(({ goalTime, times }) =>
    run(
      () => editTimes(plan.id, { revision: plan.revision, timesS: times, goalTimeS: goalTime }),
      () => {
        void settings.refresh();
        onClose();
      },
    ),
  );
  return (
    <FormProvider {...form}>
      <form onSubmit={save}>
        <p>
          Every coming workout gets new paces. Past days stay as they were. Settings keeps these
          times too.
        </p>
        <div className={styles.fields}>
          <TimeField name="goalTime" label="Goal time" required />
          <TimesFields />
        </div>
        <div className={styles.foot}>
          <div role="status">{error && <p className={styles.warning}>{error}</p>}</div>
          <button type="submit" disabled={pending || !isDirty}>
            {pending ? "Saving…" : "Save times"}
          </button>
          <button type="button" className={styles.quiet} disabled={pending} onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
