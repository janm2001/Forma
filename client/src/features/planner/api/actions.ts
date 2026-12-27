"use server";

import {
  type AnswerFitness,
  answerFitnessSchema,
  approvePlanSchema,
  type EditDay,
  type EditTimes,
  editDaySchema,
  editTimesSchema,
  type PlanSettings,
  type Plans,
  planSettingsSchema,
  plansSchema,
  type SwapDays,
  swapDaysSchema,
} from "@forma/contracts";
import { z } from "zod";
import { type ApiFailure, callApi } from "@/shared/api/local-api";

export type PlansResult = { data: Plans } | ApiFailure;
const id = z.uuid();

/** The API answers every change with the current plans. */
async function change<T extends z.ZodType>(
  path: string,
  method: "POST" | "PUT" | "DELETE",
  schema?: T,
  input?: unknown,
  action = "edit",
): Promise<PlansResult> {
  const body = schema?.safeParse(input);
  if (body && !body.success) {
    const rule = body.error.issues.find(({ code }) => code === "custom");
    return { error: rule?.message ?? "Check the values and try again." };
  }
  // Long plans take the planner a moment.
  return callApi(`planning/plans/${path}`, plansSchema, {
    action,
    method,
    body: body?.data,
    timeoutMs: 20000,
  });
}

export async function buildDraft(settings: PlanSettings) {
  return change("draft", "POST", planSettingsSchema, settings);
}
export async function editDay(plan: string, input: EditDay) {
  return change(`${id.parse(plan)}/days`, "PUT", editDaySchema, input);
}
export async function swapDays(plan: string, input: SwapDays) {
  return change(`${id.parse(plan)}/swap`, "POST", swapDaysSchema, input);
}
export async function editTimes(plan: string, input: EditTimes) {
  return change(`${id.parse(plan)}/times`, "PUT", editTimesSchema, input);
}
export async function approvePlan(plan: string, revision: number) {
  return change(`${id.parse(plan)}/approve`, "POST", approvePlanSchema, { revision }, "approve");
}
/** Copies the approved plan into a draft. */
export async function adjustPlan(plan: string, revision: number) {
  return change(`${id.parse(plan)}/adjust`, "POST", approvePlanSchema, { revision });
}
/** New race times from recent runs, or “Not now”. */
export async function answerFitness(input: AnswerFitness) {
  return change("fitness", "POST", answerFitnessSchema, input);
}
/** Opens a draft with an easier coming week. */
export async function easeWeek(plan: string, revision: number) {
  return change(`${id.parse(plan)}/ease`, "POST", approvePlanSchema, { revision });
}
export async function discardDraft(plan: string) {
  return change(id.parse(plan), "DELETE");
}
