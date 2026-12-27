import { type BlockWorkout, type Rating, ratingSchema } from "@forma/contracts";
import { useState, useTransition } from "react";
import { ratingLabels } from "@/features/library";
import type { ApiFailure } from "@/shared/api/local-api";
import { rateWorkout } from "../../api/actions";
import { useBlocksCache } from "../../api/queries";
import shared from "../blocks.module.css";
import styles from "./detail.module.css";

/** One tap rates a workout. The same tap again takes it back. */
export function RatingButtons({
  workout: { id, revision, label, rating },
}: {
  workout: BlockWorkout;
}) {
  const cache = useBlocksCache();
  const [pending, startRate] = useTransition();
  const [failure, setFailure] = useState<string>();
  function rate(next: Rating) {
    setFailure(undefined);
    startRate(async () => {
      const result = await rateWorkout(id, {
        revision,
        rating: next === rating ? null : next,
      }).catch((): ApiFailure => ({ error: "Couldn’t confirm the rating. Try again." }));
      if ("error" in result) setFailure(result.error);
      await cache.refresh();
    });
  }
  return (
    <fieldset className={styles.rating} disabled={pending} aria-label={`How ${label} went`}>
      {ratingSchema.options.map((key) => (
        <button
          key={key}
          type="button"
          data-rating={key}
          aria-pressed={rating === key}
          onClick={() => rate(key)}
        >
          {ratingLabels[key]}
        </button>
      ))}
      {failure && (
        <p role="alert" className={shared.warning}>
          {failure}
        </p>
      )}
    </fieldset>
  );
}
