"use server";

import { healthSchema, type Health } from "@forma/contracts";

const baseUrl = "http://127.0.0.1:3001/api";

export async function readHealth(): Promise<Health | null> {
  try {
    const response = await fetch(`${baseUrl}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    return response.ok ? healthSchema.parse(await response.json()) : null;
  } catch {
    return null;
  }
}
