import type { Intensity as Minutes, Plan } from "@forma/contracts";
import { minutes, shortDate } from "./format";
import styles from "./planner.module.css";

const zones = {
  easy: "Easy",
  threshold: "Threshold",
  racePace: "Race pace",
  faster: "Faster",
} satisfies Record<keyof Minutes, string>;
const keys = Object.keys(zones) as (keyof Minutes)[];
const total = (values: Minutes) => keys.reduce((sum, key) => sum + values[key], 0);

function Bar({ values, longest, name }: { values: Minutes; longest: number; name: string }) {
  return (
    <div className={styles.effortBar} style={{ width: `${(total(values) / longest) * 100}%` }}>
      {keys.map(
        (key) =>
          values[key] > 0 && (
            <span
              key={key}
              className={styles.effortPart}
              data-zone={key}
              style={{ flexGrow: values[key] }}
              title={`${name}: ${zones[key]} ${minutes(values[key])}`}
            />
          ),
      )}
    </div>
  );
}

/** Running time by effort, week by week. It gives no verdict, because no principle sets a limit. */
export function IntensityWeeks({ plan }: { plan: Plan }) {
  const { weeks } = plan;
  const longest = Math.max(
    1,
    ...weeks.flatMap(({ planned, done }) => [total(planned), done ? total(done) : 0]),
  );
  const hasDone = weeks.some(({ done }) => done);
  return (
    <details className={styles.section}>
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
            {keys.map((key) => (
              <th key={key}>
                <span className={styles.effortKey} data-zone={key} aria-hidden="true" />{" "}
                {zones[key]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map(({ startsOn, planned, done }) => (
            <tr key={startsOn}>
              <th scope="row">{shortDate(startsOn)}</th>
              <td aria-hidden="true">
                <Bar values={planned} longest={longest} name="Planned" />
                {done && <Bar values={done} longest={longest} name="Done" />}
              </td>
              {keys.map((key) => (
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
