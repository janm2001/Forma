import type { Plan } from "@forma/contracts";
import { minutes } from "../../utils/amounts";
import { shortDate } from "../../utils/dates";
import { effortKeys, effortZones, totalS } from "../../utils/effort-zones";
import shared from "../planner.module.css";
import { EffortBar } from "./effort-bar";
import styles from "./intensity.module.css";

/** Running time by effort, week by week. It gives no verdict, because no principle sets a limit. */
export function IntensityWeeks({ plan }: { plan: Plan }) {
  const { weeks } = plan;
  const longest = Math.max(
    1,
    ...weeks.flatMap(({ planned, done }) => [totalS(planned), done ? totalS(done) : 0]),
  );
  const hasDone = weeks.some(({ done }) => done);
  return (
    <details className={`${shared.section} ${styles.intensity}`}>
      <summary>
        <h2>Intensity</h2>
        <span>Running time by effort, week by week</span>
      </summary>
      <p className={styles.explain}>
        Easy includes warm-up, recoveries and cool-down. Threshold is from 85% up to 10K pace. Race
        pace is within 2% of your goal. Faster includes hills and strides.
        {hasDone && " Where you have run, the lower bar and the second number show what you did."}
      </p>
      <table className={styles.effortTable}>
        <thead>
          <tr>
            <th>Week</th>
            <th>
              <span className={styles.hidden}>Share of each effort</span>
            </th>
            {effortKeys.map((key) => (
              <th key={key}>
                <span className={styles.effortKey} data-zone={key} aria-hidden="true" />{" "}
                {effortZones[key]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map(({ startsOn, planned, done }) => (
            <tr key={startsOn}>
              <th scope="row">{shortDate(startsOn)}</th>
              <td aria-hidden="true">
                <EffortBar values={planned} longest={longest} name="Planned" />
                {done && <EffortBar values={done} longest={longest} name="Done" />}
              </td>
              {effortKeys.map((key) => (
                <td key={key}>
                  {minutes(planned[key])}
                  {done && <small className={styles.effortDone}>{minutes(done[key])} done</small>}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}
