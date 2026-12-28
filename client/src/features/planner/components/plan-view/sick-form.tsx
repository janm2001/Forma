import type { Plan } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { markSick } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { sickFormSchema, sickFormValues } from "../../schemas/sick-form";
import { showPlanner } from "../../utils/address";
import { FormFoot } from "../day-forms/form-foot";
import shared from "../planner.module.css";
import styles from "./plan-view.module.css";

export function SickForm({
  plan,
  today,
  onClose,
}: {
  plan: Plan;
  today: string;
  onClose: () => void;
}) {
  const { register, handleSubmit, reset, formState } = useForm({
    resolver: zodResolver(sickFormSchema),
    defaultValues: sickFormValues(plan, today),
  });
  const { errors, isDirty } = formState;
  useUnsavedWarning(isDirty, reset);
  const { pending, error, run } = usePlanChange();
  const save = handleSubmit((days) =>
    run(
      () => markSick(plan.id, { revision: plan.revision, ...days }),
      () => {
        onClose();
        showPlanner({ day: days.to });
      },
    ),
  );
  return (
    <form className={styles.sick} onSubmit={save} aria-label="Sick days">
      <div className={shared.fields}>
        <label className={shared.field}>
          First sick day
          <input {...register("from")} type="date" required />
        </label>
        <label className={shared.field}>
          Last sick day
          <input {...register("to")} type="date" required aria-invalid={!!errors.to} />
        </label>
      </div>
      <FormFoot
        label={plan.state === "DRAFT" ? "Save sick days" : "Open as a draft ↗"}
        pending={pending}
        error={errors.to?.message ?? error}
        onClose={onClose}
      />
    </form>
  );
}
