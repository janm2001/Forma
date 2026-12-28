import type { Block } from "@forma/contracts";
import { ImportText, plural, useImport } from "@/features/library";
import { missingWeeks } from "../../utils/block-view";
import shared from "../blocks.module.css";
import styles from "./detail.module.css";

/** Reads the first weeks of a block from Garmin. The usual import stops after a year. */
export function MissingRuns({ block }: { block: Block }) {
  const weeks = missingWeeks(block);
  const { status, running, change } = useImport();
  const isShown = status?.range === "block" && status.state !== "idle";
  if (!weeks && !isShown) return null;
  return (
    <div className={styles.missing}>
      <div role="status">
        {weeks > 0 && (
          <p>
            {block.runsFrom
              ? `The first ${plural(weeks, "week")} of this block ${weeks === 1 ? "is" : "are"} missing.`
              : "No runs from this block."}
          </p>
        )}
        {isShown && <ImportText status={status} />}
        {change.error && <p className={shared.warning}>{change.error.message}</p>}
      </div>
      {running ? (
        <button type="button" onClick={() => change.mutate("stop")} disabled={change.isPending}>
          Stop
        </button>
      ) : (
        weeks > 0 && (
          <button
            type="button"
            onClick={() => change.mutate({ range: "block", blockId: block.id })}
            disabled={change.isPending}
          >
            Import these weeks ↓
          </button>
        )
      )}
    </div>
  );
}
