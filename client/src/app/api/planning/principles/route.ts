import { journalSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  return toResponse(await callApi("planning/principles", journalSchema, { action: "refresh" }));
}
