import {
  principleEditSchema,
  principleEffectAnswerSchema,
  principleKeySchema,
} from "@forma/contracts";
import { callApi, toResponse } from "@/shared/api/local-api";

export async function POST(request: Request, { params }: { params: Promise<{ key: string }> }) {
  if (request.headers.get("X-Forma-Action") !== "preview")
    return new Response(null, { status: 403 });
  const key = principleKeySchema.safeParse((await params).key);
  const edit = principleEditSchema.safeParse(await request.json().catch(() => null));
  if (!key.success || !edit.success)
    return Response.json({ error: "Check the values and try again." }, { status: 400 });
  return toResponse(
    await callApi(`planning/principles/${key.data}/effect`, principleEffectAnswerSchema, {
      action: "preview",
      method: "POST",
      body: edit.data,
    }),
  );
}
