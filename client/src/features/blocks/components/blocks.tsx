"use client";

// The styles that several areas share load first, so an area can change them.
import "./blocks.module.css";

import { LoadStatus } from "@/shared/components/feedback/load-status";
import { useBlocks } from "../api/queries";
import { newItem } from "../utils/block-view";
import styles from "./blocks.module.css";
import { BlockDetail } from "./detail/block-detail";
import { NewBlock } from "./form/new-block";
import { BlockList } from "./list/block-list";

/** Past training toward an A race: all blocks, one of them, or a new one. */
export function Blocks({ item }: { item?: string }) {
  const { data, error, refetch } = useBlocks();
  const block = data?.blocks.find(({ id }) => id === item);
  return (
    <section className={styles.blocks} aria-label="Training blocks">
      {item === newItem ? (
        <NewBlock />
      ) : !data ? (
        <LoadStatus
          className={styles.empty}
          loading="Loading your blocks…"
          error={error}
          onRetry={refetch}
        />
      ) : block ? (
        <BlockDetail key={block.id} block={block} test={data.shapeTest} />
      ) : (
        <BlockList data={data} />
      )}
    </section>
  );
}
