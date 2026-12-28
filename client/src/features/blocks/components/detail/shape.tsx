import type { Block, ShapeTest } from "@forma/contracts";
import Link from "next/link";
import { formatTime } from "@/shared/utils/race-time";
import { basisText, resultText, testText } from "../../utils/shape-text";
import styles from "./detail.module.css";

/** The time that the training pointed to, with how far off such predictions usually are. */
export function Shape({ block, test }: { block: Block; test: ShapeTest | null }) {
  const { shape } = block;
  return (
    <>
      <h2>Predicted shape</h2>
      {!test ? (
        <p>
          Forma needs a race time to start from. <Link href="/settings">Add one in Settings ↗</Link>
        </p>
      ) : shape ? (
        <>
          <p className={styles.prediction}>
            <strong>{formatTime(shape.timeS)}</strong> {resultText(block, shape)}
          </p>
          <p>{basisText(shape)}</p>
          <p className={styles.caution}>{testText(test, block)}</p>
        </>
      ) : (
        <p>Too little training before this race to say.</p>
      )}
    </>
  );
}
