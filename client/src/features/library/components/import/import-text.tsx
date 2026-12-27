import type { ImportStatus, Library } from "@forma/contracts";
import { importCounts, plural } from "../../utils/format";
import styles from "../library.module.css";
import { ImportProgress } from "./import-progress";

const importedAt = (date: string) =>
  new Date(date).toLocaleString("en-GB", {
    timeZone: "Europe/Zagreb",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The running import, how the last one ended, or what is imported already. */
export function ImportText({ status, library }: { status?: ImportStatus; library?: Library }) {
  if (status?.state === "listing") return <p>Reading the list of runs from Garmin…</p>;
  if (status?.state === "saving" || status?.state === "waiting")
    return <ImportProgress status={status} />;
  if (status && status.state !== "idle")
    return (
      <p className={status.state === "failed" ? styles.warning : undefined}>
        {status.message && `${status.message} `}
        {importCounts(status)}
      </p>
    );
  if (!library) return <p>Loading…</p>;
  return (
    <p>
      {plural(library.total, "run")} imported
      {library.lastPullAt && ` · Last import ${importedAt(library.lastPullAt)}`}
    </p>
  );
}
