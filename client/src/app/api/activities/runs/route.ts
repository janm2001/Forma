import { runsPageSchema, runsQuerySchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function GET(request: Request) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const { searchParams } = new URL(request.url);
  const input = runsQuerySchema.safeParse(Object.fromEntries(searchParams));
  if (!input.success) return new Response(null, { status: 400 });
  const { year, after } = input.data;
  const query = new URLSearchParams({
    ...(year && { year: String(year) }),
    ...(after && { after }),
  });
  return toResponse(
    await callApi(`activities/runs?${query}`, runsPageSchema, { action: "refresh" }),
  );
}
