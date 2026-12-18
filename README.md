# Prism Studio

Your private AI creative studio. Built for one user: **you**. Local UI,
open-weight models, no publishing, no accounts, no telemetry.

## What works today

| Feature | Model | Where it runs |
|---|---|---|
| Text → Image | SDXL Base 1.0 | Free cloud GPU (Kaggle T4) via `engine/` notebook |
| Text → Video (short clips) | LTX-Video 2B v0.9 | Same |

Everything you generate lands in `library/` on your own disk.

## Run it

```powershell
npm install
npm run dev
```

Open http://localhost:3000.

First run:
1. **Settings** (top right) — you'll see "Engine offline".
2. Set up the engine once: see `engine/README.md` (upload one notebook to Kaggle, run it, copy the URL back here).
3. Generate.

## Roadmap hooks already in the codebase

- **Face tools (ReActor / InstantID)** and **character consistency** — the
  engine layer is ComfyUI, so adding those means a new notebook cell + one more
  workflow in `src/lib/workflows.ts`. Planned next.
- **Local GPU mode** — when a real GPU lands in the PC, `Settings → Engine URL`
  → `http://127.0.0.1:8188` and ComfyUI runs on Windows. Nothing else changes.

## Project layout

```
app/           UI (Next.js 15, Tailwind v4, dark theme)
app/api/       Local server: engine config, generation, progress, library
src/lib/       Engine client + ComfyUI workflow builders
components/    React panels (Image, Video, Library, Settings)
data/          engine.json (your saved engine URL)
library/       your generated media
engine/        Kaggle notebook that runs ComfyUI + tunnel on a free GPU
```
