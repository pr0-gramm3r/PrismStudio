# Engine — the GPU room

This folder holds the Kaggle notebook that runs ComfyUI on free cloud GPUs
(T4 x2, ~30 GPU-hours/week). Prism Studio on your PC talks to it through a
private Cloudflare quick tunnel.

## Setup (one time, ~5 minutes)

1. Go to [kaggle.com](https://www.kaggle.com) → **Code → New Notebook**
2. **File → Import Notebook** → choose `prism-engine-kaggle.ipynb` from this folder
3. Right sidebar **Settings**:
   - *Accelerator*: **GPU T4 x2**
   - *Internet*: **On** (needs a verified account — free)
4. **Run All**. First run: ~5–10 min (installs ComfyUI + downloads models).
5. Copy the `ENGINE_URL: https://…trycloudflare.com` line it prints at the end.
6. In Prism Studio: **Settings → Engine URL** → paste → *Save & test*.

## Every session after that

Same five steps but models download faster (~2–4 min). The URL is new each
session — always paste the fresh one into Prism.

A session can run up to ~9–12 hours; **close/stop it when done** to not burn
your weekly 30 GPU-hours.

## If something breaks

| Symptom | Fix |
|---|---|
| "NO GPU DETECTED" | Settings → Accelerator → GPU T4 x2, then rerun |
| Download fails | Kaggle Internet off, or HF hiccup — rerun that cell |
| Tunnel attempt fails | Rerun cell 5; Cloudflare quick tunnels occasionally rate-limit |
| Prism says "Engine not connected" | The notebook session probably ended — run it again |

## What it runs

- **Images** — SDXL Base 1.0 (Stability AI, open weights) → `sd_xl_base_1.0.safetensors`
- **Video** — LTX-Video 2B v0.9 (Lightricks, open weights) → `ltx-video-2b-v0.9.safetensors`

Both are free, open models served through ComfyUI. One day, when a local GPU
(used RTX 3060 12GB is the sweet spot) lands in your PC, ComfyUI runs
locally instead — and Prism points to `localhost:8188`. Same app, no cloud.
