"use client";

import { useState } from "react";
import { Sparkles, Loader2, Image as ImageIcon, Download, Shuffle, Ban } from "lucide-react";
import { useGenerate, fmtElapsed } from "./useGenerate";

const SIZES = [
  { id: "square", label: "1:1 Square · 1024×1024" },
  { id: "landscape", label: "16:9 Landscape · 1216×704" },
  { id: "wide", label: "3:2 Wide · 1152×896" },
  { id: "portrait", label: "9:16 Portrait · 704×1216" },
  { id: "tall", label: "3:4 Tall · 896×1152" },
];

const IDEAS = [
  "cinematic portrait of a fox wearing a scholar's robe, warm rim light, shallow depth of field",
  "brutalist library carved into a cliff, golden hour, volumetric fog, 35mm film",
  "neon-drenched rainy Tokyo alley reflected in a puddle, cyberpunk, ultra detailed",
  "miniature diorama of a hillside village, tilt-shift, soft morning mist",
];

export function ImageStudio({
  engineOnline,
  onLibraryChange,
}: {
  engineOnline: boolean;
  onLibraryChange: () => void;
}) {
  const [prompt, setPrompt] = useState("");
  const [negative, setNegative] = useState("blurry, low quality, distorted, watermark, text");
  const [size, setSize] = useState("square");
  const [steps, setSteps] = useState(25);
  const [cfg, setCfg] = useState(7);
  const [seed, setSeed] = useState("");

  const { busy, elapsed, error, files, run, setError } = useGenerate("img", onLibraryChange);

  const disabled = busy || !engineOnline || !prompt.trim();

  const generate = () => {
    run({ prompt, negative, size, steps, cfg, seed: seed === "" ? undefined : Number(seed) });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[420px_1fr] xl:grid-cols-[480px_1fr]">
      {/* Controls */}
      <div className="card animate-rise p-5 space-y-4 h-fit">
        <div>
          <label htmlFor="img-prompt" className="label">Prompt</label>
          <textarea
            id="img-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Describe the image you want…"
            className="field resize-none leading-relaxed"
          />
          <button
            onClick={() => setPrompt(IDEAS[Math.floor(Math.random() * IDEAS.length)])}
            className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300 hover:text-indigo-200 cursor-pointer"
          >
            <Sparkles className="h-3 w-3" aria-hidden="true" /> Surprise me
          </button>
        </div>

        <div>
          <label htmlFor="img-negative" className="label flex items-center gap-1.5">
            <Ban className="h-3 w-3" aria-hidden="true" /> Avoid (negative)
          </label>
          <input
            id="img-negative"
            value={negative}
            onChange={(e) => setNegative(e.target.value)}
            className="field text-xs"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="img-size" className="label">Format</label>
            <select id="img-size" value={size} onChange={(e) => setSize(e.target.value)} className="field cursor-pointer [color-scheme:dark]">
              {SIZES.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="img-steps" className="label">Steps · <span className="font-mono">{steps}</span></label>
            <input id="img-steps" type="range" min={8} max={50} value={steps} onChange={(e) => setSteps(Number(e.target.value))} className="w-full mt-2.5 cursor-pointer" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="img-cfg">How strict · <span className="font-mono">{cfg.toFixed(1)}</span></label>
            <input id="img-cfg" type="range" min={1} max={14} value={cfg} onChange={(e) => setCfg(Number(e.target.value))} className="w-full mt-2.5 cursor-pointer" />
          </div>
          <div>
            <label htmlFor="img-seed" className="label">Seed</label>
            <div className="relative">
              <input
                id="img-seed"
                value={seed}
                inputMode="numeric"
                placeholder="random"
                onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ""))}
                className="field field-mono pr-9 text-xs"
              />
              <button
                onClick={() => setSeed(String(Math.floor(Math.random() * 2147483647)))}
                title="Roll a random seed"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-indigo-300 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <button onClick={generate} disabled={disabled} className="btn-primary w-full">
          {busy ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" /> Generating… <span className="font-mono text-indigo-200">{fmtElapsed(elapsed)}</span>
            </>
          ) : engineOnline ? (
            <>
              <ImageIcon className="h-4 w-4" /> Generate image
            </>
          ) : (
            "Engine offline — configure first"
          )}
        </button>

        {!engineOnline && (
          <p className="text-xs text-zinc-500 leading-relaxed">
            Connect the engine in Settings → run the Kaggle notebook (in <code className="font-mono text-indigo-300">engine/</code>) and paste its URL.
          </p>
        )}
      </div>

      {/* Result */}
      <div className="card animate-rise p-5 flex flex-col">
        <div className="min-h-[300px] lg:min-h-0 lg:flex-1 flex items-center justify-center rounded-xl border border-dashed border-[#232331] bg-[#0b0b12] p-3">
          {files && files.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-h-[70vh] overflow-auto">
              {files.map((f) => (
                <div key={f} className="group relative animate-rise">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/library/file?name=${f}`}
                    alt="Generated result"
                    className="w-full rounded-xl border border-[#232331] animate-rise"
                  />
                  <a
                    href={`/api/library/file?name=${f}`}
                    download={f}
                    className="absolute bottom-2 right-2 rounded-lg bg-black/60 p-2 text-zinc-200 opacity-0 transition group-hover:opacity-100 hover:text-white cursor-pointer"
                    title="Download"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                </div>
              ))}
            </div>
          ) : busy ? (
            <div className="text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-400 mx-auto" />
              <p className="text-sm text-zinc-500">Diffusing… first load after a cold session includes model setup.</p>
            </div>
          ) : (
            <div className="text-center px-6 space-y-2">
              <ImageIcon className="h-8 w-8 text-zinc-700 mx-auto" />
              <p className="text-sm font-semibold text-zinc-400">Nothing generated yet</p>
              <p className="text-xs text-zinc-600">Write a prompt and hit Generate. Anything you make is saved to the Library automatically.</p>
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
