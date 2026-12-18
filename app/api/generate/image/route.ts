import { readEngineConfig } from "@/src/lib/engine";
import { queuePrompt, defaultCheckpoint } from "@/src/lib/comfy";
import { buildImageWorkflow, type ImageParams } from "@/src/lib/workflows";

export const dynamic = "force-dynamic";

const SIZES: Record<string, { w: number; h: number }> = {
  square: { w: 1024, h: 1024 },
  landscape: { w: 1216, h: 704 },
  portrait: { w: 704, h: 1216 },
  wide: { w: 1152, h: 896 },
  tall: { w: 896, h: 1152 },
};

export async function POST(request: Request) {
  const config = await readEngineConfig();
  if (!config) {
    return Response.json(
      { error: "Engine not connected. Open Settings and paste the engine URL." },
      { status: 409 }
    );
  }

  const body = (await request.json().catch(() => null)) as
    | (Partial<Omit<ImageParams, "seed" | "checkpoint" | "width" | "height">> & {
        size?: string;
        seed?: number | string;
      })
    | null;
  if (!body?.prompt?.trim()) {
    return Response.json({ error: "A prompt is required." }, { status: 400 });
  }

  const size = SIZES[body.size ?? "square"] ?? SIZES.square;
  const steps = Math.min(Math.max(Number(body.steps) || 25, 8), 60);
  const cfg = Math.min(Math.max(Number(body.cfg) || 7, 1), 15);
  const seed = body.seed === "" || body.seed === undefined || body.seed === null
    ? Math.floor(Math.random() * 2 ** 31)
    : Math.floor(Number(body.seed)) || 0;

  const workflow = buildImageWorkflow({
    prompt: body.prompt.trim(),
    negative: (body.negative ?? "").trim(),
    width: size.w,
    height: size.h,
    steps,
    cfg,
    seed,
    checkpoint: defaultCheckpoint("image"),
  });

  try {
    const promptId = await queuePrompt(config.url, workflow);
    return Response.json({ promptId, seed });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to queue job." },
      { status: 502 }
    );
  }
}
