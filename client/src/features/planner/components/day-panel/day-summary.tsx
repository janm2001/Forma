import type { Plan, PlanDay } from "@forma/contracts";
import { amount, type Unit } from "../../utils/amounts";
import { headline } from "../../utils/titles";
import styles from "./day-panel.module.css";
import { RaceDay } from "./race-day";

/** One line about the size and the effort of a day. */
export function DaySummary({
  plan,
  day,
  second,
  unit,
}: {
  plan: Plan;
  day: PlanDay;
  second?: PlanDay;
  unit: Unit;
}) {
  const { kind } = day;
  const { effort } = headline(day);
  const size = amount(second ? [day, second] : [day], unit);
  if (kind === "race") return <RaceDay plan={plan} day={day} />;
  if (kind === "easy") return second && <p className={styles.effort}>{size} in two runs</p>;
  if (kind === "rest" || kind === "cross") return null;
  const isBlock = kind === "block";
  return (
    <p className={styles.effort}>
      {!isBlock && effort && `${effort} · `}
      {size} with warm-up and cool-down{second && !isBlock && ", and an evening run"}
    </p>
  );
}
