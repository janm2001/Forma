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
        <p className={styles.empty}>
          No races yet. Forma finds them by comparing your runs with the times in Settings.
        </p>
      )}
      {failure && (
        <p role="alert" className={styles.warning}>
          {failure}
        </p>
      )}
      {data.possible.length > 0 && (
        <>
          <h2>Were these races?</h2>
          <p>
            A race distance without reps, at most 10% slower than your time in Settings. Open a run
            to give it another type.
          </p>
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
