"use server";

import {
  type ReviewRequest,
  type SendRequest,
  type Receipt,
  receiptSchema,
  sendRequestSchema,
  deliveryErrorSchema,
  type ReviewResult,
  reviewRequestSchema,
  reviewResultSchema,
  type IntervalsSnapshot,
  intervalsSnapshotSchema,
} from "@forma/contracts";

export async function refreshIntervals(): Promise<IntervalsSnapshot | { status: "offline" }> {
  try {
    const result = await fetch("http://127.0.0.1:3001/api/workouts/today", {
      method: "POST",
      headers: { "X-Forma-Action": "refresh" },
      cache: "no-store",
      signal: AbortSignal.timeout(22000),
    });
    if (result.ok) return intervalsSnapshotSchema.parse(await result.json());
  } catch {
    // Don't expose the provider response or local network details.
  }
  return { status: "offline" };
}

export async function checkCalendar(input: ReviewRequest): Promise<ReviewResult | null> {
  const request = reviewRequestSchema.safeParse(input);
  if (!request.success) return null;
  try {
    const result = await fetch("http://127.0.0.1:3001/api/workouts/review", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forma-Action": "review" },
      body: JSON.stringify(request.data),
      cache: "no-store",
      signal: AbortSignal.timeout(22000),
    });
    if (result.ok) return reviewResultSchema.parse(await result.json());
  } catch {
    // A failed check is never evidence of an empty calendar.
  }
  return null;
}

export async function sendToday(
  input: SendRequest,
): Promise<{ receipt: Receipt } | { error: string }> {
  const request = sendRequestSchema.safeParse(input);
  if (!request.success) return { error: "Check the workout again before sending." };
  try {
    const response = await fetch("http://127.0.0.1:3001/api/workouts/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Forma-Action": "send" },
      body: JSON.stringify(request.data),
      cache: "no-store",
      signal: AbortSignal.timeout(35000),
    });
    const data: unknown = await response.json();
    if (response.ok) return { receipt: receiptSchema.parse(data) };
    const failure = deliveryErrorSchema.safeParse(data);
    if (failure.success) return { error: failure.data.message };
  } catch {
    // The local API may have already posted the event.
  }
  return { error: "Couldn’t confirm delivery. Check again before retrying." };
}
