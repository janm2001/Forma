"use server";

import {
  type BlockEdit,
  type Blocks,
  blockEditSchema,
  blocksSchema,
  type RatingEdit,
  ratingEditSchema,
  ratingSavedSchema,
} from "@forma/contracts";
import { z } from "zod";
import { type ApiFailure, callApi } from "@/shared/api/local-api";

type Result<T> = Promise<{ data: T } | ApiFailure>;
const invalid = { error: "Check the values and try again." };
const idSchema = z.uuid();

export async function saveBlock(id: string, input: BlockEdit): Result<Blocks> {
  const edit = blockEditSchema.safeParse(input);
  if (!edit.success) {
    const rule = edit.error.issues.find(({ code }) => code === "custom");
    return rule ? { error: rule.message } : invalid;
  }
  if (!idSchema.safeParse(id).success) return invalid;
  return callApi(`reviews/blocks/${id}`, blocksSchema, {
    action: "edit",
    method: "PUT",
    body: edit.data,
  });
}

export async function removeBlock(id: string): Result<Blocks> {
  if (!idSchema.safeParse(id).success) return invalid;
  return callApi(`reviews/blocks/${id}`, blocksSchema, { action: "edit", method: "DELETE" });
}

export async function rateWorkout(id: string, input: RatingEdit): Result<{ revision: number }> {
  const edit = ratingEditSchema.safeParse(input);
  if (!edit.success || !idSchema.safeParse(id).success) return invalid;
  return callApi(`activities/${id}/rating`, ratingSavedSchema, {
    action: "edit",
    method: "PUT",
    body: edit.data,
  });
}
