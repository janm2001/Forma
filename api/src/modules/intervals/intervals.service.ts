import { type Connection, type IntervalsSnapshot, intervalsSnapshotSchema } from "@forma/contracts";
import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { env } from "../../config";
import { calendarEventSchema, todayInZagreb } from "./calendar";

const athlete = z.object({ id: z.union([z.string().min(1), z.number()]) });
const profile = athlete.extend({
  name: z.string().nullish(),
  sportSettings: z
    .array(
      z.object({
        types: z.array(z.string()),
        threshold_pace: z.number().nullish(),
        pace_zones: z.array(z.number()).nullish(),
      }),
    )
    .nullish(),
  icu_garmin_upload_workouts: z.boolean().nullish(),
  icu_garmin_upload_filters: z.array(z.unknown()).nullish(),
});
const connections = z.object({ garmin_training_connected: z.boolean() });
const events = z.array(calendarEventSchema);
type Connected = Extract<IntervalsSnapshot, { status: "connected" }>;

type ReadResult<T> =
  { status: "connected"; value: T } | { status: Exclude<Connection["status"], "connected"> };

@Injectable()
export class IntervalsService {
  private async request<T>(
    path: string,
    schema: z.ZodType<T>,
    write?: { method: "POST" | "PUT"; body: string },
  ): Promise<ReadResult<T>> {
    if (!env.INTERVALS_API_KEY) return { status: "missing" };
    const encoded = Buffer.from(`API_KEY:${env.INTERVALS_API_KEY}`).toString("base64");
    try {
      const response = await fetch(`https://intervals.icu/api/v1/athlete/0${path}`, {
        method: write?.method ?? "GET",
        body: write?.body,
        headers: {
          ...(write ? { "Content-Type": "application/json" } : {}),
          Authorization: `Basic ${encoded}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      });
      if (response.status === 401 || response.status === 403) return { status: "rejected" };
      if (response.status === 429) return { status: "limited" };
      if (write && (response.status === 400 || response.status === 422))
        return { status: "rejected" };
      if (!response.ok) return { status: "unavailable" };
      const result = schema.safeParse(await response.json());
      return result.success
        ? { status: "connected", value: result.data }
        : { status: "unavailable" };
    } catch {
      return { status: "unavailable" };
    }
  }

  async postRun(run: {
    uid: string;
    eventId: number | null;
    localDate: string;
    description: string;
  }) {
    const path = run.eventId === null ? "/events?upsertOnUid=true" : `/events/${run.eventId}`;
    return this.request(path, calendarEventSchema, {
      method: run.eventId === null ? "POST" : "PUT",
      body: JSON.stringify({
        uid: run.uid,
        category: "WORKOUT",
        type: "Run",
        ...(run.eventId === null
          ? { start_date_local: `${run.localDate}T00:00:00`, name: "Forma · Run", indoor: false }
          : {}),
        target: / Pace$/m.test(run.description) ? "PACE" : "AUTO",
        description: run.description,
      }),
    });
  }

  async check(): Promise<Connection> {
    const { status } = await this.request("", athlete);
    return { status };
  }

  async refresh(): Promise<IntervalsSnapshot> {
    const account = await this.readToday(false);
    return account.status === "connected" ? account.value.snapshot : account;
  }

  async readToday(includeDetails: boolean): Promise<
    ReadResult<{
      accountId: string;
      snapshot: Connected;
      events: z.infer<typeof events> | null;
    }>
  > {
    const result = await this.request("", profile);
    if (result.status !== "connected") return result;
    const person = result.value;
    const run = person.sportSettings?.find((s) => s.types.includes("Run"));
    // Intervals.icu stores speed in m/s regardless of the account's display units.
    const speed = run?.threshold_pace;
    const threshold = speed && speed > 0 ? Math.round(1000 / speed) : 0;
    const zones = run?.pace_zones ?? [];
    const validZones = zones.length <= 99 && zones.every((value, i) => value > (zones[i - 1] ?? 0));
    const localDate = todayInZagreb();
    const fields = `id,name,type,category,start_date_local${includeDetails ? ",uid,description,push_errors" : ""}`;
    const [calendar, devices] = await Promise.all([
      this.request(
        `/events?oldest=${localDate}&newest=${localDate}&category=WORKOUT&fields=${fields}`,
        events,
      ),
      this.request("/connections", connections),
    ]);
    const planned =
      calendar.status === "connected" &&
      calendar.value.every((event) => event.start_date_local.slice(0, 10) === localDate)
        ? calendar.value
        : null;
    const snapshot = intervalsSnapshotSchema.parse({
      status: "connected",
      athlete: person.name?.trim() || String(person.id),
      localDate,
      thresholdSPerKm: threshold > 0 && threshold <= 5999 ? threshold : null,
      zoneUpperPercent: validZones ? zones : [],
      garminTraining:
        devices.status === "connected" ? devices.value.garmin_training_connected : null,
      uploadWorkouts: person.icu_garmin_upload_workouts ?? null,
      hasUploadFilters: !!person.icu_garmin_upload_filters?.length,
      workouts:
        planned?.map((event) => ({
          name: event.name || "Untitled workout",
          sport: event.type || "Unspecified",
        })) ?? null,
    });
    if (snapshot.status !== "connected") return snapshot;
    return {
      status: "connected",
      value: { accountId: String(person.id), snapshot, events: planned },
    };
  }
}
