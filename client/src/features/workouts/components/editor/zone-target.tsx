import type { Target } from "@forma/contracts";
import { targetLabel } from "../../utils/format";
import styles from "../workouts.module.css";

/** A zone has no pace of its own to type, so the button selects it in the text. */
export function ZoneTarget({
  target: { key, start, end },
  disabled,
}: {
  target: Target;
  disabled: boolean;
}) {
  function select() {
    const text = document.getElementById("workout");
    if (!(text instanceof HTMLTextAreaElement)) return;
    text.focus();
    text.setSelectionRange(start, end);
  }
  return (
    <div className={styles.row}>
      {targetLabel(key)}
      <button type="button" disabled={disabled} onClick={select}>
        Change target ✎
      </button>
    </div>
  );
}
