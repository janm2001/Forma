import { paceKeySchema, type Target } from "@forma/contracts";
import type { WorkoutForm } from "../../hooks/use-workout-form";
import { formatPace } from "../../utils/format";
import { NamedPaceField } from "./named-pace-field";
import { PaceField } from "./pace-field";
import { ZoneTarget } from "./zone-target";

/** One pace of the workout. How it changes depends on how the text names it. */
export function TargetField({ editor, target }: { editor: WorkoutForm; target: Target }) {
  const { preview, form, fixedPaces, typedPaces } = editor;
  const known = paceKeySchema.safeParse(target.key);
  if (known.success)
    return (
      <NamedPaceField
        control={form.control}
        name={known.data}
        value={typedPaces[known.data] ?? ""}
      />
    );
  if (target.key !== "fixed" || !target.paceSPerKm)
    return <ZoneTarget target={target} disabled={preview.pending} />;
  // While the text is ahead of the preview, its paces can be somewhere else.
  if (preview.data?.rawText !== form.getValues("rawText") && !editor.hasFixedPaces) return null;
  return (
    <PaceField
      name={target.key}
      value={fixedPaces[target.start] ?? formatPace(target.paceSPerKm)}
      isRequired
      onChange={(pace) => editor.setFixedPace(target, pace)}
    />
  );
}
