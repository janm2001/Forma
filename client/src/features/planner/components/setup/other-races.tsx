import { useFieldArray } from "react-hook-form";
import type { PlanFormValues } from "../../schemas/plan-form";
import { RaceRow } from "./race-row";

const lengths = [
  "400 m",
  "800 m",
  "1500 m",
  "Mile",
  "3K",
  "5K",
  "10K",
  "10 miles",
  "1 h",
  "Half",
  "Marathon",
];

export function OtherRaces() {
  const { fields, append, remove } = useFieldArray<PlanFormValues, "others">({ name: "others" });
  return (
    <fieldset>
      <legend>B and C races</legend>
      <p>
        Any distance or time counts, from 400 m to a one hour race. A B race gets two easy days
        before it and an easier week. A C race gets one easy day.
      </p>
      <datalist id="race-lengths">
        {lengths.map((length) => (
          <option key={length} value={length} />
        ))}
      </datalist>
      {fields.map(({ id }, index) => (
        <RaceRow key={id} index={index} onRemove={() => remove(index)} />
      ))}
      {fields.length < 11 && (
        <button
          type="button"
          onClick={() =>
            append({ name: "", length: "", localDate: "", priority: "B" }, { shouldFocus: false })
          }
        >
          + Add race
        </button>
      )}
    </fieldset>
  );
}
