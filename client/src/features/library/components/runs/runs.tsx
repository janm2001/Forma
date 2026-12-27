import { useRuns } from "../../api/queries";
import { number, plural } from "../../utils/format";
import shared from "../library.module.css";
import { RunTable } from "./run-table";
import styles from "./runs.module.css";
import { YearFilter } from "./year-filter";

/** All imported runs, a page at a time. */
export function Runs({ year }: { year?: string }) {
  const { data, error, isFetching, hasNextPage, fetchNextPage, refetch } = useRuns(year);
  const [first] = data?.pages ?? [];
  const runs = data?.pages.flatMap(({ activities }) => activities) ?? [];
  return (
    <>
      <div className={styles.filter}>
        <YearFilter year={year} years={first?.years} />
        <p role="status">
          {first
            ? `${number(runs.length)} of ${plural(first.total, "run")}`
            : (error?.message ?? "Loading runs…")}
        </p>
      </div>
      {runs.length > 0 && <RunTable runs={runs} />}
      {first && error && (
        <p role="alert" className={shared.warning}>
          {error.message}
        </p>
      )}
      {(hasNextPage || (error && !first)) && (
        <button
          type="button"
          className={styles.more}
          disabled={isFetching}
          onClick={() => void (first ? fetchNextPage() : refetch())}
        >
          {isFetching ? "Loading…" : first ? "Show more" : "Retry"}
        </button>
      )}
    </>
  );
}
