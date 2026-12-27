import { paceRaceSchema, type RaceTimes } from "@forma/contracts";
import { z } from "zod";
import { formatTime, readTime } from "@/shared/utils/race-time";

function readWithin(text: string, leastS: number, context: z.RefinementCtx) {
  const timeS = readTime(text);
  if (timeS && timeS >= leastS && timeS <= 14400) return timeS;
  context.addIssue({ code: "custom", message: "Enter a time such as 31:55." });
  return z.NEVER;
}

/** A typed time as seconds. */
export const timeText = (leastS: number) =>
  z.string().transform((text, context) => readWithin(text, leastS, context));

/** Times the athlete can run now. A race without a time is left out. */
export const timesSchema = z
  .record(
    paceRaceSchema,
    z
      .string()
      .transform((text, context) => (text.trim() ? readWithin(text, 90, context) : undefined)),
  )
  .transform(
    (times): RaceTimes =>
      Object.fromEntries(Object.entries(times).filter(([, timeS]) => timeS !== undefined)),
  );
type TimesValues = z.input<typeof timesSchema>;

export const timesValues = (timesS: RaceTimes = {}) =>
  Object.fromEntries(
    paceRaceSchema.options.map((race) => {
      const timeS = timesS[race];
      return [race, timeS ? formatTime(timeS) : ""];
    }),
  ) as TimesValues;
