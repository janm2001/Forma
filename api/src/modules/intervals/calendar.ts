import { z } from "zod";

export const calendarEventSchema = z.object({
  id: z.int().positive(),
  uid: z.string().nullish(),
  external_id: z.string().nullish(),
  category: z.literal("WORKOUT"),
  start_date_local: z.iso.datetime({ local: true }).or(z.iso.date()),
  name: z.string().nullish(),
  type: z.string().nullish(),
  description: z.string().nullish(),
  push_errors: z.array(z.object({ service: z.string().nullish() })).nullish(),
});

export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export function todayInZagreb() {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Zagreb" }).format(new Date());
}

// Intervals.icu can assign its own UID. Older Forma events only carried a UID.
export function identifiesRun(event: CalendarEvent, uid: string) {
  return (event.external_id || event.uid) === uid;
}

export function sameWorkout(event: CalendarEvent, description: string) {
  const clean = (text: string) => text.replace(/\s+/g, " ").trim().toLowerCase();
  return event.type === "Run" && clean(event.description ?? "") === clean(description);
}

export function garminError(event: CalendarEvent) {
  return event.push_errors?.some((error) => /garmin/i.test(error.service ?? "")) ?? false;
}
