import { readEngineConfig } from "@/src/lib/engine";
import { queuePrompt, defaultCheckpoint } from "@/src/lib/comfy";
import { buildVideoWorkflow, type VideoParams } from "@/src/lib/workflows";

export const dynamic = "force-dynamic";

const SIZES: Record<string, { w: number; h: number }> = {
  small: { w: 512, h: 320 },
  medium: { w: 640, h: 384 },
  large: { w: 768, h: 512 },
  square: { w: 512, h: 512 },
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
    | (Partial<Omit<VideoParams, "seed" | "checkpoint" | "width" | "height">> & {
        size?: string;
        seed?: number | string;
      })
    | null;
  if (!body?.prompt?.trim()) {
    return Response.json({ error: "A prompt is required." }, { status: 400 });
  }

  const size = SIZES[body.size ?? "small"] ?? SIZES.small;
  // LTX needs 8n + 1 frames. Snap whatever was sent to that grid.
  const length = Math.min(Math.max(Math.round((Number(body.length) || 97)), 9), 257);
  const snapped = Math.max(9, Math.floor((length - 1) / 8) * 8 + 1);
  const fps = Math.min(Math.max(Number(body.fps) || 25, 8), 30);
  const steps = Math.min(Math.max(Number(body.steps) || 20, 4), 40);
  const cfg = Math.min(Math.max(Number(body.cfg) || 3, 1), 8);
  const seed = body.seed === "" || body.seed === undefined || body.seed === null
    ? Math.floor(Math.random() * 2 ** 31)
    : Math.floor(Number(body.seed)) || 0;

  const workflow = buildVideoWorkflow({
    prompt: body.prompt.trim(),
    negative: (body.negative ?? "").trim() || "worst quality, blurry, jittery",
    width: size.w,
    height: size.h,
    length: snapped,
    fps,
    steps,
    cfg,
    seed,
    checkpoint: defaultCheckpoint("video"),
  });

  try {
    const promptId = await queuePrompt(config.url, workflow);
    return Response.json({ promptId, seed, length: snapped });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Failed to queue job." },
      { status: 502 }
    );
  }
}
