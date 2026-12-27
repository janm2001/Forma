import type { BlockEdit, Blocks } from "@forma/contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import type { ApiFailure } from "@/shared/api/local-api";
import { useUnsavedWarning } from "@/shared/hooks/use-unsaved-warning";
import { removeBlock, saveBlock } from "../api/actions";
import { useBlocksCache } from "../api/queries";
import { blockFormSchema, blockFormValues } from "../schemas/block-form";
import { blockHref } from "../utils/block-view";

/** A block while it is edited. Later reads never reset what is being typed. */
export function useBlockForm(id: string, initial: BlockEdit) {
  const router = useRouter();
  const cache = useBlocksCache();
  const [saved, setSaved] = useState(initial);
  const [failure, setFailure] = useState<ApiFailure>();
  const [removing, startRemove] = useTransition();
  const form = useForm({
    resolver: zodResolver(blockFormSchema),
    mode: "onChange",
    defaultValues: blockFormValues(initial),
  });
  useUnsavedWarning(form.formState.isDirty, form.reset);

  function show({ blocks }: Blocks) {
    const block = blocks.find((item) => item.id === id);
    if (!block) return;
    setSaved(block);
    form.reset(blockFormValues(block));
    setFailure(undefined);
  }
  const save = form.handleSubmit(async ({ time, ...values }) => {
    setFailure(undefined);
    const { revision, activityId } = saved;
    const result = await saveBlock(id, { ...values, timeS: time, revision, activityId }).catch(
      (): ApiFailure => ({ error: "Couldn’t confirm the save. Your edits are still here." }),
    );
    if ("error" in result) return setFailure(result);
    cache.set(result.data);
    show(result.data);
    if (!revision) router.replace(`/blocks?item=${blockHref(id).query.item}`);
  });
  function remove() {
    if (!window.confirm(`Delete the block for ${saved.name} and its conclusion? Your runs stay.`))
      return;
    setFailure(undefined);
    startRemove(async () => {
      const result = await removeBlock(id).catch(
        (): ApiFailure => ({ error: "Couldn’t confirm the deletion. Reload the page to check." }),
      );
      if ("error" in result) return setFailure(result);
      cache.set(result.data);
      router.replace("/blocks");
    });
  }
  async function reload() {
    const latest = await cache.reload();
    if (latest) show(latest);
  }
  return {
    form,
    failure,
    isNew: !saved.revision,
    pending: form.formState.isSubmitting || removing,
    save,
    remove,
    reload,
  };
}
