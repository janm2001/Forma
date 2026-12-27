import { type Intent, stepsSchema, type WorkSet } from "@forma/contracts";
import { z } from "zod";
import type { PrismaClient } from "../../../generated/prisma/client";

const prescriptionSchema = z.object({ definition: z.object({ steps: stepsSchema }) });

/** Use the target of a session prescribed in Forma when its reps match that day's run. */
export async function prescribedIntent(
  db: PrismaClient,
  localDate: string,
  sets: WorkSet[],
): Promise<Intent | null> {
  const sessions = await db.plannedSession.findMany({
    where: { localDate: new Date(localDate) },
    select: { prescription: true },
  });
  const intents = new Set<Intent>();
  for (const { prescription } of sessions) {
    const parsed = prescriptionSchema.safeParse(prescription);
    if (!parsed.success) continue;
    for (const step of parsed.data.definition.steps) {
      if (step.role !== "repeat") continue;
      const key = step.work.target?.key;
      const matches = sets.some(
        ({ parts }) =>
          parts.length === 1 &&
          JSON.stringify(parts[0]?.work) === JSON.stringify(step.work.duration),
      );
      if (matches && key && key !== "fixed" && !key.startsWith("z")) intents.add(key as Intent);
    }
  }
  const [only, ...others] = intents;
  return only && !others.length ? only : null;
}
