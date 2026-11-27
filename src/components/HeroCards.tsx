import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cigarette,
  Droplets,
  Info,
  Thermometer,
  Wind,
  Activity,
} from 'lucide-react';
import { CPCB_CATEGORY_META, POLLUTANT_LABELS } from '../lib/aqi';
import type { AirQualitySnapshot, PollutantKey } from '../lib/types';

interface HeroCardsProps {
  snapshot: AirQualitySnapshot;
}

const SUB_INDEX_ORDER: PollutantKey[] = [
  'pm2_5',
  'pm10',
  'nitrogen_dioxide',
  'ozone',
  'sulphur_dioxide',
  'carbon_monoxide',
];

export function HeroCards({ snapshot }: HeroCardsProps) {
  const [showUsTooltip, setShowUsTooltip] = useState(false);
  const { cpcb, pollutants, weather, cigarettesPerDay, safeWindow, usAqi, city } = snapshot;
  const meta = CPCB_CATEGORY_META[cpcb.category];

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, cpcb.displayCappedAqi / 500);
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <section
      aria-label="Current Air Quality Overview"
      className="grid grid-cols-1 gap-4 lg:grid-cols-3"
    >
      {/* Card 1: CPCB NAQI Gauge */}
      <div className="glass-card relative flex flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {city.name} · CPCB National AQI
            </p>
            <h1 className="mt-0.5 text-sm font-medium text-slate-300">
              {city.region || 'India Air Quality Monitor'}
            </h1>
          </div>

          {usAqi !== null && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUsTooltip((v) => !v)}
                onMouseEnter={() => setShowUsTooltip(true)}
                onMouseLeave={() => setShowUsTooltip(false)}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-white/30 hover:text-white"
                aria-label="Compare with US AQI"
              >
                <span>vs US AQI: {usAqi}</span>
                <Info className="h-3 w-3 text-slate-400" />
              </button>
              {showUsTooltip && (
                <div className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-white/15 bg-slate-900/95 p-3 text-xs leading-relaxed text-slate-200 shadow-2xl backdrop-blur-xl">
                  US AQI uses different breakpoints and often reads lower than Indian CPCB NAQI. All MASX alerts, GRAP stages, and actions use official CPCB NAQI.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Radial Ring + Value */}
        <div className="my-4 flex items-center gap-5">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
            <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="10"
              />
              <circle
                cx="64"
                cy="64"
                r={radius}
                fill="none"
                stroke={meta.ringColor}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span
                className="tabular-nums text-3xl font-extrabold tracking-tight text-white"
                data-testid="cpcb-aqi-value"
              >
                {cpcb.aqi}
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                CPCB NAQI
              </span>
            </div>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${meta.badgeClass}`}
                data-testid="cpcb-category-badge"
              >
                {cpcb.category}
              </span>
              {cpcb.aqi > 500 && (
                <span className="rounded-md bg-rose-950/90 px-2 py-0.5 text-[11px] font-semibold text-rose-200 border border-rose-500/40">
                  500+ Scale
                </span>
              )}
            </div>

            {cpcb.grapStage ? (
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: cpcb.grapStage.badgeColor }}
                  />
                  <span className="text-xs font-semibold text-white">
                    CAQM {cpcb.grapStage.label}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-300">
                  {cpcb.grapStage.summary}
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {cpcb.grapStage.note}
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-2.5">
                <p className="text-xs font-medium text-emerald-300">
                  Below CAQM GRAP Threshold (AQI ≤ 200)
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">
                  Indicative only. Formal invocation requires an official CAQM order.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Card 2: Health Impact & Pollutants */}
      <div className="glass-card flex flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Health Dose & Weather
            </p>
            <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-xs font-medium text-slate-200">
              <Activity className="h-3 w-3 text-emerald-400" />
              Lead: {cpcb.dominantLabel}
            </span>
          </div>

          <div className="mt-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-300">
                <Cigarette className="h-5 w-5" />
              </div>
              <div>
                <div className="tabular-nums text-2xl font-bold text-white">
                  ≈ {cigarettesPerDay} <span className="text-sm font-medium text-slate-300">cigarettes/day</span>
                </div>
                <p className="text-xs text-slate-400">
                  equivalent (Berkeley Earth, 24h exposure · PM2.5: {pollutants.pm2_5.toFixed(1)} µg/m³)
                </p>
              </div>
            </div>
          </div>

          {/* Sub-indices */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            {SUB_INDEX_ORDER.map((key) => {
              const isLead = key === cpcb.dominantPollutant;
              return (
                <div
                  key={key}
                  className={`rounded-lg border px-2.5 py-1.5 ${
                    isLead
                      ? 'border-emerald-500/35 bg-emerald-500/10'
                      : 'border-white/5 bg-white/[0.03]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>{POLLUTANT_LABELS[key]}</span>
                    {isLead && <span className="text-[9px] text-emerald-300">MAX</span>}
                  </div>
                  <div className="tabular-nums text-sm font-semibold text-white">
                    {cpcb.subIndices[key]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weather Pills */}
        <div className="mt-3 grid grid-cols-3 gap-2 pt-2 border-t border-white/10">
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Thermometer className="h-3.5 w-3.5 text-amber-300 shrink-0" />
            <span className="tabular-nums font-medium">{weather.temperatureC}°C</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Wind className="h-3.5 w-3.5 text-sky-300 shrink-0" />
            <span className="tabular-nums font-medium">{weather.windKmh} km/h</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-300">
            <Droplets className="h-3.5 w-3.5 text-cyan-300 shrink-0" />
            <span className="tabular-nums font-medium">{weather.humidityPct}% RH</span>
          </div>
        </div>
      </div>

      {/* Card 3: 24-Hour Safe Ventilation Window */}
      <div className="glass-card flex flex-col justify-between p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            24-Hour Safe Ventilation Window
          </p>

          <div className="mt-3 space-y-2.5">
            {/* Worst Window */}
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-200">
                  <AlertTriangle className="h-3.5 w-3.5 text-red-400 shrink-0" />
                  <span>⚠ Avoid</span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: safeWindow.worstWindow.color }}
                >
                  {safeWindow.worstWindow.category}
                </span>
              </div>
              <div className="mt-1 text-base font-bold text-white">
                {safeWindow.worstWindow.rangeLabel}
              </div>
              <div className="mt-0.5 text-xs text-red-200/80 tabular-nums">
                Winter Inversion Danger · Avg PM2.5: {safeWindow.worstWindow.avgPm25} µg/m³
              </div>
            </div>

            {/* Best Window */}
            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>✅ Best</span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-950"
                  style={{ backgroundColor: safeWindow.bestWindow.color }}
                >
                  {safeWindow.bestWindow.category}
                </span>
              </div>
              <div className="mt-1 text-base font-bold text-white">
                {safeWindow.bestWindow.rangeLabel}
              </div>
              <div className="mt-0.5 text-xs text-emerald-200/85 tabular-nums">
                Ventilate / Step Out · Avg PM2.5: {safeWindow.bestWindow.avgPm25} µg/m³
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 border-t border-white/10 pt-2.5 text-xs leading-relaxed text-slate-400">
          {safeWindow.explainer}
        </p>
      </div>
    </section>
  );
}
