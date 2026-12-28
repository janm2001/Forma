import type { Block, ShapeTest } from "@forma/contracts";
import Link from "next/link";
import { day, pace, plural } from "@/features/library";
import { paceLabels } from "@/shared/utils/race-time";
import { racePaceOf, resultOf } from "../../utils/block-view";
import styles from "../blocks.module.css";
import { BlockForm } from "../form/block-form";
import { Comparison } from "./comparison";
import { MissingRuns } from "./missing-runs";
import { Shape } from "./shape";
import { Weeks } from "./weeks";

export function BlockDetail({ block, test }: { block: Block; test: ShapeTest | null }) {
  const { id, name, race, raceOn, startsOn, timeS, weeks, runsFrom } = block;
  return (
    <>
      <Link className={styles.back} href="/blocks">
        ← All blocks
      </Link>
      <header className={styles.heading}>
        <h1>{name}</h1>
        <div>
          <strong>
            {paceLabels[race]} · {day(raceOn, true)}
          </strong>
          <p>
            {timeS ? `${resultOf(block)} · ${pace(racePaceOf(block))}` : "No time"} ·{" "}
            {plural(weeks.length, "week")} from {day(startsOn, true)}
          </p>
        </div>
      </header>
      <MissingRuns block={block} />
      <Comparison block={block} />
      <Shape block={block} test={test} />
      <h2>My conclusion</h2>
      <BlockForm id={id} initial={block} />
      {runsFrom && <Weeks weeks={weeks} runsFrom={runsFrom} />}
    </>
  );
}
