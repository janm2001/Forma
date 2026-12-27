import type { Plan, PlanDay, PlanOption } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { editDay } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { dayFormSchema } from "../../schemas/day-form";
import { amount } from "../../utils/amounts";
import shared from "../planner.module.css";
import styles from "./day-forms.module.css";
import { FormFoot } from "./form-foot";
import { KindField } from "./kind-field";
import { WorkoutPicker } from "./workout-picker";

/** Changes one workout, by hand or with one from the list. */
export function EditForm({
  plan,
  day,
  evening,
  onDirty,
  onClose,
}: {
  plan: Plan;
  day: PlanDay;
  // The second run of a day that isn't a special block.
  evening?: PlanDay;
  onDirty: (dirty: boolean) => void;
  onClose: () => void;
}) {
  const { register, handleSubmit, setValue, watch, formState } = useForm({
    resolver: zodResolver(dayFormSchema),
    defaultValues: {
      text: day.text,
      kind: day.kind === "race" ? "easy" : day.kind,
      keepEvening: day.kind !== "easy",
    },
  });
  const { isDirty } = formState;
  useEffect(() => onDirty(isDirty), [isDirty, onDirty]);
  const { pending, error, run } = usePlanChange();
  const [text, kind] = watch(["text", "kind"]);

  function pick(option: PlanOption) {
    if (option.kind === "race") return;
    setValue("text", option.text, { shouldDirty: true });
    setValue("kind", option.kind, { shouldDirty: true });
  }
  const save = handleSubmit(({ text, kind, keepEvening }) => {
    const { localDate, part } = day;
    const onlyRun = (evening && kind !== "rest" && !keepEvening) || undefined;
    run(
      () => editDay(plan.id, { revision: plan.revision, localDate, part, kind, text, onlyRun }),
      onClose,
    );
  });
  return (
    <form className={styles.dayForm} onSubmit={save}>
      <WorkoutPicker options={plan.options} onPick={pick} />
      {kind !== "rest" && (
        <label className={shared.field}>
          Or write it
          <textarea {...register("text")} rows={3} maxLength={1500} spellCheck={false} />
          <small>
            Paces can be @goal, @threshold, @10k, @95% 10k or @3:20/km. All but the last one change
            with your race times.
          </small>
        </label>
      )}
      <KindField registration={register("kind")} kind={kind} isPart={day.kind === "block"} />
      {evening && kind !== "rest" && (
        <label className={styles.check}>
          <input {...register("keepEvening")} type="checkbox" />
          Keep the evening run ({amount([evening], "km")})
        </label>
      )}
      <FormFoot
        label="Save workout"
        pending={pending}
        error={error}
        disabled={kind !== "rest" && !text.trim()}
        onClose={onClose}
      />
    </form>
  );
}
