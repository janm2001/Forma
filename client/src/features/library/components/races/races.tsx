import { LoadStatus } from "@/shared/components/feedback/load-status";
import { useRaces } from "../../api/queries";
import { useClassify } from "../../hooks/use-classify";
import styles from "../library.module.css";
import { RaceTable } from "./race-table";

export function Races() {
  const { data, error, refetch } = useRaces();
  const { pending, error: failure, choose } = useClassify();
  if (!data)
    return (
      <LoadStatus
        className={styles.empty}
        loading="Loading races…"
        error={error}
        onRetry={refetch}
      />
    );
  return (
    <>
      {data.races.length ? (
        <RaceTable items={data.races} />
      ) : (
        <p className={styles.empty}>No races yet.</p>
      )}
      {failure && (
        <p role="alert" className={styles.warning}>
          {failure}
        </p>
      )}
      {data.possible.length > 0 && (
        <>
          <h2>Were these races?</h2>
          <RaceTable
            items={data.possible}
            action={(run) => (
              <button type="button" disabled={pending} onClick={() => choose("race", [run])}>
                It was a race
              </button>
            )}
          />
        </>
      )}
    </>
  );
}
