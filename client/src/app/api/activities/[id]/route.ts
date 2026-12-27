import { activityDetailSchema } from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const { id } = await params;
  return toResponse(
    await callApi(`activities/${encodeURIComponent(id)}`, activityDetailSchema, {
      action: "refresh",
    }),
  );
}
