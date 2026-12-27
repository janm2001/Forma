import { catalogQuerySchema, catalogSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const { searchParams } = new URL(request.url);
  const input = catalogQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!input.success) return new Response(null, { status: 400 });
  const query = new URLSearchParams(input.data);
  return toResponse(
    await callApi(`planning/catalog?${query}`, catalogSchema, { action: "refresh" }),
  );
}
