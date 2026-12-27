import type { Library, Variation } from "@forma/contracts";
import { useRef, useState } from "react";
import styles from "../library.module.css";
import { VariationDetail } from "./variation-detail";
import { VariationTable } from "./variation-table";

/** The workouts of one type, next to the details of the selected one. */
export function Variations({ items, library }: { items: Variation[]; library: Library }) {
  const [selectedKey, setSelected] = useState<string>();
  const detail = useRef<HTMLDivElement>(null);
  function select(key: string) {
    setSelected(key);
    // On phones the details sit below the list.
    if (window.matchMedia("(max-width: 960px)").matches)
      requestAnimationFrame(() => detail.current?.scrollIntoView({ block: "start" }));
  }
  const selected = items.find(({ key }) => key === selectedKey) ?? items[0];
  if (!selected) return null;
  return (
    <div className={styles.split}>
      <VariationTable items={items} selected={selected} onSelect={select} />
      <div ref={detail}>
        <VariationDetail variation={selected} library={library} />
      </div>
    </div>
  );
}
