import type { Plan } from "@forma/contracts";
import Link from "next/link";
import { dayDate } from "../../utils/dates";
import shared from "../planner.module.css";
import styles from "./plan-view.module.css";

/** Where the plan misses a principle or a rule. It never blocks approval. */
export function Checks({ plan, onSelect }: { plan: Plan; onSelect: (date: string) => void }) {
  const { checks, state } = plan;
  return (
    <details className={`${shared.section} ${styles.checks}`} open={state === "DRAFT"}>
      <summary>
        <h2>Check</h2>
        <span>
          {checks.length ? `${checks.length} to look at` : "Every principle that is on is followed"}
        </span>
      </summary>
      <ul>
        {checks.map(({ message, localDate, principle }) => (
          <li key={`${localDate}${principle?.key}${message}`}>
            {localDate && (
              <button type="button" onClick={() => onSelect(localDate)}>
                {dayDate(localDate)}
              </button>
            )}
            {principle && <Link href={`/principles?item=${principle.key}`}>{principle.title}</Link>}
            <p>{message}</p>
          </li>
        ))}
      </ul>
    </details>
  );
}
