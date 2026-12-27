import type { Library } from "@forma/contracts";
import { useImport } from "../../api/queries";
import shared from "../library.module.css";
import styles from "./import.module.css";
import { ImportFailures } from "./import-failures";
import { ImportText } from "./import-text";

export function ImportBar({ library }: { library?: Library }) {
  const {
    status,
    running,
    change: { error, isPending, mutate },
  } = useImport();
  return (
    <div className={styles.importBar}>
      <div role="status">
        {error ? (
          <p className={shared.warning}>{error.message}</p>
        ) : (
          <ImportText status={status} library={library} />
        )}
        {!running && status && status.failures.length > 0 && (
          <ImportFailures failures={status.failures} />
        )}
      </div>
      <div className={styles.importActions}>
        {running ? (
          <button type="button" onClick={() => mutate("stop")} disabled={isPending}>
            Stop
          </button>
        ) : (
          <>
            <button type="button" onClick={() => mutate({ range: "recent" })} disabled={isPending}>
              Import new runs ↓
            </button>
            <button type="button" onClick={() => mutate({ range: "year" })} disabled={isPending}>
              Import last year ↓
            </button>
          </>
        )}
      </div>
    </div>
  );
}
