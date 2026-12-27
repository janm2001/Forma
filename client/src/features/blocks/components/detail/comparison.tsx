import type { Block } from "@forma/contracts";
import { minutesOf, repLength, workoutsOf } from "../../utils/block-view";
import shared from "../blocks.module.css";
import styles from "./detail.module.css";

/** The numbers of a block, and what clearly differs from the one before it. */
export function Comparison({ block: { numbers, comparison } }: { block: Block }) {
  if (!numbers)
    return (
      <p className={shared.empty}>
        Forma has fewer than half of these weeks, so it can’t compare this block.
      </p>
    );
  const { threshold, racePace, faster, thresholdRepM, lightWeeks, races } = numbers;
  const facts = [
    [
      "Km a week",
      Math.round(numbers.averageWeekKm),
      `${Math.round(numbers.highestWeekKm)} km most`,
    ],
    ["Threshold", workoutsOf(threshold), minutesOf(threshold)],
    ["Threshold reps", thresholdRepM ? repLength(thresholdRepM) : "—", "usual length"],
    ["Race pace", workoutsOf(racePace), minutesOf(racePace)],
    ["Faster than race pace", workoutsOf(faster), minutesOf(faster)],
    ["Light weeks", lightWeeks, "far below the average"],
    ["Other races", races, null],
  ] as const;
  return (
    <>
      <dl className={styles.facts}>
        {facts.map(([label, value, detail]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {value}
              {detail && <small>{detail}</small>}
            </dd>
          </div>
        ))}
      </dl>
      {comparison && (
        <>
          <h2>Compared with {comparison.name}</h2>
          {comparison.differences.length ? (
            <ul className={styles.differences}>
              {comparison.differences.map((difference) => (
                <li key={difference}>{difference}</li>
              ))}
            </ul>
          ) : (
            <p>No clear differences.</p>
          )}
          <p className={styles.caution}>
            These are differences, not causes. Weather, the course and your health count too.
          </p>
        </>
      )}
    </>
  );
}
