import { garminCheckSchema, importResultSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/local-api";

export async function POST(request: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "check" && action !== "import") return new Response(null, { status: 404 });
  if (request.headers.get("X-Forma-Action") !== action) return new Response(null, { status: 403 });
  return toResponse(
    action === "check"
      ? await callApi("garmin/check", garminCheckSchema, {
          action,
          method: "POST",
          timeoutMs: 40000,
        })
      : await callApi("garmin/import", importResultSchema, {
          action,
          method: "POST",
          timeoutMs: 280000,
        }),
  );
}
