import type { PlanDay } from "@forma/contracts";
import Link from "next/link";
import shared from "../planner.module.css";
import styles from "./day-panel.module.css";

export function Reasons({ day: { why, principles, link } }: { day: PlanDay }) {
  return (
    <>
      <h3 className={shared.mono}>Why this day?</h3>
      <p>{why}</p>
      {(principles.length > 0 || link) && (
        <ul className={styles.reasons}>
          {principles.map(({ key, title }) => (
            <li key={key}>
              <Link href={`/principles?item=${key}`}>{title}</Link>
            </li>
          ))}
          {link && (
            <li>
              <a href={link} target="_blank" rel="noreferrer">
                Read the source of this workout ↗
              </a>
            </li>
          )}
        </ul>
      )}
    </>
  );
}
