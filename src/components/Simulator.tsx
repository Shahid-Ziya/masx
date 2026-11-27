import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Shield, Leaf, Gauge, ArrowDownRight } from 'lucide-react';
import { COMMUTE_MODE_LABELS, TARGET_SWAP_LABELS } from '../lib/health';
import type {
  CommuteMode,
  SafeWindowAnalysis,
  SimulatorResult,
  SimulatorToggles,
  TargetCommuteSwap,
} from '../lib/types';

interface SimulatorProps {
  result: SimulatorResult;
  toggles: SimulatorToggles;
  baselineCommuteMode: CommuteMode;
  commuteKm: number;
  safeWindow: SafeWindowAnalysis;
  livePm25: number;
  onChangeToggles: (next: SimulatorToggles) => void;
  onReset: () => void;
}

function useAnimatedNumber(target: number, decimals = 1): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const start = currentRef.current;
    const diff = target - start;
    if (Math.abs(diff) < 0.001) {
      setDisplay(target);
      currentRef.current = target;
      return;
    }

    const duration = 280;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Number((start + diff * eased).toFixed(decimals));
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        currentRef.current = target;
        setDisplay(target);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [target, decimals]);

  return Number.isFinite(display) ? display : 0;
}

export function Simulator({
  result,
  toggles,
  baselineCommuteMode,
  commuteKm,
  safeWindow,
  livePm25,
  onChangeToggles,
  onReset,
}: SimulatorProps) {
  const animatedCigs = useAnimatedNumber(result.cigarettes, 1);
  const animatedCo2 = useAnimatedNumber(result.co2AvoidedKgPerDay, 2);
  const animatedScore = Math.round(useAnimatedNumber(result.cleanAirScore, 0));

  const toggleField = (key: keyof Omit<SimulatorToggles, 'targetCommuteSwap'>) => {
    onChangeToggles({ ...toggles, [key]: !toggles[key] });
  };

  const setTargetSwap = (swap: TargetCommuteSwap) => {
    onChangeToggles({ ...toggles, commuteSwap: true, targetCommuteSwap: swap });
  };

  const anyActive =
    toggles.n95 ||
    toggles.commuteSwap ||
    toggles.hepaPurifier ||
    toggles.shiftSafeWindow ||
    toggles.wetMopAndNoIncense;

  const isAlreadyCleanHour = livePm25 <= safeWindow.bestWindow.avgPm25;

  const rows: Array<{
    key: keyof Omit<SimulatorToggles, 'targetCommuteSwap'>;
    title: string;
    why: string;
    checked: boolean;
  }> = [
    {
      key: 'n95',
      title: 'Wear fitted N95 outdoors',
      why: 'Filters ≥95% of fine PM2.5 across both commute (1.5h) and outdoor errands (1.5h) — modeled at 80% real-world dose cut.',
      checked: toggles.n95,
    },
    {
      key: 'commuteSwap',
      title: 'Switch fuel commute to Metro / Carpool / WFH',
      why: result.alreadyLowEmissionTransit
        ? `You already chose ${COMMUTE_MODE_LABELS[baselineCommuteMode]} — avoiding roadside corridors lowers commute PM2.5 by 60% with 0 excess CO₂.`
        : `Avoids tailpipe corridors (-60% commute PM2.5) and swaps ${commuteKm * 2} km/day round-trip ${COMMUTE_MODE_LABELS[baselineCommuteMode]} travel.`,
      checked: toggles.commuteSwap,
    },
    {
      key: 'hepaPurifier',
      title: 'Run bedroom HEPA or DIY H13',
      why: 'Reduces indoor PM2.5 by ~70% across the 21 hours your family spends inside bedrooms and living rooms.',
      checked: toggles.hepaPurifier,
    },
    {
      key: 'shiftSafeWindow',
      title: 'Shift morning outdoor activity to safe afternoon window',
      why: isAlreadyCleanHour
        ? `Current hour (${livePm25.toFixed(0)} µg/m³) is already at/below the safest window (${safeWindow.bestWindow.rangeLabel}, ${safeWindow.bestWindow.avgPm25} µg/m³).`
        : `Moves walks & errands to ${safeWindow.bestWindow.rangeLabel} (avg ${safeWindow.bestWindow.avgPm25} µg/m³ vs ${livePm25.toFixed(0)} µg/m³ now).`,
      checked: toggles.shiftSafeWindow,
    },
    {
      key: 'wetMopAndNoIncense',
      title: 'Wet mopping + kitchen exhaust + no indoor agarbatti/dhoop',
      why: 'Prevents settled dust resuspension and indoor incense/tadka combustion spikes (-15% extra indoor PM2.5, stacks with HEPA).',
      checked: toggles.wetMopAndNoIncense,
    },
  ];

  const scoreColor =
    animatedScore >= 75
      ? 'bg-emerald-500'
      : animatedScore >= 50
        ? 'bg-lime-500'
        : animatedScore >= 30
          ? 'bg-amber-500'
          : 'bg-red-500';

  return (
    <section className="glass-card p-5" aria-label="Choice-to-Impact Simulator">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-white">
            Choice-to-Impact Simulator
          </h2>
          <p className="text-xs text-slate-400">
            Flip protective habits to see live reductions in your 24h lung dose, CO₂ footprint, and Clean Air Score.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!anyActive}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-40 sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Toggles</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* 5 Toggles */}
        <div className="space-y-2.5 lg:col-span-7">
          {rows.map((row) => (
            <div
              key={row.key}
              className={`rounded-xl border p-3.5 transition ${
                row.checked
                  ? 'border-emerald-500/40 bg-emerald-500/10'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/20'
              }`}
            >
              <label className="flex cursor-pointer items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-white">{row.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">
                    {row.why}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={row.checked}
                  aria-label={row.title}
                  onClick={() => toggleField(row.key)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                    row.checked
                      ? 'border-emerald-400 bg-emerald-500'
                      : 'border-white/20 bg-slate-700/80'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      row.checked ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </label>

              {row.key === 'commuteSwap' && row.checked && !result.alreadyLowEmissionTransit && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-2.5">
                  <span className="text-[11px] text-slate-400 mr-1">Swap target:</span>
                  {(['metro', 'carpool', 'wfh'] as TargetCommuteSwap[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setTargetSwap(opt)}
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                        toggles.targetCommuteSwap === opt
                          ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                          : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {TARGET_SWAP_LABELS[opt]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* 3 Big Live Readouts */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-5">
          {/* Metric 1: Cigarette Equivalent */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Shield className="h-3.5 w-3.5 text-emerald-400" />
                24h Cigarette Equivalent
              </span>
              {result.cigaretteDropPct > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  ↓ {result.cigaretteDropPct}%
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="tabular-nums text-3xl font-extrabold text-white"
                data-testid="sim-cigarettes"
              >
                {animatedCigs.toFixed(1)}
              </span>
              <span className="text-sm text-slate-300">cig/day</span>
              <span className="ml-auto text-xs text-slate-400 tabular-nums">
                Baseline: {result.baselineCigarettes.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-400 tabular-nums">
              Effective 24h average PM2.5: {result.dailyAvgPm25} µg/m³ (indoor {result.indoorPm25} µg/m³)
            </p>
          </div>

          {/* Metric 2: CO2 Avoided */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              <Leaf className="h-3.5 w-3.5 text-emerald-400" />
              Daily CO₂ Avoided
            </div>
            {result.alreadyLowEmissionTransit ? (
              <div className="mt-2">
                <div className="text-base font-bold text-emerald-300" data-testid="sim-co2">
                  0 kg — you're already on low-emission transit
                </div>
                <p className="mt-0.5 text-xs text-slate-400">
                  Your baseline ({COMMUTE_MODE_LABELS[baselineCommuteMode]}) already avoids tailpipe fuel emissions.
                </p>
              </div>
            ) : (
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className="tabular-nums text-3xl font-extrabold text-white"
                  data-testid="sim-co2"
                >
                  {animatedCo2.toFixed(2)}
                </span>
                <span className="text-sm text-slate-300">kg CO₂/day</span>
                {result.co2AvoidedKgPerDay > 0 && (
                  <span className="ml-auto text-xs text-emerald-300 tabular-nums">
                    ~{Math.round(result.co2AvoidedKgPerDay * 22)} kg/month
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Metric 3: Clean Air Score */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
                <Gauge className="h-3.5 w-3.5 text-emerald-400" />
                Clean Air Score
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                Baseline: {result.baselineScore}/100
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="tabular-nums text-3xl font-extrabold text-white"
                data-testid="sim-score"
              >
                {animatedScore}
              </span>
              <span className="text-sm text-slate-300">/ 100</span>
            </div>
            <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-300 ${scoreColor}`}
                style={{ width: `${Math.max(4, Math.min(100, animatedScore))}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
