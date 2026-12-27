import type { FitnessCheck, RaceTimes } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { TimesFields, timesValues } from "@/features/settings";
import { newTimesSchema } from "../../schemas/times-form";
import styles from "../planner.module.css";
import { Evidence } from "./evidence";

/** The suggested times. Each one can be corrected before it is used. */
export function NewTimesForm({
  fitness,
  timesS,
  isDraft,
  pending,
  onAnswer,
}: {
  fitness: FitnessCheck;
  timesS: RaceTimes;
  isDraft: boolean;
  pending: boolean;
  onAnswer: (timesS: RaceTimes | null) => void;
}) {
  const form = useForm({
    resolver: zodResolver(newTimesSchema),
    mode: "onChange",
    defaultValues: { times: timesValues(timesS) },
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(({ times }) => onAnswer(times))}>
        <Evidence fitness={fitness} />
        <p>
          Correct a time if you know the official one.{" "}
          {isDraft
            ? "Every coming workout in this draft gets new paces."
            : "Your approved plan stays as it is. The new paces open as a draft."}
        </p>
        <div className={styles.fields}>
          <TimesFields />
        </div>
        <div className={styles.foot}>
          <button type="submit" disabled={pending}>
            {pending ? "Saving…" : "Use these times"}
          </button>
          <button
            type="button"
            className={styles.quiet}
            disabled={pending}
            onClick={() => onAnswer(null)}
          >
            Not now
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
