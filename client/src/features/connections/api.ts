"use server";

import { connectionSchema, healthSchema, type Health, type Connection } from "@forma/contracts";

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

export async function checkIntervals(): Promise<Connection["status"] | "offline"> {
  try {
    const response = await fetch(`${baseUrl}/intervals/check`, {
      method: "POST",
      headers: { "X-Forma-Action": "check" },
      signal: AbortSignal.timeout(10500),
      cache: "no-store",
    });
    if (!response.ok) return "offline";
    return connectionSchema.parse(await response.json()).status;
  } catch {
    return "offline";
  }
}
