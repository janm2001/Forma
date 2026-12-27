import type { Library, Variation } from "@forma/contracts";
import { useClassify } from "../../hooks/use-classify";
import { intentLabels } from "../../utils/format";
import { workoutIntents } from "../../utils/variations";
import shared from "../library.module.css";
import styles from "./variations.module.css";

/** Asks what the reps were for, when Garmin recorded no target. */
export function Classify({ variation, library }: { variation: Variation; library: Library }) {
  const { pending, error, choose } = useClassify();
  const sessions = library.activities.filter((run) => run.variationKey === variation.key);
  return (
    <div className={styles.classify}>
      <h3 className={shared.mono} id="effort">
        What was the intended effort?
      </h3>
      <p>
        Garmin recorded the reps but no target. Your choice applies to{" "}
        {sessions.length === 1 ? "this session" : `all ${sessions.length} sessions`}.
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset cannot be a wrapping flex row in Safari */}
      <div role="group" aria-labelledby="effort">
        {workoutIntents.map((intent) => (
          <button
            type="button"
            key={intent}
            disabled={pending}
            onClick={() => choose(intent, sessions)}
          >
            {intentLabels[intent]}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className={shared.warning}>
          {error}
        </p>
      )}
    </div>
  );
}
