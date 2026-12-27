import {
  type JournalEntry,
  type PrincipleSource,
  planRaceSchema,
  principleSourceSchema,
} from "@forma/contracts";

export interface JournalSection {
  source: PrincipleSource;
  entries: JournalEntry[];
}

/** The page of a principle, or of a new one. */
export const principleLink = (key: string) => `/principles?item=${key}`;

export const sectionsOf = (journal: JournalEntry[]): JournalSection[] =>
  principleSourceSchema.options.map((source) => ({
    source,
    entries: journal.filter((entry) => entry.source === source),
  }));

export const blankEntry = (key: string): JournalEntry => ({
  key,
  title: "",
  text: "",
  source: "own",
  link: null,
  races: [...planRaceSchema.options],
  rule: null,
  active: false,
  revision: 0,
  disagreements: [],
});
