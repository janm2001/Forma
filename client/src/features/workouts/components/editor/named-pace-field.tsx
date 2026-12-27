import type { PaceKey } from "@forma/contracts";
import { type Control, useController } from "react-hook-form";
import type { WorkoutFormValues } from "../../schemas/workout-form";
import { PaceField } from "./pace-field";

/** The pace behind a word in the text, such as 5k pace. */
export function NamedPaceField({
  control,
  name,
  value,
}: {
  control: Control<WorkoutFormValues>;
  name: PaceKey;
  // The typed pace, or the one from Intervals.icu.
  value: string;
}) {
  const { field } = useController({ control, name: `paces.${name}` });
  return <PaceField name={name} value={value} onChange={field.onChange} inputRef={field.ref} />;
}
