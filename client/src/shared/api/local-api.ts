import "server-only";
import { deliveryErrorSchema } from "@forma/contracts";
import type { z } from "zod";

export type ApiFailure = { error: string; code?: string };

/** Calls the local NestJS API. Only validated data or a safe message reaches the browser. */
export async function callApi<T extends z.ZodType>(
  path: string,
  schema: T,
  {
    action,
    method = "GET",
    body,
    timeoutMs = 10000,
  }: {
    action: string;
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    timeoutMs?: number;
  },
): Promise<{ data: z.infer<T> } | ApiFailure> {
  try {
    const response = await fetch(`http://127.0.0.1:3001/api/${path}`, {
      method,
      headers: { "Content-Type": "application/json", "X-Forma-Action": action },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    const data: unknown = await response.json();
    if (response.ok) return { data: schema.parse(data) };
    const failure = deliveryErrorSchema.safeParse(data);
    if (failure.success) return { error: failure.data.message, code: failure.data.code };
  } catch {
    // Keep unexpected details on the server.
  }
  return { error: "Can’t reach the local API. Restart Forma and retry." };
}

export function toResponse(result: { data: unknown } | ApiFailure) {
  return Response.json("data" in result ? result.data : result, {
    status: "data" in result ? 200 : 503,
    headers: { "Cache-Control": "no-store" },
  });
}
