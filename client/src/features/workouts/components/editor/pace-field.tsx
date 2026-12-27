import type { Target } from "@forma/contracts";
import type { Ref } from "react";
import { readPace, targetLabel } from "../../utils/format";
import shared from "../workouts.module.css";
import styles from "./editor.module.css";

export function PaceField({
  name,
  value,
  onChange,
  isRequired = false,
  inputRef,
}: {
  name: Target["key"];
  value: string;
  onChange: (value: string) => void;
  isRequired?: boolean;
  inputRef?: Ref<HTMLInputElement>;
}) {
  const invalid = (isRequired || !!value) && !readPace(value);
  return (
    <div>
      <label className={shared.row}>
        {targetLabel(name)}
        <span className={styles.pace}>
          <input
            ref={inputRef}
            aria-label={targetLabel(name)}
            aria-invalid={invalid}
            value={value}
            placeholder="m:ss"
            maxLength={5}
            onChange={(event) => onChange(event.target.value)}
          />
          /km
        </span>
      </label>
      {invalid && <p className={shared.hint}>Enter minutes and seconds, e.g. 4:05.</p>}
    </div>
  );
}
