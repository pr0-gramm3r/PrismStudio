import { readEngineConfig, writeEngineConfig, pingEngine } from "@/src/lib/engine";
import { normalizeEngineUrl } from "@/src/lib/comfy";

export const dynamic = "force-dynamic";

/** GET: current engine status (URL + online + GPU name). */
export async function GET() {
  const config = await readEngineConfig();
  if (!config) return Response.json({ url: null, online: false, gpu: null });
  const ping = await pingEngine(config.url);
  return Response.json({
    url: config.url,
    online: ping.online,
    gpu: ping.gpu ?? null,
  });
}

/** POST: save the engine URL (the trycloudflare.com URL from the notebook). */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { url?: string } | null;
  const url = normalizeEngineUrl(body?.url);
  if (!url) {
    return Response.json(
      { error: "Provide a full engine URL, starting with http:// or https://" },
      { status: 400 }
    );
  }
  await writeEngineConfig(url);
  const ping = await pingEngine(url);
  return Response.json({
    url,
    online: ping.online,
    gpu: ping.gpu ?? null,
    pingError: ping.error ?? null,
  });
}
