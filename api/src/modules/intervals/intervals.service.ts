import type { Connection } from "@forma/contracts";
import { Injectable } from "@nestjs/common";
import { z } from "zod";
import { env } from "../../config";

const athlete = z.object({ id: z.union([z.string().min(1), z.number()]) });

@Injectable()
export class IntervalsService {
  async check(): Promise<Connection> {
    if (!env.INTERVALS_API_KEY) return { status: "missing" };

    const encoded = Buffer.from(`API_KEY:${env.INTERVALS_API_KEY}`).toString("base64");
    try {
      const response = await fetch("https://intervals.icu/api/v1/athlete/0", {
        headers: { Authorization: `Basic ${encoded}`, Accept: "application/json" },
        signal: AbortSignal.timeout(8000),
        redirect: "error",
      });

      if (response.status === 401 || response.status === 403) return { status: "rejected" };
      if (response.status === 429) return { status: "limited" };
      if (!response.ok) return { status: "unavailable" };

      // Discard the profile. The client only needs the outcome of the access check.
      const result = athlete.safeParse(await response.json());
      return { status: result.success ? "connected" : "unavailable" };
    } catch {
      return { status: "unavailable" };
    }
  }
}
