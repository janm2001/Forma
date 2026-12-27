import { type PlanRace, planRaceSchema } from "@forma/contracts";
import { useController } from "react-hook-form";
import type { PrincipleControl } from "../../schemas/principle-form";
import { raceLabels } from "../../utils/labels";
import shared from "../principles.module.css";
import styles from "./form.module.css";

/** The races a principle counts for. */
export function RacesField({ control }: { control: PrincipleControl }) {
  const { value: races, onChange } = useController({ control, name: "races" }).field;
  const toggle = (race: PlanRace) =>
    onChange(
      planRaceSchema.options.filter((option) => races.includes(option) !== (option === race)),
    );
  return (
    <fieldset className={styles.races} aria-labelledby="races">
      <span id="races" className={shared.mono}>
        Plans for
      </span>
      {planRaceSchema.options.map((race) => (
        <button
          type="button"
          key={race}
          aria-pressed={races.includes(race)}
          onClick={() => toggle(race)}
        >
          {raceLabels[race]}
        </button>
      ))}
    </fieldset>
  );
}
