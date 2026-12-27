import type { PlanDay } from "@forma/contracts";
import { dayDate } from "../../utils/dates";
import styles from "./day-panel.module.css";

export function NextWorkout({
  day: { kind, title, localDate },
  onSelect,
}: {
  day: PlanDay;
  onSelect: (date: string) => void;
}) {
  return (
    <button type="button" className={styles.next} onClick={() => onSelect(localDate)}>
      <span>Next</span>
      <strong>{kind === "block" ? "Special block" : title}</strong>
      <span>{dayDate(localDate)}</span>
    </button>
  );
}
