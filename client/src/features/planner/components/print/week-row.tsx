import type { Plan, PlanDay } from "@forma/contracts";
import { weekLoad } from "../../utils/amounts";
import { addDays, shortDate, weekdays } from "../../utils/dates";
import { dayLines } from "../../utils/sheet-text";
import { isEasyDay } from "../../utils/titles";
import styles from "./plan-sheet.module.css";

export function WeekRow({
  plan,
  number,
  start,
  days,
}: {
  plan: Plan;
  number: number;
  start: string;
  days: PlanDay[];
}) {
  const { km, time } = weekLoad(days);
  return (
    <tr data-shaded={number % 2 === 0 || undefined}>
      <th scope="row">
        {number}
        <small>{shortDate(start)}</small>
      </th>
      {weekdays.map((name, position) => {
        const parts = days.filter(({ localDate }) => localDate === addDays(start, position));
        const [day] = parts;
        return (
          <td key={name} data-hard={(day && !isEasyDay(day)) || undefined}>
            {dayLines(parts, plan).map((line, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines never move and can repeat
              <span key={index}>{line}</span>
            ))}
            {position === 6 && (
              <span className={styles.total}>
                Running: {km}
                <br />
                Total: {time}
              </span>
            )}
          </td>
        );
      })}
    </tr>
  );
}
