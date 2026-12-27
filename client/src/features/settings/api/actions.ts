"use server";

import {
  type Settings,
  type SettingsEdit,
  settingsEditSchema,
  settingsSchema,
} from "@forma/contracts";
import { type ApiFailure, callApi } from "@/shared/api/local-api";

export async function saveSettings(input: SettingsEdit): Promise<{ data: Settings } | ApiFailure> {
  const edit = settingsEditSchema.safeParse(input);
  if (!edit.success) {
    const rule = edit.error.issues.find(({ code }) => code === "custom");
    return { error: rule?.message ?? "Enter between 20 and 250 km a week." };
  }
  return callApi("planning/settings", settingsSchema, {
    action: "edit",
    method: "PUT",
    body: edit.data,
  });
}
