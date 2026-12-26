import { Injectable, ServiceUnavailableException } from "@nestjs/common";
import { z } from "zod";
import { env } from "../../config";

const measurement = z.number().finite().nonnegative().nullish();
export const garminActivitySchema = z.object({
  activityId: z.number().int().positive(),
  ownerId: z.number().int().positive(),
  activityName: z.string(),
  startTimeLocal: z.string(),
  startTimeGMT: z.string(),
  activityType: z.object({ typeKey: z.string() }),
  distance: measurement,
  duration: measurement,
  averageHR: measurement,
});
export type GarminActivity = z.infer<typeof garminActivitySchema>;

@Injectable()
export class GarminService {
  private access?: { token: string; expiresAt: number };
  private exchange?: Promise<string>;

  private failure(status: number): never {
    if (status === 401 || status === 403) this.access = undefined;
    const code =
      status === 401 || status === 403 ? "rejected" : status === 429 ? "limited" : "unavailable";
    throw new ServiceUnavailableException({
      code,
      message:
        code === "rejected"
          ? "Garmin rejected access. Check your personal API key."
          : code === "limited"
            ? "Garmin rate limit reached. Retry the import later."
            : "Garmin is unavailable. Retry the import.",
    });
  }

  private async token(): Promise<string> {
    if (!env.GARMIN_API_KEY)
      throw new ServiceUnavailableException({
        code: "missing",
        message: "Add GARMIN_API_KEY to api/.env and restart Forma.",
      });
    if (this.access && this.access.expiresAt > Date.now()) return this.access.token;
    if (!this.exchange) {
      this.exchange = (async () => {
        const response = await fetch(
          "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
          {
            method: "POST",
            headers: { Authorization: `ApiKey ${env.GARMIN_API_KEY}` },
            signal: AbortSignal.timeout(15000),
            redirect: "error",
          },
        );
        if (!response.ok) this.failure(response.status);
        const token = (await response.text()).trim();
        if (!token || /\s/.test(token)) this.failure(502);
        this.access = { token, expiresAt: Date.now() + 23 * 3600000 };
        return token;
      })()
        .catch((error) => {
          if (error instanceof ServiceUnavailableException) throw error;
          return this.failure(502);
        })
        .finally(() => {
          this.exchange = undefined;
        });
    }
    return this.exchange;
  }

  private async request(path: string, retry = true): Promise<Response> {
    try {
      const token = await this.token();
      const response = await fetch(`https://personal.connectapi.garmin.com${path}`, {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(20000),
        redirect: "error",
      });
      if (response.status === 401 && retry) {
        this.access = undefined;
        return this.request(path, false);
      }
      if (!response.ok) this.failure(response.status);
      return response;
    } catch (error) {
      if (error instanceof ServiceUnavailableException) throw error;
      return this.failure(502);
    }
  }

  async check() {
    await this.request("/userprofile-service/userprofile/settings");
    return { connected: true };
  }

  async runs(start: string, end: string): Promise<GarminActivity[]> {
    const rows: GarminActivity[] = [];
    for (let offset = 0; ; offset += 99) {
      const params = new URLSearchParams({
        start: String(offset),
        limit: "99",
        startDate: start,
        endDate: end,
        activityType: "running",
        excludeChildren: "false",
      });
      const response = await this.request(
        `/activitylist-service/activities/search/activities?${params}`,
      );
      const result = z.array(garminActivitySchema).safeParse(await response.json());
      if (!result.success) this.failure(502);
      rows.push(...result.data);
      if (result.data.length < 99) return rows;
    }
  }

  async original(id: number) {
    const response = await this.request(`/download-service/files/activity/${id}`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.length > 32 * 1024 * 1024) this.failure(502);
    return bytes;
  }
}
