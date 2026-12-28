import type { Blocks } from "@forma/contracts";
import Link from "next/link";
import { blockHref, newItem } from "../../utils/block-view";
import styles from "../blocks.module.css";
import { BlockRow } from "./block-row";
import { OpenRaces } from "./open-races";

/** Every block next to the others, so the differences are easy to see. */
export function BlockList({ data: { blocks, races } }: { data: Blocks }) {
  return (
    <>
      {blocks.length > 0 ? (
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Block</th>
              <th>Result</th>
              <th>Km a week</th>
              <th className={styles.wide}>Highest week</th>
              <th>Threshold workouts</th>
              <th className={styles.wide}>Threshold reps</th>
              <th>Race pace workouts</th>
              <th className={styles.wide}>Faster workouts</th>
            </tr>
          </thead>
          <tbody>
            {blocks.map((block) => (
              <BlockRow key={block.id} block={block} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className={styles.empty}>No blocks yet.</p>
      )}
      {races.length > 0 && <OpenRaces races={races} />}
      <h2>A race without a watch</h2>
      <p>
        <Link href={blockHref(newItem)}>Add an older block ↗</Link>
      </p>
    </>
  );
}
