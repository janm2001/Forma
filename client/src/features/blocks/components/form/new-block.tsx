import type { BlockEdit } from "@forma/contracts";
import Link from "next/link";
import { useState } from "react";
import styles from "../blocks.module.css";
import { BlockForm } from "./block-form";

const empty: BlockEdit = {
  name: "",
  race: "10k",
  startsOn: "",
  raceOn: "",
  timeS: null,
  activityId: null,
  conclusion: "",
  revision: 0,
};

/** A block for a race that no watch recorded. */
export function NewBlock() {
  // A repeated save can't add the block twice.
  const [id] = useState(() => crypto.randomUUID());
  return (
    <>
      <Link className={styles.back} href="/blocks">
        ← All blocks
      </Link>
      <h1>An older block</h1>
      <BlockForm id={id} initial={empty} />
    </>
  );
}
