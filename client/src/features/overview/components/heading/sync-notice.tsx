import type { useSync } from "@/shared/hooks/use-sync";
import styles from "../overview.module.css";

/** Says when a part of the page is loading, or shows older data. */
export function SyncNotice({
  query: { isPaused, error, data },
}: {
  query: ReturnType<typeof useSync>["overview" | "today" | "fitness"];
}) {
  const message = isPaused ? "Waiting for a connection." : error?.message;
  if (message)
    return (
      <p className={styles.warning}>
        {message} {data && "Showing the last available data."}
      </p>
    );
  if (!data) return <p>Loading…</p>;
  return null;
}
