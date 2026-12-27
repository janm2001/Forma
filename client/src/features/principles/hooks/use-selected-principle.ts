import type { JournalEntry } from "@forma/contracts";
import { useEffect, useState } from "react";
import { blankEntry, sectionsOf } from "../utils/journal";

/** The principle from the address, a new one, or else the first of the journal. */
export function useSelectedPrinciple(journal: JournalEntry[], item?: string) {
  const [draftKey, setDraftKey] = useState("");
  // Browsers create the key so that a repeated save cannot add the principle twice.
  useEffect(() => {
    if (item === "new") setDraftKey(crypto.randomUUID());
  }, [item]);

  const isNew = item === "new" || !journal.length;
  const saved = journal.find(({ key }) => key === (isNew ? draftKey : item));
  if (saved) return { isNew, entry: saved };
  if (isNew) return { isNew, entry: draftKey ? blankEntry(draftKey) : undefined };
  return { isNew, entry: sectionsOf(journal).find(({ entries }) => entries[0])?.entries[0] };
}
