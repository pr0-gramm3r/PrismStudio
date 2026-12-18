"use client";

import { useState } from "react";
import { Clapperboard, Loader2, Download, Film } from "lucide-react";
import { useGenerate, fmtElapsed } from "./useGenerate";

// LTX needs frame counts of 8n + 1. Seconds ≈ frames / fps.
const LENGTHS = [
  { frames: 49, label: "~2s · 49 frames (fastest test)" },
  { frames: 97, label: "~4s · 97 frames (recommended)" },
  { frames: 129, label: "~5s · 129 frames" },
  { frames: 193, label: "~8s · 193 frames (slow)" },
];

const SIZES = [
  { id: "small", label: "512×320 · fastest" },
  { id: "medium", label: "640×384 · balanced" },
  { id: "square", label: "512×512 · square" },
  { id: "large", label: "768×512 · detailed (slow)" },
];

export function VideoStudio({
  engineOnline,
  onLibraryChange,
}: {
  engineOnline: boolean;
  onLibraryChange: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [negative, setNegative] = useState("worst quality, blurry, jittery, distorted");
  const [size, setSize] = useState("small");
  const [length, setLength] = useState(97);
  const [steps, setSteps] = useState(20);
  const [cfg, setCfg] = useState(3);
  const [seed, setSeed] = useState("");

  const { busy, elapsed, error, files, run, reset } = useGenerate("vid", onLibraryChange);

  const disabled = busy || !engineOnline || !prompt.trim();

  return (
    <div className="grid gap-5 lg:grid-cols-[420px_1fr] xl:grid-cols-[480px_1fr]">
      <div className="card animate-rise p-5 space-y-4 h-fit">
        <div>
          <label htmlFor="vid-prompt" className="label">Scene prompt</label>
          <textarea
            id="vid-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Describe the motion: camera moves, subject, lighting…"
            className="field resize-none leading-relaxed"
          />
          <p className="mt-2 text-[11px] text-zinc-500">Motion details make the clip — &#34;slow camera push-in, drifting clouds&#34; beats &#34;a landscape&#34;.</p>
        </div>

        <div>
          <label htmlFor="vid-negative" className="label">Avoid (negative)</label>
          <input id="vid-negative" value={negative} onChange={(e) => setNegative(e.target.value)} className="field text-xs" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="vid-size" className="label">Frame size</label>
            <select id="vid-size" value={size} onChange={(e) => setSize(e.target.value)} className="field cursor-pointer [color-scheme:dark]">
              {SIZES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="vid-length" className="label">Duration</label>
            <select
              id="vid-length"
              value={length}
              onChange={(e) => {
                setLength(Number(e.target.value));
                if (busy) reset();
              }}
              className="field cursor-pointer [color-scheme:dark]"
            >
              {LENGTHS.map((l) => (
                <option key={l.frames} value={l.frames}>{l.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="vid-steps">Steps · <span className="font-mono">{steps}</span></label>
            <input id="vid-steps" type="range" min={6} max={36} value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="w-full mt-2.5 cursor-pointer" />
          </div>
          <div>
            <label htmlFor="vid-cfg">Guidance · <span className="font-mono">{cfg.toFixed(1)}</span></label>
            <input id="vid-cfg" type="range" min={1} max={6} step={0.5} value={cfg} onChange={(e) => setCfg(Number(e.target.value))} className="w-full mt-2.5 cursor-pointer" />
          </div>
        </div>

        <div>
          <label htmlFor="vid-seed" className="label">Seed</label>
          <input
            id="vid-seed"
            value={seed}
            inputMode="numeric"
            placeholder="random"
            onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ""))}
            className="field field-mono text-xs"
          />
        </div>

        <button onClick={() => run({ prompt, negative, size, length, fps: 25, steps, cfg, seed: seed === "" ? undefined : Number(seed) })} disabled={disabled} className="btn-primary w-full">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Rendering… <span className="font-mono text-indigo-200">{fmtElapsed(elapsed)}</span>
            </>
          ) : engineOnline ? (
            <>
              <Clapperboard className="h-4 w-4" /> Render clip
            </>
          ) : (
            "Engine offline — configure first"
          )}
        </button>

        <p className="text-xs text-zinc-500 leading-relaxed">
          Video is the heavy one: on the free T4 expect <strong className="text-zinc-300">1-4 min</strong> for a first clip
          (model load) and <strong className="text-zinc-300">30-90s</strong> after that.
        </p>
      </div>

      <div className="card animate-rise p-5 flex flex-col">
        <div className="min-h-[300px] lg:min-h-0 lg:flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#232331] bg-[#0b0b12] p-3">
          {files && files.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 w-full max-h-[70vh] overflow-auto">
              {files.map((f) => (
                <div key={f} className="group relative animate-rise">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/library/file?name=${f}`}
                    alt="Generated clip preview"
                    className="w-full rounded-xl border border-[#232331]"
                  />
                  <a
                    href={`/api/library/file?name=${f}`}
                    download={f}
                    className="absolute bottom-2 right-2 rounded-lg bg-black/60 p-2 text-zinc-200 transition hover:text-white cursor-pointer"
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              ))}
              <p className="text-[11px] text-zinc-500">Clips save as animated WEBP — drop one into any modern player or convert to MP4 later.</p>
            </div>
          ) : busy ? (
            <div className="text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mx-auto" />
              <p className="text-sm text-zinc-500">Rendering frames… LTX-Video is fun but not instant.</p>
            </div>
          ) : (
            <div className="text-center px-6 space-y-2">
              <Film className="h-8 w-8 text-zinc-700 mx-auto" />
              <p className="text-sm font-semibold text-zinc-400">No clips yet</p>
              <p className="text-xs text-zinc-600">Your renders land here and in the Library when done.</p>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3 text-xs leading-relaxed text-rose-300">
            <div className="font-bold mb-1">Engine said:</div>
            <div className="break-words">{error}</div>
          </div>
        )}
      </div>
    </div>
  );
}
