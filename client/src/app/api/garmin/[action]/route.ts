import { garminCheckSchema, importRequestSchema, importStatusSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

type Context = { params: Promise<{ action: string }> };

/** How far the import is. */
export async function GET(request: Request, { params }: Context) {
  const { action } = await params;
  if (action !== "import") return new Response(null, { status: 404 });
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  return toResponse(await callApi("garmin/import", importStatusSchema, { action: "refresh" }));
}

export async function POST(request: Request, { params }: Context) {
  const { action } = await params;
  if (action !== "check" && action !== "import" && action !== "stop")
    return new Response(null, { status: 404 });
  if (request.headers.get("X-Forma-Action") !== action) return new Response(null, { status: 403 });
  if (action === "check")
    return toResponse(
      await callApi("garmin/check", garminCheckSchema, {
        action,
        method: "POST",
        timeoutMs: 40000,
      }),
    );
  if (action === "stop")
    return toResponse(
      await callApi("garmin/import/stop", importStatusSchema, { action, method: "POST" }),
    );
  const input = importRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  // The API answers at once and imports in the background.
  return toResponse(
    await callApi("garmin/import", importStatusSchema, {
      action,
      method: "POST",
      body: input.data,
    }),
  );
}
