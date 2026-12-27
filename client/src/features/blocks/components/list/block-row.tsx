import type { Block } from "@forma/contracts";
import Link from "next/link";
import { day } from "@/features/library";
import { paceLabels } from "@/shared/utils/race-time";
import { blockHref, minutesOf, repLength, resultOf } from "../../utils/block-view";
import styles from "../blocks.module.css";

export function BlockRow({ block }: { block: Block }) {
  const { id, name, race, raceOn, numbers } = block;
  return (
    <tr>
      <th scope="row">
        <Link href={blockHref(id)}>
          {name}
          <small>
            {paceLabels[race]} · {day(raceOn, true)}
          </small>
        </Link>
      </th>
      <td className={styles.result}>{resultOf(block)}</td>
      {numbers ? (
        <>
          <td>{Math.round(numbers.averageWeekKm)}</td>
          <td className={styles.wide}>{Math.round(numbers.highestWeekKm)} km</td>
          <td>
            {numbers.threshold.sessions || "None"}
            <small>{minutesOf(numbers.threshold)}</small>
          </td>
          <td className={styles.wide}>
            {numbers.thresholdRepM ? repLength(numbers.thresholdRepM) : "—"}
          </td>
          <td>
            {numbers.racePace.sessions || "None"}
            <small>{minutesOf(numbers.racePace)}</small>
          </td>
          <td className={styles.wide}>
            {numbers.faster.sessions || "None"}
            <small>{minutesOf(numbers.faster)}</small>
          </td>
        </>
      ) : (
        <td colSpan={6} className={styles.missing}>
          Too few runs in Forma
        </td>
      )}
    </tr>
  );
}
