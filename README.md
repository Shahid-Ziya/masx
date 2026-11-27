# MASX — Urban Air Quality Assistant for Indian Families

> **"Most apps show you an AQI number. MASX tells an Indian family when to open windows, how many cigarettes today's air is worth, and exactly how much their choices reduce that dose."**

Built for **PromptWars Virtual Main Challenge 06: Urban Air Quality Assistant**.

- **Live Demo (Vercel)**: `https://<your-vercel-url>.vercel.app`
- **GitHub Repository**: `https://github.com/<your-username>/masx`

---

## Problem Statement

Every winter across North and East India (Delhi-NCR, Noida, Patna, Lucknow, Kolkata), nocturnal temperature inversions trap PM2.5 and combustion pollutants near street level. Standard global weather apps display **US AQI** (systematically lower than India's official CPCB NAQI), omit diurnal safe ventilation windows, and leave families without actionable, budget-aware indoor protection guidance.

**MASX** turns raw hyper-local atmospheric readings into clear daily decisions: exact CPCB NAQI, CAQM GRAP stage, Berkeley Earth cigarette equivalents, safe afternoon ventilation windows, an interactive Choice-to-Impact dose simulator, room CADR sizing (including a ₹1,965–₹2,500 DIY HEPA build), and tailored family plans powered by Gemini.

---

## India-Specific Research

1. **CPCB NAQI vs. US AQI**:
   - Computes official Indian CPCB National AQI across 6 pollutants (`PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, `CO` converted from `µg/m³` to `mg/m³`) using continuous upper-bound breakpoint matching (`<=`) and linear extrapolation above the top band so decimal Open-Meteo readings never yield `NaN` or `Infinity`.
   - `us_aqi` is fetched solely for a small reference comparison pill and is never used in health, GRAP, or simulator math.
2. **Winter Inversion & Safe Ventilation Window**:
   - Overnight cooling collapses the planetary boundary layer to ~80–150 m, trapping winter smog near ground level during early morning and late night.
   - Detects the cleanest contiguous 3-hour window (typically afternoon) for cross-ventilation and outdoor activity, and flags the worst 3-hour inversion danger window.
3. **CAQM GRAP Stage Mapping (November 2025 Revised Thresholds)**:
   - `201–300` → Stage I (Poor)
   - `301–400` → Stage II (Very Poor) — staggered office timings (shifted from Stage III in Nov 2025)
   - `401–450` → Stage III (Severe) — WFH / hybrid school advisories (shifted from Stage IV in Nov 2025)
   - `> 450` → Stage IV (Severe+ Emergency)
   - Clearly labeled: *"Indicative only. Formal invocation requires an official CAQM order."*
4. **Berkeley Earth Cigarette Equivalent**:
   - Computed from raw 24h `PM2.5` concentration (`pm25_ugm3 / 22`), never from AQI.
5. **Room CADR & ₹2,000–₹2,500 DIY H13/H14 HEPA Purifier**:
   - Computes room air volume (`sq ft × ceiling height × 0.0283168`) and target CADR for 4–5 ACH (default 4.5 ACH).
   - Provides a bill of materials (150mm exhaust fan ₹750 + genuine H13/H14 HEPA filter ₹1,000 + switch/wire ₹65 + shroud/gasket/tape ₹150 ≈ ₹1,965) with mandatory safety caveat (removes particles only; does not remove NO₂, VOCs, or CO).

---

## Architecture

- **Frontend-first Single Page Application**: Vite + React + TypeScript + Tailwind CSS (`src/`).
- **Direct Browser Telemetry**: Open-Meteo Geocoding, Air Quality, and Weather APIs called directly from the browser (CORS-enabled, 10-minute `sessionStorage` cache, 6-second timeout fallback).
- **Pure Client-Side Math**: All CPCB sub-indices, GRAP stage mapping, cigarette equivalents, safe windows, CADR sizing, and Choice-to-Impact simulator calculations run deterministically in `src/lib/`. Gemini never computes or alters numbers.
- **Single Serverless Proxy (`api/gemini.ts`)**: Uses native Node `fetch` against the Gemini REST `generateContent` endpoint, supporting both `mode: "plan"` (strict JSON schema) and `mode: "chat"` (concise India-specific Q&A).

---

## Local Setup

```bash
git clone https://github.com/<your-username>/masx.git
cd masx
npm install
npx vercel dev
```

Open the local URL printed by `vercel dev` (typically `http://localhost:3000`).

> Note: Plain `npm run dev` runs the Vite UI alone without `/api/gemini`. Use `npx vercel dev` to test the full Gemini serverless proxy locally.

---

## Gemini Setup (Serverless Only)

1. Copy `.env.example` to `.env.local` (never commit `.env.local`):
   ```env
   GEMINI_API_KEY=your_google_ai_studio_key
   GEMINI_MODEL=gemini-3.8-flash
   ```
2. **Security rule**: Never prefix `GEMINI_API_KEY` with `VITE_`. Only configure `GEMINI_API_KEY` and `GEMINI_MODEL` in `.env.local` (local `vercel dev`) and Vercel Project Environment Variables (production).

---

## Deployment

```bash
vercel
```

In Vercel Dashboard → Project Settings → Environment Variables, set:
- `GEMINI_API_KEY`
- `GEMINI_MODEL` (verified in Google AI Studio, e.g. `gemini-3.8-flash`)

Deploy to production with `vercel --prod` and verify the top-bar status pill displays **Live Gemini AI**.

---

## Fallback Behavior

- **Open-Meteo Timeout / Outage (>6s)**: Automatically loads curated regional winter snapshots (`src/lib/fallback.ts`) for Delhi, Noida, Patna, Kolkata, Mumbai, Bengaluru, and Lucknow, displaying the **Cached snapshot** pill with zero errors.
- **Gemini Proxy Failure / Missing Key / Rate Limit**: Silently falls back to deterministic rule-based action plan generation and Q&A (`src/lib/fallbackPlan.ts`) and updates the status pill to **Offline Smart Engine**, ensuring zero 500 errors, empty states, or white screens.

---

## Verification Checklist

- [x] `npm install` completes with 0 errors
- [x] `npx tsc --noEmit` passes with 0 errors
- [x] `npm run build` succeeds cleanly
- [x] CPCB boundary checks (`PM2.5 = 30.6`, `CO = 1.05 mg/m³`, `PM2.5 = 260`, `PM2.5 = 410`) return finite NAQI values
- [x] All 5 Choice-to-Impact toggles (including Commute swap) update cigarettes/day, CO₂ avoided, and Clean Air Score
- [x] All 4 Action Hub tabs, DIY HEPA collapsible card, WhatsApp copy toast, and AI chat starter prompts verified
- [x] Fallback verification for missing `GEMINI_API_KEY` and blocked Open-Meteo API
- [x] Mobile responsiveness verified at `360px` width with zero horizontal overflow
- [x] Production bundle grep for `AIza` returns 0 matches

---

## Credits

- **Air Quality & Weather Telemetry**: Open-Meteo Air Quality, Weather & Geocoding APIs
- **AQI & Policy Standards**: Central Pollution Control Board (CPCB NAQI), Commission for Air Quality Management (CAQM Nov 2025 GRAP revision)
- **Health Impact Research**: Berkeley Earth (PM2.5-to-cigarette equivalence), AIIMS winter smog advisories

## Disclaimer

MASX is an informational and educational planning assistant and does **not** constitute medical advice. Indicative CAQM GRAP stages reflect published thresholds; formal GRAP invocation requires an official CAQM order. Consult a qualified physician for respiratory or cardiac conditions.
