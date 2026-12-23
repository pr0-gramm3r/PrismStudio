"use client";

import { useEffect, useState } from "react";
import { X, Link2, Cpu, CheckCircle2, AlertTriangle } from "lucide-react";

export function SettingsModal({
  open,
  initialUrl,
  onClose,
  onSaved,
}: {
  open: boolean;
  initialUrl: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [url, setUrl] = useState(initialUrl ?? "");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<
    { ok: true; url: string; gpu: string | null } | { ok: false; message: string } | null
  >(null);

  useEffect(() => {
    if (open) {
      setUrl(initialUrl ?? "");
      setResult(null);
    }
  }, [open, initialUrl]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const save = async () => {
    setSaving(true);
    setResult(null);
    try {
      const res = await fetch("/api/engine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as {
        error?: string;
        url?: string;
        online?: boolean;
        gpu?: string | null;
        pingError?: string | null;
      };
      if (!res.ok || data.error) {
        setResult({ ok: false, message: data.error ?? `Engine returned ${res.status}.` });
      } else if (!data.online) {
        setResult({
          ok: false,
          message:
            data.pingError ??
            "Saved, but the engine is not answering. Check the Kaggle notebook is running and the tunnel URL is fresh.",
        });
      } else {
        setResult({ ok: true, url: data.url ?? "", gpu: data.gpu ?? null });
        onSaved();
      }
    } catch {
      setResult({ ok: false, message: "Could not reach the local API. Is the dev server running?" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 cursor-default"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        onClick={(e) => e.stopPropagation()}
        className="card animate-rise w-full max-w-lg p-6"
      >
        <div className="flex items-center justify-between border-b border-[#232331] pb-4">
          <h2 id="settings-title" className="text-lg font-bold tracking-tight text-zinc-100">
            Engine settings
          </h2>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-zinc-500 transition hover:bg-[#1b1b25] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="engine-url" className="label flex items-center gap-2">
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> Engine URL
            </label>
            <input
              id="engine-url"
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxx.trycloudflare.com"
              spellCheck={false}
              className={`field field-mono text-xs ${url ? "" : "font-mono"}`}
            />
            <p className="mt-2 text-xs leading-relaxed text-zinc-500">
              Paste the <code className="font-mono text-indigo-300">ENGINE_URL: https://…</code> line printed by
              the <span className="font-semibold text-zinc-300">engine/</span> Kaggle notebook. The tunnel changes
              every session — replace it whenever you restart the notebook.
            </p>
          </div>

          {result && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs leading-relaxed ${
                result.ok
                  ? "border-emerald-500/30 bg-emerald-500/5 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/5 text-amber-300"
              }`}
            >
              {result.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>
                {result.ok ? (
                  <>
                    Connected. Detected GPU:{" "}
                    <strong className="font-mono">{result.gpu ?? "unknown"}</strong>
                  </>
                ) : (
                  result.message
                )}
              </span>
            </div>
          )}

          <div className="flex items-start gap-2.5 rounded-xl border border-[#232331] bg-[#0b0b12] p-3 text-xs text-zinc-400 leading-relaxed">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" aria-hidden="true" />
            <span>
              Kaggle free tier: pick accelerator <strong className="text-zinc-200">GPU T4 x2</strong>, run all
              cells, copy the printed URL here. ~30 GPU-hours/week. Sessions last up to ~9-12h.
            </span>
          </div>

          <button onClick={save} disabled={saving || !url.trim()} className="btn-primary w-full">
            {saving ? "Testing connection…" : "Save & test connection"}
          </button>
        </div>
      </div>
    </div>
  );
}
