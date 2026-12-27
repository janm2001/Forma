import type { Plans, TrainingSettings } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { TimesFields, useSettingsCache } from "@/features/settings";
import { confirmLeave, useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { buildDraft } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { planFormSchema, planFormValues } from "../../schemas/plan-form";
import shared from "../planner.module.css";
import { GoalFields } from "./goal-fields";
import { OtherRaces } from "./other-races";
import styles from "./setup.module.css";
import { SetupFoot } from "./setup-foot";
import { SetupWeeks } from "./setup-weeks";

/** Asks for everything a plan needs. A new draft keeps past days and days that were changed. */
export function SetupForm({
  plans,
  saved,
  onDone,
}: {
  plans: Plans;
  saved?: TrainingSettings | null;
  onDone: () => void;
}) {
  const hasPlan = !!(plans.draft ?? plans.approved);
  const form = useForm({
    resolver: zodResolver(planFormSchema),
    mode: "onChange",
    defaultValues: planFormValues(plans, saved),
  });
  const { isDirty } = form.formState;
  useUnsavedWarning(isDirty, form.reset);
  const settings = useSettingsCache();
  const { pending, error, run } = usePlanChange();
  const build = form.handleSubmit((values) =>
    run(
      () => buildDraft(values),
      () => {
        void settings.refresh();
        onDone();
      },
    ),
  );

  return (
    <FormProvider {...form}>
      <form className={`${shared.page} ${styles.setup}`} aria-label="Build a plan" onSubmit={build}>
        <h2>{hasPlan ? "Change your plan" : "Build a plan"}</h2>
        <GoalFields />
        <OtherRaces />
        <fieldset>
          <legend>Times you can run now</legend>
          <p>
            One time is enough. Forma fills in the others and sets your training paces from them.
          </p>
          <div className={shared.fields}>
            <TimesFields />
          </div>
        </fieldset>
        <SetupWeeks recent={plans.recent} />
        <SetupFoot
          error={error}
          pending={pending}
          hasPlan={hasPlan}
          onCancel={() => {
            if (!isDirty || confirmLeave()) onDone();
          }}
        />
      </form>
    </FormProvider>
  );
}
