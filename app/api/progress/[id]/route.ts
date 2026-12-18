import { readEngineConfig } from "@/src/lib/engine";
import { pollAndPersist } from "@/src/lib/comfy";

export const dynamic = "force-dynamic";

/**
 * GET /api/progress/{promptId}?kind=img|vid
 * Polls one job on the engine; persists outputs to the library once finished.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!/^[a-f0-9-]{10,40}$/i.test(id)) {
    return Response.json({ error: "Bad job id." }, { status: 400 });
  }
  const kind = new URL(request.url).searchParams.get("kind") === "vid" ? "vid" : "img";

  const config = await readEngineConfig();
  if (!config) {
    return Response.json({ error: "Engine not connected." }, { status: 409 });
  }

  try {
    const result = await pollAndPersist(config.url, id, kind);
    return Response.json(result);
  } catch (err) {
    return Response.json(
      { status: "error", error: err instanceof Error ? err.message : "Poll failed." },
      { status: 502 }
    );
  }
}
