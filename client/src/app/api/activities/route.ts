import { libraryRangeSchema, librarySchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const { searchParams } = new URL(request.url);
  const range = libraryRangeSchema.catch("recent").parse(searchParams.get("range"));
  const variation = searchParams.get("variation");
  const query = new URLSearchParams({ range, ...(variation !== null && { variation }) });
  return toResponse(await callApi(`activities?${query}`, librarySchema, { action: "refresh" }));
}
