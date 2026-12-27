"use server";

import {
  type Principle,
  type PrincipleEdit,
  principleEditSchema,
  principleKeySchema,
  principleSchema,
  removedSchema,
} from "@forma/contracts";
import { type ApiFailure, callApi } from "@/shared/api/local-api";

type Result<T> = Promise<{ data: T } | ApiFailure>;
const invalid = { error: "Check the values and try again." };

export async function savePrinciple(key: string, input: PrincipleEdit): Result<Principle> {
  const edit = principleEditSchema.safeParse(input);
  if (!edit.success || !principleKeySchema.safeParse(key).success) return invalid;
  return callApi(`planning/principles/${key}`, principleSchema, {
    action: "edit",
    method: "PUT",
    body: edit.data,
  });
}

export async function removePrinciple(key: string): Result<{ removed: true }> {
  if (!principleKeySchema.safeParse(key).success) return invalid;
  return callApi(`planning/principles/${key}`, removedSchema, {
    action: "edit",
    method: "DELETE",
  });
}
