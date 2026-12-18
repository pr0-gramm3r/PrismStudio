# Prism Studio — Full Setup & Usage Guide

Your private AI creative studio. One-time setup takes ~15 minutes.
After that, every session is: **run notebook → paste URL → generate.**

---

## Part 0 — What you have & what it needs

| Thing | Status |
|---|---|
| App location | `C:\Users\Kumar Ayush\Desktop\PrismStudio` |
| Dependencies | ✅ already installed by me (`npm install` done) |
| Node.js | ✅ v24 on your machine |
| Kaggle account | ❌ you create it (free, takes 2 min, needs phone verification for internet access) |
| Monthly cost | **₹0** |
| Your PC's GPU | GT 730 — not used at all (too old for AI). The heavy work runs on Kaggle's free GPU from your browser. |

---

## Part 1 — Run the Studio on your PC

Open **PowerShell** and run:

```powershell
cd "C:\Users\Kumar Ayush\Desktop\PrismStudio"
npm run dev
```

Then open **http://localhost:3000** in your browser.

You will see the Studio with **"Engine offline"** in the top-right.
That's normal — the engine isn't connected yet. Follow Part 2.

> To stop the studio anytime: press `Ctrl + C` in the PowerShell window.

---

## Part 2 — One-time engine setup (the GPU room)

The engine is a **Kaggle notebook** that lives at
`PrismStudio\engine\prism-engine-kaggle.ipynb`.

### Step-by-step

