import type { Blocks } from "@forma/contracts";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { day } from "@/features/library";
import type { ApiFailure } from "@/shared/api/local-api";
import { paceLabels } from "@/shared/utils/race-time";
import { saveBlock } from "../../api/actions";
import { useBlocksCache } from "../../api/queries";
import { resultOf } from "../../utils/block-view";
import styles from "../blocks.module.css";

/** Imported races that are in no block. Only the athlete knows which ones were A races. */
export function OpenRaces({ races }: Pick<Blocks, "races">) {
  const router = useRouter();
  const cache = useBlocksCache();
  const [pending, startSave] = useTransition();
  const [failure, setFailure] = useState<string>();
  function add(race: Blocks["races"][number]) {
    setFailure(undefined);
    startSave(async () => {
      const id = crypto.randomUUID();
      const result = await saveBlock(id, { ...race, revision: 0 }).catch(
        (): ApiFailure => ({ error: "Couldn’t confirm the save. Reload the page to check." }),
      );
      if ("error" in result) return setFailure(result.error);
      cache.set(result.data);
      router.push(`/blocks?item=${id}`);
    });
  }
  return (
    <>
      <h2>Was one of these an A race?</h2>
      <p>
        A block starts 16 weeks before its race, or after your last A race. You can change that.
      </p>
      {failure && (
        <p role="alert" className={styles.warning}>
          {failure}
        </p>
      )}
      <ul className={styles.races}>
        {races.map((race) => (
          <li key={race.activityId}>
            <span>
              {race.name}
              <small>
                {paceLabels[race.race]} · {day(race.raceOn, true)} · {resultOf(race)}
              </small>
            </span>
            <button type="button" disabled={pending} onClick={() => add(race)}>
              Add as a block
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
