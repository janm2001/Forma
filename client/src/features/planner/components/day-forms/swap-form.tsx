import type { Plan, PlanDay } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { swapDays } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { swapFormSchema } from "../../schemas/day-form";
import { addDays, dayDate, monday } from "../../utils/dates";
import { dayTitle } from "../../utils/titles";
import shared from "../planner.module.css";
import styles from "./day-forms.module.css";
import { FormFoot } from "./form-foot";

/** Swaps this day with one from the same week or a week next to it. */
export function SwapForm({
  plan,
  day: { localDate },
  today,
  onClose,
  onSwapped,
}: {
  plan: Plan;
  day: PlanDay;
  today: string;
  onClose: () => void;
  onSwapped: (date: string) => void;
}) {
  const { register, handleSubmit, watch } = useForm({
    resolver: zodResolver(swapFormSchema),
    defaultValues: { to: "" },
  });
  const { pending, error, run } = usePlanChange();
  const first = addDays(monday(localDate), -7);
  const last = addDays(monday(localDate), 13);
  const choices = plan.days.filter(
    (item) =>
      item.part === 1 &&
      item.kind !== "race" &&
      item.localDate !== localDate &&
      item.localDate >= today &&
      item.localDate >= first &&
      item.localDate <= last,
  );
  const swap = handleSubmit(({ to }) =>
    run(
      () => swapDays(plan.id, { revision: plan.revision, from: localDate, to }),
      () => onSwapped(to),
    ),
  );
  return (
    <form className={styles.dayForm} onSubmit={swap}>
      <label className={shared.field}>
        Swap with
        <select {...register("to")}>
          <option value="" disabled>
            Choose a day
          </option>
          {choices.map((item) => (
            <option key={item.localDate} value={item.localDate}>
              {dayDate(item.localDate)} ·{" "}
              {dayTitle(plan.days.filter((part) => part.localDate === item.localDate))}
            </option>
          ))}
        </select>
      </label>
      <FormFoot
        label="Swap days"
        pending={pending}
        error={error}
        disabled={!watch("to")}
        onClose={onClose}
      />
    </form>
  );
}
