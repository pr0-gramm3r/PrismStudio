import fs from "fs/promises";
import path from "path";

/** Root of the project on disk. */
export const ROOT = process.cwd();
/** engine.json lives in data/, generated media lands in library/. */
export const ENGINE_CONFIG_PATH = path.join(ROOT, "data", "engine.json");
export const LIBRARY_DIR = path.join(ROOT, "library");

export type EngineConfig = { url: string };

export async function readEngineConfig(): Promise<EngineConfig | null> {
  try {
    const raw = await fs.readFile(ENGINE_CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw) as { url?: string };
    if (!parsed.url) return null;
    return { url: parsed.url.replace(/\/+$/, "") };
  } catch {
    return null;
  }
}

export async function writeEngineConfig(url: string): Promise<void> {
  await fs.mkdir(path.dirname(ENGINE_CONFIG_PATH), { recursive: true });
  await fs.writeFile(
    ENGINE_CONFIG_PATH,
    JSON.stringify({ url: url.replace(/\/+$/, "") }, null, 2)
  );
}

/** Quick reachability probe against ComfyUI's system stats endpoint. */
export async function pingEngine(
  url: string,
  timeoutMs = 8000
): Promise<{ online: boolean; gpu?: string; error?: string }> {
  try {
    const res = await fetch(`${url}/system_stats`, {
      signal: AbortSignal.timeout(timeoutMs),
      cache: "no-store",
    });
    if (!res.ok) {
      return { online: false, error: `Engine returned HTTP ${res.status}.` };
    }
    const stats = (await res.json()) as {
      devices?: Array<{ name?: string }>;
    };
    const gpu = stats.devices?.[0]?.name;
    return { online: true, gpu: gpu?.replace(/\s+/g, " ") || undefined };
  } catch (err) {
    const cause = (err as { cause?: { code?: string } } | null)?.cause;
    const code = cause?.code ?? (err as { name?: string } | null)?.name;
    if (code === "ENOTFOUND") {
      return {
        online: false,
        error: "DNS lookup failed for this tunnel URL — it may have expired or not propagated yet.",
      };
    }
    if (code === "TimeoutError" || code === "AbortError") {
      return { online: false, error: `Timed out after ${timeoutMs / 1000}s waiting for the engine.` };
    }
    return {
      online: false,
      error: err instanceof Error ? err.message : "Could not reach the engine.",
    };
  }
}
