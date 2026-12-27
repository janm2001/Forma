import { type Plan, paceRaceSchema } from "@forma/contracts";
import { formatPace } from "@/features/workouts";
import { formatTime, paceLabels } from "@/shared/utils/race-time";
import styles from "./plan-sheet.module.css";

export function PaceLegend({ plan: { legend, settings } }: { plan: Plan }) {
  const known = paceRaceSchema.options.flatMap((race) => {
    const timeS = settings.timesS[race];
    return timeS ? [`${paceLabels[race]} in ${formatTime(timeS)}`] : [];
  });
  return (
    <section className={styles.legend}>
      <h2>What the paces mean</h2>
      <p>
        Percentages are a share of a pace: 95% of 10K pace is 5% slower than 10K pace. They come
        from the times you can run now: {known.join(", ")}.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">In the plan</th>
            <th scope="col">Pace</th>
            <th scope="col">Of 10K pace</th>
            <th scope="col">What it is</th>
          </tr>
        </thead>
        <tbody>
          {legend.map(({ name, paceSPerKm, percentOf10k, meaning }) => (
            <tr key={name}>
              <th scope="row">{name}</th>
              <td>{paceSPerKm === null ? "By feel" : `${formatPace(paceSPerKm)}/km`}</td>
              <td>{percentOf10k === null ? "–" : `${percentOf10k}%`}</td>
              <td>{meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