1. Go to **[kaggle.com](https://www.kaggle.com)** → sign in (or create an account).
   - If new: verify your phone once — Kaggle needs this to allow notebook Internet access.
2. Top-left menu → **Code** → **New Notebook**.
3. In the new notebook: **File → Import Notebook** →
   browse to `C:\Users\Kumar Ayush\Desktop\PrismStudio\engine\` → pick `prism-engine-kaggle.ipynb`.
4. In the **Settings** panel (right sidebar of the notebook):
   - **Accelerator** → choose **GPU T4 x2**
   - **Internet** → toggle **On**
5. Click **Run All** (button above the notebook, or `Run → Run all`).
6. First run takes **5–10 minutes**. It:
   - checks your GPU,
   - installs ComfyUI,
   - downloads open models (SDXL for images, LTX-Video 2B for video),
   - starts the engine,
   - prints a **tunnel URL** at the bottom, like:

   ```
   ============================================================
   ENGINE_URL: https://xxxx-yyyy-zzzz.trycloudflare.com
   ============================================================
   ```

7. **Copy that URL** (the whole `https://…` part).

### Connect it to the Studio

8. Go back to the Studio tab (localhost:3000).
9. Click the **engine badge** (top-right) or the ⚙️ gear → **Settings**.
10. Paste the `https://…trycloudflare.com` URL.
11. Click **Save & test connection**.
    - Green message + GPU name → 🎉 connected.
    - Amber message → engine not answering; see Troubleshooting below.

---

## Part 3 — Make images

1. Studio tab: **Image**.
2. Write a **prompt** — be descriptive:
   > *"cinematic portrait of an old fisherman, warm rim light, shallow depth of field"*
3. Optional: edit the **Avoid** box (things you don't want, e.g. `blurry, text`).
4. **Format** → pick aspect (square / landscape / portrait…).
5. Tools you can leave alone at first:
   - **Steps** slider (default 25) — more steps = more detail, slower.
   - **How strict** (CFG, default 7) — how much it obeys your words vs. goes creative.
6. **Seed** — same seed + same prompt = same image. Leave blank for random, or lock one to iterate on variations.
7. Hit **Generate image**. First image of a session is slower (model warms up ~1-2 min), then ~8–20 seconds each.
8. Result appears on the right with a hover **⬇ download** button.

**Prompt tips that actually help:** mention *lighting* ("golden hour", "neon"), *lens* ("35mm", "macro"), *mood* ("moody", "pastel"). Order matters — first words get the most weight.

---

## Part 4 — Make videos

1. Studio tab: **Video**.
2. Describe **motion**, not just a scene:
   > ❌ "a mountain landscape"
   > ✅ "aerial shot over a mountain landscape, slow push-in, clouds drifting past, golden hour"
3. **Frame size** — start with *512×320 fastest* until you're happy with prompt results, then step up.
4. **Duration** — `~4s · 97 frames` is the good default. `~8s` is heavy (only when you need it).
5. **Steps** 20 / **Guidance** 3 — good defaults, leave them.
6. **Render clip** → expect a few minutes (see timing table below).
7. Clip previews right in the browser, downloadable.

**Timing expectations on the free T4 GPU:**

| Job | First in session | Afterwards |
|---|---|---|
| Image 1024×1024 | ~1–2 min | ~8–20 sec |
| Video 49 frames | ~3–5 min | ~60–120 sec |
| Video 97 frames | ~3–5 min | ~90–180 sec |
| Video 193 frames | — | 4–8 min |

---

## Part 5 — Your Library

- Studio tab: **Library** — everything you ever generated, newest first.
- Files also live on disk: `PrismStudio\library\` — open the folder anytime, copy, back up.
- Hover a card → **⬇ download** or **🗑 delete**.
- Images save as `.png`, clips as animated `.webp` (plays in Chrome/Edge/Firefox; open in any converter if you need `.mp4`).

---

## Part 6 — Every-session routine (45 seconds)

The tunnel URL **changes every time** you start a fresh Kaggle session:

1. `npm run dev` in PowerShell → localhost:3000
2. Kaggle → open **your notebook** (it's saved in your Kaggle profile under Code) → **Run All**
3. Wait for `ENGINE_URL: …` → copy
4. Studio → Settings → paste fresh URL → Save & test
5. Generate
6. When done creating: **stop the Kaggle session** (Session Options → Stop Session / close after saving nothing important — models re-download but your settings don't)

> **Why stop it?** Kaggle free tier = ~30 GPU-hours per week. An idle session still burns hours. Stop it when you're done.

---

## Troubleshooting

| Symptom | Cause → Fix |
|---|---|
| Studio shows "Engine offline" | Notebook not running, or session died → run the notebook again, paste the fresh URL |
| "Saved, but the engine is not answering" in Settings | You pasted an old tunnel URL → get the new one from a fresh notebook run |
| "NO GPU DETECTED" in notebook | Settings → Accelerator was never set → choose GPU T4 x2, then **Run All** again |
| Download cell errors in notebook | Internet off, or a Hugging Face hiccup → confirm Internet On, rerun just that cell |
| "tunnel attempt failed" in notebook | Cloudflare rate-limit → rerun cell 5 (the last code cell). Usually works on retry |
| Generate button greyed out | Engine offline (see first row) — or prompt box is empty |
| Job stuck >10 minutes | Big queue or session glitch → in the notebook: **Interrupt**, then rerun the tunnel cell, paste new URL |
| "Engine said: …error" red box | Read it — usually VRAM (very long video) → shorten frames or drop frame size |
| Everything broken | Close Kaggle session, restart: `Ctrl+C` then `npm run dev`, fresh run + fresh URL |

---

## Upgrade later — real local GPU (optional, no rush)

When you can, get a **used RTX 3060 12GB** (~₹12–15k used in India). Then:

1. Install ComfyUI on Windows (works offline, no Kaggle needed)
2. Prism Studio → Settings → Engine URL → `http://127.0.0.1:8188`
3. That's it — same UI, same workflows, fully local, unlimited hours.

The codebase was built so this swap needs zero changes.

---

## Quick reference card

```text
RUN STUDIO      cd "C:\Users\Kumar Ayush\Desktop\PrismStudio" ; npm run dev
OPEN UI         http://localhost:3000
ENGINE NOTEBOOK PrismStudio\engine\prism-engine-kaggle.ipynb → upload to Kaggle
ENGINE SETTING  GPU T4 x2 + Internet On → Run All → copy ENGINE_URL
CONNECT         Studio → Settings → paste URL → Save & test
MAKE IMAGE      Image tab → prompt → Generate
MAKE VIDEO      Video tab → motion prompt → Render
YOUR FILES      PrismStudio\library\
WEEKLY BUDGET   ~30 GPU-hours — stop the Kaggle session when done
```

---

*Prism Studio · private build · no publishing, no accounts, no telemetry.
Models: SDXL Base 1.0 ( Stability AI ) and LTX-Video 2B v0.9 ( Lightricks ) — both open weights, served through ComfyUI.*
