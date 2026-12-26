import { previewRequestSchema, previewSchema } from "@forma/contracts";

export async function POST(request: Request) {
  const input = previewRequestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return new Response(null, { status: 400 });
  try {
    const response = await fetch("http://127.0.0.1:3001/api/workouts/preview", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input.data),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (response.ok) return Response.json(previewSchema.parse(await response.json()));
  } catch {
    // The local API may be restarting. Keep the draft in the editor.
  }
  return new Response(null, { status: 503 });
}
