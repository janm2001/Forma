import {
  type GoalRace,
  type PlanSettings,
  type Plans,
  plannedRaceSchema,
  type TrainingSettings,
} from "@forma/contracts";
import { z } from "zod";
import { timesSchema, timesValues, timeText, weeksSchema, weeksValues } from "@/features/settings";
import { formatTime } from "@/shared/utils/race-time";
import { addDays, weekday } from "../utils/dates";
import { lengthText, readLength } from "../utils/race-length";

const race = { name: z.string().trim().min(1).max(60), localDate: z.iso.date() };
/** A length can be anything, such as 800 m or 1 h. */
const typedLength = z.string().transform((text, context) => {
  const length = readLength(text);
  if (length) return length;
  context.addIssue({
    code: "custom",
    message: "Add a unit, such as 800 m, 10 km, 10 miles or 1 h.",
  });
  return z.NEVER;
});

/** Everything a plan needs, as it is typed. */
export const planFormSchema = z
  .object({
    goal: z.object({ ...race, race: plannedRaceSchema }),
    goalTime: timeText(180),
    others: z.array(z.object({ ...race, length: typedLength, priority: z.enum(["B", "C"]) })),
    times: timesSchema,
    weeks: weeksSchema,
    startsOn: z.iso.date(),
  })
  .transform(
    ({ goal, goalTime, others, times, weeks, startsOn }): PlanSettings => ({
      races: [{ ...goal, priority: "A" }, ...others],
      goalTimeS: goalTime,
      timesS: times,
      ...weeks,
      startsOn,
      // The API keeps the sick days of the current plan.
      sick: [],
    }),
  );
export type PlanFormValues = z.input<typeof planFormSchema>;

/** Starts from the current plan. A plan that is over only leaves its weeks and times. */
export function planFormValues(
  { draft, approved, localDate: today }: Plans,
  saved?: TrainingSettings | null,
): PlanFormValues {
  const settings = (draft ?? approved)?.settings;
  const isOver = settings?.races.every(({ localDate }) => localDate < today);
  const current = isOver ? undefined : settings;
  const goal = current?.races.find((entry): entry is GoalRace => entry.priority === "A");
  return {
    goal: {
      name: goal?.name ?? "",
      race: goal?.race ?? "10k",
      localDate: goal?.localDate ?? "",
    },
    goalTime: current ? formatTime(current.goalTimeS) : "",
    others: (current?.races ?? [])
      .flatMap(({ priority, ...entry }) =>
        "length" in entry && priority !== "A"
          ? { ...entry, priority, length: lengthText(entry.length) }
          : [],
      )
      .sort((a, b) => a.priority.localeCompare(b.priority)),
    times: timesValues((saved ?? settings)?.timesS),
    weeks: weeksValues(saved ?? settings),
    // Plans start on a Monday, unless the athlete chooses another day.
    startsOn: current?.startsOn ?? addDays(today, (7 - weekday(today)) % 7),
  };
}
