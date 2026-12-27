"use server";

import {
  type ActivityDetail,
  type ActivityEdit,
  activityDetailSchema,
  activityEditSchema,
  type IntentRequest,
  intentRequestSchema,
} from "@forma/contracts";
import { z } from "zod";
import { type ApiFailure, callApi } from "@/shared/api/local-api";

type Result<T> = Promise<{ data: T } | ApiFailure>;
const invalid = { error: "Check the run details and try again." };
const idSchema = z.uuid();

export async function saveActivity(id: string, input: ActivityEdit): Result<ActivityDetail> {
  const edit = activityEditSchema.safeParse(input);
  if (!edit.success || !idSchema.safeParse(id).success) return invalid;
  return callApi(`activities/${id}`, activityDetailSchema, {
    action: "edit",
    method: "PUT",
    body: edit.data,
  });
}

export async function classify(input: IntentRequest): Result<{ updated: number }> {
  const request = intentRequestSchema.safeParse(input);
  if (!request.success) return invalid;
  return callApi("activities/intent", z.object({ updated: z.int() }), {
    action: "edit",
    method: "POST",
    body: request.data,
  });
}
