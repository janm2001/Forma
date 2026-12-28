import type { ImportStatus } from "@forma/contracts";
import { importCounts, number, plural } from "../../utils/format";
import styles from "../library.module.css";

export function ImportProgress({ status }: { status: ImportStatus }) {
  const { checked, total, message } = status;
  return (
    <>
      <p>
        {number(checked)} of {plural(total ?? 0, "run")} · {importCounts(status)}
      </p>
      <progress max={total ?? 1} value={checked} aria-label="Imported runs" />
      {message && <p className={styles.warning}>{message}</p>}
    </>
  );
}
