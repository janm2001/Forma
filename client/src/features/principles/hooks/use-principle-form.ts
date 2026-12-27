import type { JournalEntry, Principle } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { ApiFailure } from "@/shared/api/local-api";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { removePrinciple, savePrinciple } from "../api/actions";
import { type PrincipleFormValues, principleFormSchema } from "../schemas/principle-form";

const valuesOf = ({ title, text, source, link, races, rule }: Principle): PrincipleFormValues => ({
  title,
  text,
  source,
  link: link ?? "",
  races,
  rule,
});

/** One principle while it is edited, with everything that can happen to it. */
export function usePrincipleForm({
  entry,
  onSaved,
  onRemoved,
}: {
  entry: JournalEntry;
  onSaved: (principle: Principle) => Promise<void>;
  onRemoved: () => Promise<void>;
}) {
  const { key, revision } = entry;
  const form = useForm({
    resolver: zodResolver(principleFormSchema),
    mode: "onChange",
    defaultValues: valuesOf(entry),
  });
  const [failure, setFailure] = useState<ApiFailure>();
  const [removing, startRemove] = useTransition();
  useUnsavedWarning(form.formState.isDirty, form.reset);
  // A correction answers the last message. A conflict stays until the page is reloaded.
  useEffect(
    () =>
      form.subscribe({
        formState: { values: true },
        callback: () => setFailure((last) => (last?.code === "stalePrinciple" ? last : undefined)),
      }),
    [form],
  );

  const save = (active: boolean) =>
    form.handleSubmit(
      async (values) => {
        setFailure(undefined);
        const result = await savePrinciple(key, {
          revision,
          ...values,
          // A note has nothing for a plan to follow.
          active: active && !!values.rule,
        }).catch(
          (): ApiFailure => ({ error: "Couldn’t confirm the save. Your edits are still here." }),
        );
        if ("error" in result) return setFailure(result);
        form.reset(valuesOf(result.data), { keepValues: true });
        await onSaved(result.data);
      },
      ({ title }) =>
        setFailure({
          error: title
            ? "Give this principle a short title first."
            : "Correct the marked value first.",
        }),
    )();
  function remove() {
    if (!window.confirm(`Delete “${entry.title}”?`)) return;
    setFailure(undefined);
    startRemove(async () => {
      const result = await removePrinciple(key).catch(
        (): ApiFailure => ({ error: "Couldn’t confirm the deletion. Reload the page to check." }),
      );
      if ("error" in result) setFailure(result);
      else await onRemoved();
    });
  }
  return { form, failure, pending: form.formState.isSubmitting || removing, save, remove };
}
