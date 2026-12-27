import type { JournalEntry, PrincipleEdit } from "@forma/contracts";
import { useDebounced } from "@/shared/hooks/use-debounced";
import { useEffectOf } from "../api/queries";
import { type PrincipleFormState, principleFormSchema } from "../schemas/principle-form";

const typingMs = 400;

/**
 * What the next step does to the plan: saving the edits, turning a draft on, or turning a principle
 * off that has no edits.
 */
export function usePrincipleEffect(
  { key, active, revision }: JournalEntry,
  form: PrincipleFormState,
) {
  const { isDirty } = form.formState;
  const values = principleFormSchema.safeParse({
    ...form.watch(),
    // Neither changes a plan, so typing them asks for no new answer.
    title: "Preview",
    text: "",
  });
  const step = !active ? "on" : isDirty ? "save" : "off";
  const edit: PrincipleEdit | null =
    values.success && values.data.rule
      ? { ...values.data, revision, active: step !== "off" }
      : null;
  const body = edit && JSON.stringify(edit);
  const settled = useDebounced(body, typingMs);
  const { data, error, isFetching } = useEffectOf(key, settled);
  return {
    step,
    races: edit?.races ?? [],
    isShown: body !== null,
    effect: data?.effect,
    error,
    pending: body !== settled || isFetching,
  } as const;
}
