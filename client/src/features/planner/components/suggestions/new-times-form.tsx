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
  pending,
  onAnswer,
}: {
  fitness: FitnessCheck;
  timesS: RaceTimes;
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
