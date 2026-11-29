# MASX — Urban Air Quality Assistant for Indian Families

> **"Most apps show you an AQI number. MASX tells an Indian family when to open windows, how many cigarettes today's air is worth, and exactly how much their choices reduce that dose."**

Built by **MD SHAHID ZIYA** for **PromptWars Virtual Main Challenge 06: Urban Air Quality Assistant**.

- **Live Demo (Vercel)**: [https://masx.vercel.app](https://masx.vercel.app/)
- **GitHub Repository**: [https://github.com/Shahid-Ziya/masx](https://github.com/Shahid-Ziya/masx)

---

## Why MASX? (The India Problem)

Across Delhi-NCR, Noida, Patna, Lucknow, Ranchi, Kolkata, and industrial Indian corridors, street-level pollution swings sharply between trapped night/morning inversion hours and clearer afternoon mixing windows. Standard global weather apps fail Indian households in four critical ways:

1. **Wrong Index Scale:** Global apps surface **US AQI**, which systematically reads lower than India's official **CPCB NAQI** — masking Moderate, Poor, and Very Poor days.
2. **No Diurnal Timing Intelligence:** Showing one daily number misses the cleaner ventilation window when opening rooms actually brings in fresher air instead of street smoke, and ignores realistic morning/evening walk and play timings.
3. **Technical Jargon Instead of Family Actions:** Households need clear *Yes / No* guidance (*"Can kids play? Open windows? Dry laundry outside?"*) and affordable room fixes, not atmospheric chemistry charts alone.
4. **AI Hallucination Risk on Health Math:** Asking an LLM to compute AQI or cigarette risks leads to fabricated numbers.

**MASX solves all four** with a **strictly separated hybrid AI architecture**: pure client-side TypeScript computes every AQI, health, CADR, and timing number deterministically, while **Google Gemini** plans, explains, and answers questions in plain Indian household English & Hinglish behind a hardened, abuse-resistant serverless proxy.

---

## Core Architecture (Deterministic Math + Guarded Gemini AI)

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                     Browser SPA (Vite + React + TS)                     │
│                                                                         │
│  ┌──────────────────────┐       ┌────────────────────────────────────┐  │
│  │ Open-Meteo Direct    │──────▶│ Pure Client Math Engine (src/lib/) │  │
│  │ • Air Quality API    │ 5s    │ • CPCB 6-Pollutant NAQI            │  │
│  │ • Weather API        │ cache │ • CAQM GRAP (29 Sept 2026)         │  │
│  │ • Geocoding API      │ 10m   │ • Berkeley Earth Cigarettes/Day    │  │
│  └──────────────────────┘       │ • 24h Rolling 3h Safe/Worst Window │  │
│             │ offline/err       │ • Activity Whole-Hour Bounds       │  │
│             ▼                   │ • Room CADR & Simulator Deltas     │  │
│  ┌──────────────────────┐       └─────────────────┬──────────────────┘  │
│  │ Regional Snapshots   │                         │ verified JSON only  │
│  │ (src/lib/fallback.ts)│                         ▼                     │
│  └──────────────────────┘       ┌────────────────────────────────────┐  │
│                                 │ Pre-LLM Topic Guard (Client)       │  │
│                                 │ Blocks off-topic before fetch      │  │
│                                 └─────────────────┬──────────────────┘  │
└───────────────────────────────────────────────────┼─────────────────────┘
                                                    │ POST /api/gemini
                                                    ▼ (8s timeout)
┌─────────────────────────────────────────────────────────────────────────┐
│                Vercel Serverless Proxy (api/gemini.ts)                  │
│                                                                         │
│  1. POST-only (405) · Same-Origin (403) · JSON-only (415) · ≤16KB (413) │
│  2. Lightweight Serverless Guard: 5 req/min burst & 20 req/10m (429)    │
│  3. Control-Char Strip · Role Check · ≤300 chars · Last 6 msgs · Guard  │
│  4. Gemini REST API (`GEMINI_MODEL` + automatic Flash fallback chain)   │
│     • `mode: "plan"` (strict JSON, 650 max tokens, 12s timeout)         │
│     • `mode: "chat"` (plain bullet advice, 320 max tokens, 12s timeout) │
└─────────────────────────────────────────────────────────────────────────┘
                                                    │ error / offline
                                                    ▼
                                  ┌───────────────────────────────────────┐
                                  │ Silent Rule-Based Fallback Engine     │
                                  │ (src/lib/fallbackPlan.ts · HTTP 200)  │
                                  └───────────────────────────────────────┘
```

### Why Judges Can Trust Every Number
- **Gemini never computes or alters numbers.** Every score, AQI value, cigarette dose, window time, and CADR target is computed deterministically in `src/lib/` and passed as read-only context to Gemini.
- **Zero blank screens or 500 errors:** If the network drops, Open-Meteo times out (`>5s`), or the AI proxy hits quota/offline limits, MASX smoothly switches status pills (`Cached snapshot` / `Offline Smart Engine`) and continues working end-to-end.

---

## 5-Page Application Overview

Responsive **desktop left-sidebar navigation** (`w-64` sticky rail) + **5-tab mobile bottom navigation** (`Today`, `Simulator`, `Family Plan`, `Home Lab`, `Share Card`), synced to URL hash routes (`#today`–`#share`), persistent city storage (`masx_selected_city`), configurable best-effort browser Smog Alert thresholds (`150+ Sensitive`, `200+ Poor`, `300+ Very Poor` in `masx_alert_threshold` with Web Notifications while open), and a globally mounted **MASX AI** chat drawer:

1. **`Today` (`#today` — `src/pages/TodayPage.tsx`, `HeroCards.tsx`, `SmogCurve.tsx`)**
   - **Official CPCB NAQI Gauge & Tomorrow Outlook:** Computes official NAQI across 6 pollutants (`PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, `CO`), displays tomorrow's **PM2.5-led estimate** & delta (from Open-Meteo hours `24–47` compared against today's PM2.5 sub-index), and compares side-by-side against US AQI.
   - **CAQM GRAP Schedule (29 Sept 2026) & Citizen Charter:** Displays Stage I–IV badges (`201–300`, `301–400`, `401–450`, `>450`), a conditional Stage III/IV emergency banner above AQI `400`, and an expandable official **Citizen Charter Do's & Don'ts**.
   - **Berkeley Earth Cigarette Equivalent & Live Weather:** Translates raw 24h PM2.5 into daily cigarette equivalents (`PM2.5 ÷ 22`) alongside temperature, wind speed, and relative humidity.
   - **Dynamic Ventilation Windows & `.ics` Calendar Invite:** Dynamically scans all 24 hours via rolling 3-hour PM2.5 averages (`computeSafeWindow`), adapts status subtitles & warnings across midnight wrap-around (`getWindowStatus`: `active` / `upcoming` / `passed`), and downloads an RFC 5545 `MASX_Safe_Window.ics` calendar invite with accurate exclusive `DTEND` UTC timestamps.
   - **"Can We Do This Right Now?" 4-Tile Live Decision Bar:** Combines current IST hour, CPCB AQI band, and strict whole-hour activity bounds (`findBestActivityWindow`: Open Windows `10:00 AM–5:00 PM`, Morning Walk `6:00 AM–9:00 AM`, Evening Walk `5:00 PM–8:00 PM`, Kids Play `8:00 AM–11:00 AM` & `4:00 PM–7:00 PM`, Balcony Drying `9:00 AM–5:00 PM` — never midday walks and never `:30` offsets).
   - **24-Hour Smog Forecast Curve:** Dark-contrast Recharts area graph highlighting peak trap vs cleanest fresh-air hours.

2. **`Simulator` (`#simulator` — `src/pages/SimulatorPage.tsx`, `Simulator.tsx`)**
   - Interactive 5-toggle **Choice-to-Impact Dose Simulator** (Fitted N95/FFP2, Commute swap to Metro/Carpool/WFH, Room HEPA / DIY H13, Timing Shift, Wet Mop + Exhaust + No Incense) updating cigarettes/day, annual CO₂ kg avoided, Clean Air Score, and **30-Day Cigarette-Equivalent Exposure** (labelled explicitly as an illustrative PM2.5 equivalence, not clinical lung-damage prediction).
   - **5-Mode Indian Commute Showdown:** Side-by-side PM2.5 plume exposure and daily round-trip CO₂ comparison across **Petrol 2-Wheeler**, **Open Auto**, **Petrol Car**, **Metro**, and **Work From Home** with transparent estimate assumptions.

3. **`Family Plan` (`#family` — `src/pages/FamilyPlanPage.tsx`, `Customizer.tsx`, `ActionHub.tsx`)**
   - **Household Profiler & Personalized Plan:** Captures household members (Kids, Seniors, Asthma/Cardiac, Commuters), round-trip km, LPG vs Biomass fuel, room dimensions, and purifier budget tier, wired to Gemini `mode: "plan"` for checkable daily routines, group-specific protection cards, indoor hacks, and sustainable swaps.
   - **"Someone Feeling Unwell?" Quick-Action Guidance:** Non-diagnostic comfort steps for mild eye/throat/headache irritation, explicit prompt-medical-assessment warning for **Chest Tightness / Wheezing**, and a static **Indian Emergency Strip (`108 / 112`)**.

4. **`Home Lab` (`#lab` — `src/pages/HomeLabPage.tsx`, `DiyHepaCard.tsx`)**
   - **Room CADR Calculator & ₹1,965 DIY H13 HEPA Guide:** Sizes target airflow (`sq ft × ceiling ft × 0.0283168` at 4.5 ACH) and itemizes the ₹1,965 DIY exhaust-fan + H13 HEPA build with mandatory particle-only safety caveat.
   - **Indian Home Pollution Audit Checklist:** Interactive household toggles (wet mopping vs jhadu, kitchen tadka exhaust, skipping agarbatti/coils on Very Poor+ days, damp-towel under-door sealing).
   - **Civic Action Card ("Report Local Smoke or Dust"):** Direct external links to CPCB's **Sameer App** (Google Play) and **CPCB National AQI Portal**.

5. **`Share Card` (`#share` — `src/pages/SharePage.tsx`)**
   - Client-side `1080×1080` native HTML5 `<canvas>` poster generator (`MASX_Air_Alert_<City>.png`), one-click English & Hinglish WhatsApp family alert copy, and printable Fridge Sheet (`window.print()` with `@media print` cleanup).

6. **Global `MASX AI` Chat (`src/components/ChatDrawer.tsx`)**
   - Persistent assistant seeded with live city metrics and India-specific starter prompts, protected by an English + Hinglish domain filter (`isAirQualityRelated`) on both client and server so off-topic prompts never waste Gemini API quota.

---

## API Security & Anti-Abuse Protections (`api/gemini.ts` & `vercel.json`)

| Protection Layer | Implementation | Response on Violation |
| --- | --- | --- |
| **API Key Isolation** | Read solely from `process.env.GEMINI_API_KEY` (never `VITE_`) | Zero keys in `dist/` bundle |
| **Method & Same-Origin** | `POST`-only + `Origin` vs `Host` verification (`localhost` dev allowed) | `405` / `403 forbidden_origin` |
| **Payload & Content-Type** | Requires `application/json` and body `≤ 16 KB` | `415` / `413 payload_too_large` |
| **Lightweight Serverless Guard** | In-memory per-IP sliding window over `x-forwarded-for`: **5 req/1m** burst & **20 req/10m** *(per warm instance; swappable to Upstash Redis / Vercel KV for multi-region scale)* | `429` + `Retry-After` header |
| **Schema & Injection Guard** | Strict `plan \| chat` mode, `user \| assistant` role check, control-char strip, `300`-char msg cap, last `6` msgs | `400` invalid input |
| **Pre-LLM Topic Guard** | Runs `isAirQualityRelated()` server-side (English + Hinglish keywords + prompt-injection patterns) before Gemini call | `200` scope refusal (`0` tokens used) |
| **Token & Timeout Caps** | `maxOutputTokens`: `650` (`plan`), `320` (`chat`); `12s` upstream `AbortController`; generic exception messages | Safe fallback (`proxy_exception`) |
| **HTTP Security Headers** | `Cache-Control: no-store`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy` | Applied via `vercel.json` + API |

---

## India-Specific Science & Formulas

- **CPCB National AQI (`src/lib/aqi.ts`):** Continuous piecewise linear interpolation across 6 pollutants (`PM2.5`, `PM10`, `NO₂`, `O₃`, `SO₂`, and `CO` converted from `µg/m³` to `mg/m³`) with upper-band linear extrapolation above 400.
- **CAQM GRAP Schedule (Revised 29 Sept 2026):** `201–300` Stage I (Poor), `301–400` Stage II (Very Poor — staggered office timings & enhanced transit), `401–450` Stage III (Severe — WFH & hybrid schools), `> 450` Stage IV (Severe+ Emergency).
- **Berkeley Earth Equivalence (`src/lib/health.ts`):** `cigarettes_per_day = round(pm25_ugm3 / 22, 1)`.
- **CADR Sizing (`src/lib/cadr.ts`):** `volume_m3 = sq_ft × ceiling_ft × 0.0283168`, `recommended_cadr = volume_m3 × 4.5 ACH`.

---

## Tech Stack

- **Frontend:** React 18, TypeScript 5.7 (strict mode), Vite 6, Tailwind CSS v4, Recharts, Lucide Icons, Sonner
- **Backend Proxy:** Vercel Serverless Function (`api/gemini.ts` on `@vercel/node`, native `fetch`, zero heavy SDK bloat)
- **Live Data:** Open-Meteo Air Quality, Weather, and Geocoding APIs (direct browser CORS)

---

## Project Structure

```text
masx/
├── api/
│   └── gemini.ts                 # Hardened Gemini proxy (serverless guard, topic guard, plan + chat)
├── src/
│   ├── components/               # TopBar sidebar/nav, HeroCards, SmogCurve, Simulator, Customizer,
│   │                             # ActionHub, DiyHepaCard, ChatDrawer, StatusPill, Footer, ExpandableDetail
│   ├── hooks/
│   │   ├── useAirQuality.ts      # Direct Open-Meteo fetch + 10m cache + city persistence + 5s fallback
│   │   └── useGeminiPlan.ts      # Live Gemini plan synchronization + request cancellation
│   ├── lib/
│   │   ├── aqi.ts                # CPCB NAQI sub-indices & CAQM Sept 2026 GRAP mapping
│   │   ├── health.ts             # Cigarette math, 24h safe window, midnight-safe IST status & activity bounds
│   │   ├── cadr.ts               # Room volume & ACH CADR calculations + DIY HEPA specs
│   │   ├── simulator.ts          # 5-toggle exposure reduction & CO2 avoidance model
│   │   ├── fallback.ts           # 7-city regional snapshots & shared English/Hinglish topic guard
│   │   ├── fallbackPlan.ts       # Deterministic rule-based plans & Q&A fallback
│   │   ├── geminiClient.ts       # 8s timeout client wrapper with offline fallback
│   │   └── types.ts              # Shared domain TypeScript interfaces
│   └── pages/                    # TodayPage, SimulatorPage, FamilyPlanPage, HomeLabPage, SharePage
├── .env.example
├── package.json
└── vercel.json                   # Vite framework config & HTTP security headers
```

---

## Local Setup & Deployment

### Run Locally (Full Stack with `/api/gemini`)

```bash
git clone https://github.com/Shahid-Ziya/masx.git
cd masx
npm install
```

Create `.env.local` in the project root (never commit it):

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.5-flash-lite
```

Start local full-stack dev server:

```bash
npx vercel dev
```

> Note: Plain `npm run dev` launches only the Vite frontend (`Chat` and `Plan` gracefully use the built-in Offline Smart Engine). Use `npx vercel dev` to run `/api/gemini` locally.

### Production Build & Vercel Deployment

```bash
npx tsc --noEmit
npm run build
npx vercel --prod
```

Configure `GEMINI_API_KEY` and `GEMINI_MODEL` inside **Vercel Dashboard → Project Settings → Environment Variables**.

---

## Verification Summary

- [x] `npx tsc --noEmit` & `npm run build` pass cleanly with `0` errors
- [x] Client JS bundle & full Git history scan confirms `0` API keys exposed
- [x] Midnight wrap-around `getWindowStatus()`, whole-hour activity bounds, and dynamic `HeroCards` subtitles verified in headless Chrome
- [x] Custom Smog Alert thresholds (`150+`, `200+`, `300+`) persisted in `localStorage` (`masx_alert_threshold`) and notification intervals verified
- [x] Serverless guards (`405`, `403`, `415`, `413`, `400`, `429 + Retry-After`, server-side off-topic refusal, live Gemini `plan` + `chat`) verified end-to-end
- [x] Desktop (`1440px`) left-sidebar navigation and mobile (`360px`) bottom-nav layouts verified with zero horizontal overflow across all 5 routes

---

## Credits & Disclaimer

- **Author:** MD SHAHID ZIYA ([GitHub](https://github.com/Shahid-Ziya/masx))
- **Telemetry:** Open-Meteo Air Quality, Weather & Geocoding APIs
- **Standards & Research:** CPCB National AQI, CAQM Revised GRAP Schedule (29 Sept 2026), Berkeley Earth, AIIMS public smog guidance

MASX provides informational air-quality and planning guidance only and **does not** constitute medical advice. Formal GRAP enforcement requires an official CAQM notification. In medical emergencies in India, call **108 / 112**.
