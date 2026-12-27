import type { JournalEntry } from "@forma/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmLeave } from "@/shared/hooks/use-unsaved-warning";
import { useShowPrinciple } from "../../api/queries";
import { useSelectedPrinciple } from "../../hooks/use-selected-principle";
import { principleLink, sectionsOf } from "../../utils/journal";
import { PrincipleForm } from "../form/principle-form";
import styles from "../principles.module.css";
import { JournalIndex } from "./journal-index";
import { JournalPicker } from "./journal-picker";

/** Every principle beside the one that is open. Phones pick one from a list instead. */
export function Journal({
  journal,
  item,
  onRefresh,
}: {
  journal: JournalEntry[];
  item?: string;
  onRefresh: () => Promise<unknown>;
}) {
  const router = useRouter();
  const showPrinciple = useShowPrinciple();
  const [dirty, setDirty] = useState(false);
  const [reloads, setReloads] = useState(0);
  const { isNew, entry } = useSelectedPrinciple(journal, item);
  const sections = sectionsOf(journal);
  const current = isNew ? "new" : entry?.key;

  return (
    <div className={styles.book}>
      <JournalIndex sections={sections} current={current} item={item} />
      <JournalPicker
        sections={sections}
        current={current}
        onPick={(key) => {
          if (dirty && !confirmLeave()) return;
          router.push(principleLink(key), { scroll: false });
        }}
      />
      {entry && (
        <PrincipleForm
          key={`${entry.key}-${reloads}`}
          entry={entry}
          onDirty={setDirty}
          onSaved={async (principle) => {
            showPrinciple(principle);
            if (isNew) router.replace(principleLink(principle.key), { scroll: false });
            await onRefresh();
          }}
          onRemoved={async () => {
            router.replace("/principles", { scroll: false });
            await onRefresh();
          }}
          onReload={async () => {
            await onRefresh();
            setReloads(reloads + 1);
          }}
        />
      )}
    </div>
  );
}
