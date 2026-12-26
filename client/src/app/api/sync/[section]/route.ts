import {
  connectionSchema,
  fitnessSchema,
  intervalsSnapshotSchema,
  overviewSchema,
} from "@forma/contracts";

export async function GET(request: Request, { params }: { params: Promise<{ section: string }> }) {
  if (request.headers.get("X-Forma-Action") !== "refresh")
    return new Response(null, { status: 403 });
  const { section } = await params;
  if (section !== "today" && section !== "overview" && section !== "fitness")
    return new Response(null, { status: 404 });
  const today = section === "today";
  const path = today ? "workouts/today" : `intervals/${section}`;
  try {
    const response = await fetch(`http://127.0.0.1:3001/api/${path}`, {
      method: today ? "POST" : "GET",
      headers: { "X-Forma-Action": "refresh" },
      signal: AbortSignal.timeout(today ? 22000 : 10000),
      cache: "no-store",
    });
    if (response.ok) {
      const body: unknown = await response.json();
      const connection = connectionSchema.parse(body);
      const schema = today
        ? intervalsSnapshotSchema
        : section === "overview"
          ? overviewSchema
          : fitnessSchema;
      const data =
        connection.status === "connected" ? { ...connection, ...schema.parse(body) } : connection;
      return Response.json(data, { headers: { "Cache-Control": "no-store" } });
    }
  } catch {
    // Keep provider responses and local configuration on the server.
  }
  return new Response(null, { status: 503 });
}
