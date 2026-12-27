import type { Activity } from "@forma/contracts";
import { duration, number, shortDate, sportColor, volume } from "../../utils/format";
import styles from "./activity-log.module.css";

export function ActivityRow({ activity }: { activity: Activity }) {
  const { name, sport, startLocal, elevationM } = activity;
  return (
    <tr>
      <td>
        <time dateTime={startLocal}>
          {shortDate(startLocal.slice(0, 10))}
          <small>{startLocal.slice(11, 16)}</small>
        </time>
      </td>
      <th scope="row">
        {name}
        <small className={styles.narrow}>
          {sport}
          {elevationM !== null && ` · ↑ ${number(elevationM)} m`}
        </small>
      </th>
      <td className={styles.wide}>
        <i style={{ background: sportColor(sport) }} />
        {sport}
      </td>
      <td>{activity.unit === "sessions" ? "—" : volume(activity)}</td>
      <td>{duration(activity.durationS)}</td>
      <td className={styles.wide}>{elevationM === null ? "—" : `${number(elevationM)} m`}</td>
      <td>{number(activity.load)}</td>
    </tr>
  );
}
