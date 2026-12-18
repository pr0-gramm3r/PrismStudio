import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { LIBRARY_DIR, readEngineConfig } from "./engine";

const CFG: Record<string, { default: string }> = {
  image: { default: "sd_xl_base_1.0.safetensors" },
  video: { default: "ltx-video-2b-v0.9.safetensors" },
};
export const defaultCheckpoint = (kind: "image" | "video") => CFG[kind].default;

export function normalizeEngineUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const url = raw.trim().replace(/\/+$/, "");
  if (!/^https?:\/\/.+/.test(url)) return null;
  return url;
}

/** Queue an API-format workflow on the engine. Returns ComfyUI prompt_id. */
export async function queuePrompt(
  engineUrl: string,
  workflow: Record<string, unknown>
): Promise<string> {
  const res = await fetch(`${engineUrl}/prompt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt: workflow, client_id: "prism-studio" }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Engine refused the job (${res.status}). ${body.slice(0, 300)}`);
  }
  const data = (await res.json()) as { prompt_id?: string };
  if (!data.prompt_id) throw new Error("Engine did not return a prompt_id.");
  return data.prompt_id;
}

type OutputFile = { filename: string; subfolder: string; type: string };

type HistoryEntry = {
  status?: { status_str?: string; messages?: unknown[] };
  outputs?: Record<string, Record<string, OutputFile[]>>;
};

/** Look up one prompt in ComfyUI history. */
export async function getHistory(
  engineUrl: string,
  promptId: string
): Promise<HistoryEntry | null> {
  try {
    const res = await fetch(`${engineUrl}/history/${promptId}`, {
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, HistoryEntry>;
    const entry = data[promptId];
    return entry ?? null;
  } catch {
    return null;
  }
}

function collectOutputFiles(entry: HistoryEntry): OutputFile[] {
  const files: OutputFile[] = [];
  for (const nodeOutput of Object.values(entry.outputs ?? {})) {
    for (const key of ["images", "animated", "videos", "gifs"]) {
      const arr = (nodeOutput as Record<string, OutputFile[]>)[key];
      if (Array.isArray(arr)) files.push(...arr);
    }
  }
  return files;
}

/** Download a produced file from ComfyUI /view into the local library. */
export async function saveOutputLocally(
  engineUrl: string,
  file: OutputFile,
  prefix: "img" | "vid",
  promptId: string
): Promise<{ name: string }> {
  const params = new URLSearchParams({
    filename: file.filename,
    subfolder: file.subfolder ?? "",
    type: file.type ?? "output",
  });
  const res = await fetch(`${engineUrl}/view?${params.toString()}`, {
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Failed to download ${file.filename} (${res.status}).`);
  const buf = Buffer.from(await res.arrayBuffer());

  await fs.mkdir(LIBRARY_DIR, { recursive: true });
  const ext = path.extname(file.filename) || (prefix === "vid" ? ".webp" : ".png");
  const name = `${prefix}_${new Date().toISOString().replace(/[:.]/g, "-")}_${promptId.slice(0, 8)}${ext}`;
  await fs.writeFile(path.join(LIBRARY_DIR, name), buf);
  return { name };
}

/** Full poll cycle: fetch history, and if finished, persist all outputs. */
export async function pollAndPersist(
  engineUrl: string,
  promptId: string,
  kind: "img" | "vid"
): Promise<
  | { status: "pending" }
  | { status: "error"; error: string }
  | { status: "done"; files: string[] }
> {
  const entry = await getHistory(engineUrl, promptId);
  if (!entry) return { status: "pending" };

  const statusStr = entry.status?.status_str;
  if (statusStr === "error") {
    const detail =
      entry.status?.messages
        ?.map((m) => (Array.isArray(m) ? String(m[m.length - 1]) : String(m)))
        .join(" · ")
        .slice(0, 400) || "Unknown engine error.";
    return { status: "error", error: detail };
  }
  if (statusStr === "success") {
    const files: string[] = [];
    for (const f of collectOutputFiles(entry)) {
      try {
        const saved = await saveOutputLocally(engineUrl, f, kind, promptId);
        files.push(saved.name);
      } catch {
        /* keep going; partial results are still shown */
      }
    }
    return files.length
      ? { status: "done", files }
      : { status: "pending" };
  }
  return { status: "pending" };
}

/** Safe filename check: only allow chars we generate, no traversal. */
export function isSafeLibraryName(name: string): boolean {
  return /^[A-Za-z0-9._-]+$/.test(name) && !name.includes("..");
}

export async function listLibrary(): Promise<
  Array<{ name: string; kind: string; bytes: number; modified: string }>
> {
  try {
    const entries = await fs.readdir(LIBRARY_DIR, { withFileTypes: true });
    const files: Array<{ name: string; kind: string; bytes: number; modified: string; m: number }> = [];
    for (const e of entries) {
      if (!e.isFile() || !isSafeLibraryName(e.name)) continue;
      const stat = await fs.stat(path.join(LIBRARY_DIR, e.name));
      files.push({
        name: e.name,
        kind: e.name.startsWith("vid") ? "video" : "image",
        bytes: stat.size,
        modified: stat.mtime.toISOString(),
        m: stat.mtimeMs,
      });
    }
    return files
      .sort((a, b) => b.m - a.m)
      .map(({ name, kind, bytes, modified }) => ({ name, kind, bytes, modified }));
  } catch {
    return [];
  }
}

export async function removeFromLibrary(name: string): Promise<void> {
  if (!isSafeLibraryName(name)) throw new Error("Bad file name.");
  await fs.unlink(path.join(LIBRARY_DIR, name)).catch(() => {});
}

export async function readLibraryFile(
  name: string
): Promise<Buffer | null> {
  if (!isSafeLibraryName(name)) return null;
  return fs.readFile(path.join(LIBRARY_DIR, name)).catch(() => null);
}

export const mimeFor = (name: string): string => {
  const ext = path.extname(name).toLowerCase();
  return (
    { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif" }[
      ext
    ] ?? "application/octet-stream"
  );
};

export const idFor = (kind: string) => `${kind}-${crypto.randomUUID()}`;
