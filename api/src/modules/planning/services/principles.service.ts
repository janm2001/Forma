import {
  type JournalEntry,
  type Principle,
  type PrincipleEdit,
  principleSchema,
} from "@forma/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { CoachingPrinciple } from "../../../generated/prisma/client";
import { Database } from "../../database/database";
import { disagreements, missingFrom } from "../principles/rules";

const stale = () =>
  new ConflictException({
    code: "stalePrinciple",
    message: "This principle changed since you opened it. Reload it before saving.",
  });
const contentSchema = principleSchema.pick({ source: true, link: true, races: true, rule: true });

function toPrinciple({ key, title, text, active, revision, content }: CoachingPrinciple) {
  return { key, title, text, active, revision, ...contentSchema.parse(content) };
}

/** A principle that is on needs a rule the planner can follow. */
export function checkComplete(edit: PrincipleEdit) {
  const missing = edit.active ? missingFrom(edit) : [];
  if (missing.length)
    throw new ConflictException({
      code: "incompletePrinciple",
      message: `To turn this on, add ${missing.join(", and ")}.`,
    });
}

@Injectable()
export class PrinciplesService {
  constructor(@Inject(Database) private readonly database: Database) {}

  list(): Promise<JournalEntry[]> {
    return this.database.run(async (db) => {
      const rows = await db.coachingPrinciple.findMany({ orderBy: { createdAt: "asc" } });
      const principles = rows.map(toPrinciple);
      return principles.map((principle) => ({
        ...principle,
        disagreements: disagreements(principle, principles),
      }));
    });
  }

  async save(key: string, edit: PrincipleEdit): Promise<Principle> {
    const { title, text, active, revision, source, link, races, rule } = edit;
    checkComplete(edit);
    const content = { source, link, races: [...new Set(races)], rule };
    const data = { title, text, active, content };
    return this.database.run(async (db) => {
      if (!revision) {
        const { count } = await db.coachingPrinciple.createMany({
          data: { key, ...data },
          skipDuplicates: true,
        });
        if (!count) throw stale();
      } else {
        const { count } = await db.coachingPrinciple.updateMany({
          where: { key, revision },
          data: { ...data, revision: { increment: 1 } },
        });
        if (!count) throw stale();
      }
      return { key, title, text, active, revision: revision + 1, ...content };
    });
  }

  remove(key: string) {
    return this.database.run(async (db) => {
      const { count } = await db.coachingPrinciple.deleteMany({ where: { key } });
      if (!count)
        throw new NotFoundException({
          code: "missingPrinciple",
          message: "This principle was already deleted.",
        });
      return { removed: true } as const;
    });
  }
}
