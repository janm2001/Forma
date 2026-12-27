import type { FitnessCheck, RaceTimes } from "@forma/contracts";
import { useState } from "react";
import { useSettingsCache } from "@/features/settings";
import { formatTime } from "@/shared/utils/race-time";
import { answerFitness } from "../../api/actions";
import { usePlanChange } from "../../api/queries";
import { showPlanner } from "../../utils/address";
import shared from "../planner.module.css";
import { NewTimesForm } from "./new-times-form";
import styles from "./suggestions.module.css";

export function NewTimes({
  fitness,
  suggestion,
  isDraft,
}: {
  fitness: FitnessCheck;
  suggestion: NonNullable<FitnessCheck["suggestion"]>;
  isDraft: boolean;
}) {
  const { pending, error, run } = usePlanChange();
  const settings = useSettingsCache();
  const [open, setOpen] = useState(false);
  const { percent, basis } = suggestion;
  const answer = (timesS: RaceTimes | null) =>
    run(
      () => answerFitness({ timesS }),
      () => {
        void settings.refresh();
        // New times open a draft, and that is what the page shows next.
        if (timesS) showPlanner();
      },
    );
  return (
    <section className={styles.suggestion} aria-label="New race times">
      <div>
        <h2>
          You look {Math.abs(percent)}% {percent < 0 ? "faster" : "slower"} than your saved times
        </h2>
        <p>
          {basis === "race"
            ? percent < 0
              ? "Your last race says so."
              : "Your last race and your threshold workouts both say so."
            : "The middle one of your recent threshold workouts says so."}{" "}
          Your saved 10K is {formatTime(fitness.tenKS)}.
        </p>
        {error && (
          <p role="alert" className={shared.warning}>
            {error}
          </p>
        )}
      </div>
      {!open && (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            See new times
          </button>
          <button
            type="button"
            className={shared.quiet}
            disabled={pending}
            onClick={() => answer(null)}
          >
            Not now
          </button>
        </>
      )}
      {open && (
        <NewTimesForm
          fitness={fitness}
          timesS={suggestion.timesS}
          isDraft={isDraft}
          pending={pending}
          onAnswer={answer}
        />
      )}
    </section>
  );
}
