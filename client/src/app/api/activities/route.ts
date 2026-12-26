import { libraryRangeSchema, librarySchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const range = libraryRangeSchema
    .catch("recent")
    .parse(new URL(request.url).searchParams.get("range"));
  return toResponse(
    await callApi(`activities?range=${range}`, librarySchema, { action: "refresh" }),
  );
}
