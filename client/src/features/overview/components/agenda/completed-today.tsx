import type { Activity } from "@forma/contracts";
import { duration, volume } from "../../utils/format";
import shared from "../overview.module.css";
import styles from "./agenda.module.css";

export function CompletedToday({ activities }: { activities: Activity[] }) {
  return (
    <div className={styles.completed}>
      <div className={shared.mono}>Completed today</div>
      {!activities.length && <p>No activities recorded.</p>}
      {activities.map((item) => (
        <div className={shared.row} key={item.id}>
          <div>
            <strong>{item.name}</strong>
            <p>
              {item.sport} · {item.startLocal.slice(11, 16)}
            </p>
          </div>
          <span>
            {item.unit !== "sessions" && `${volume(item)} · `}
            {duration(item.durationS)}
          </span>
        </div>
      ))}
    </div>
  );
}
