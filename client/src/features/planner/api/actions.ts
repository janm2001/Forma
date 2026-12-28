"use server";

import {
  type AnswerFitness,
  answerFitnessSchema,
  approvePlanSchema,
  type EditDay,
  type EditTimes,
  editDaySchema,
  editTimesSchema,
  type MarkSick,
  type MissDay,
  markSickSchema,
  missDaySchema,
  type PlanSettings,
  type Plans,
  type PutOffGap,
  planSettingsSchema,
  plansSchema,
  putOffGapSchema,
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
/** “Not now” for work that is missing. */
export async function putOffGap(input: PutOffGap) {
  return change("gap", "POST", putOffGapSchema, input);
}
/** Opens a draft with the missing work. */
export async function closeGap(plan: string, revision: number) {
  return change(`${id.parse(plan)}/gap`, "POST", approvePlanSchema, { revision });
}
/** “Not now” for missed workouts. */
export async function putOffMissed() {
  return change("missed", "POST");
}
/** Opens a draft that repeats the missed workouts. */
export async function repeatMissed(plan: string, revision: number) {
  return change(`${id.parse(plan)}/missed`, "POST", approvePlanSchema, { revision });
}
/** A workout the athlete can't do or missed. */
export async function missDay(plan: string, input: MissDay) {
  return change(`${id.parse(plan)}/miss`, "POST", missDaySchema, input);
}
export async function markSick(plan: string, input: MarkSick) {
  return change(`${id.parse(plan)}/sick`, "POST", markSickSchema, input);
}
/** Opens a draft with an easier coming week. */
export async function easeWeek(plan: string, revision: number) {
  return change(`${id.parse(plan)}/ease`, "POST", approvePlanSchema, { revision });
}
export async function discardDraft(plan: string) {
  return change(id.parse(plan), "DELETE");
}
