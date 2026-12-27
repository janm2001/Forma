import shared from "../library.module.css";
import styles from "./import.module.css";

export function QuickEntry() {
  return (
    <form className={styles.entry} action="/workouts">
      <label className={shared.mono} htmlFor="quick">
        Quick entry
      </label>
      <input type="hidden" name="view" value="create" />
      <input
        id="quick"
        name="text"
        maxLength={1500}
        autoComplete="off"
        spellCheck={false}
        placeholder="15min WU, 10x1km @threshold 60s jog, 10 CD"
      />
      <button type="submit">Create workout ↗</button>
    </form>
  );
}
