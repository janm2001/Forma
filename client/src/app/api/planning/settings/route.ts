import { settingsSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  return toResponse(await callApi("planning/settings", settingsSchema, { action: "refresh" }));
}
