import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Shield, Leaf, Gauge, ArrowDownRight } from 'lucide-react';
import {
  CO2_FACTORS_KG_PER_KM,
  COMMUTE_MODE_LABELS,
  TARGET_SWAP_LABELS,
} from '../lib/health';
import type {
  CommuteMode,
  SafeWindowAnalysis,
  SimulatorResult,
  SimulatorToggles,
  TargetCommuteSwap,
} from '../lib/types';
import { ExpandableDetail } from './ExpandableDetail';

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
  const potentialCo2 = Math.max(
    0,
    (CO2_FACTORS_KG_PER_KM[baselineCommuteMode] -
      CO2_FACTORS_KG_PER_KM[toggles.targetCommuteSwap]) *
      commuteKm *
      2,
  );

  const rows: Array<{
    key: keyof Omit<SimulatorToggles, 'targetCommuteSwap'>;
    title: string;
    summary: string;
    detail: string;
    checked: boolean;
  }> = [
    {
      key: 'n95',
      title: 'Wear a fitted N95 mask outdoors',
      summary: 'Cuts outdoor smoke by ~80%',
      detail:
        'A snug N95/FFP2 filters ≥95% of fine PM2.5 across both your daily commute (1.5h) and outdoor errands (1.5h) — modeled at an 80% real-world dose reduction.',
      checked: toggles.n95,
    },
    {
      key: 'commuteSwap',
      title: 'Switch commute to Metro / Carpool / WFH',
      summary: result.alreadyLowEmissionTransit
        ? '0 kg excess CO₂ + cuts road smoke'
        : `Saves ${potentialCo2.toFixed(1)} kg CO₂/day + cuts road smoke`,
      detail: result.alreadyLowEmissionTransit
        ? `You already use ${COMMUTE_MODE_LABELS[baselineCommuteMode]}, avoiding tailpipe emissions while cutting roadside PM2.5 inhalation by 60%.`
        : `Swaps ${commuteKm * 2} km/day round-trip ${COMMUTE_MODE_LABELS[baselineCommuteMode]} travel for ${TARGET_SWAP_LABELS[toggles.targetCommuteSwap]}, reducing roadside commute PM2.5 exposure by 60% and cutting tailpipe CO₂.`,
      checked: toggles.commuteSwap,
    },
    {
      key: 'hepaPurifier',
      title: 'Clean bedroom air (HEPA or DIY H13)',
      summary: 'Cuts indoor smoke by ~70%',
      detail:
        'Reduces indoor PM2.5 by ~70% across the 21 hours your family spends inside bedrooms and living rooms using a bedroom HEPA purifier or ₹1,965 DIY H13 exhaust-fan filter.',
      checked: toggles.hepaPurifier,
    },
    {
      key: 'shiftSafeWindow',
      title: 'Shift outdoor errands to cleanest hours',
      summary: `Avoids ${safeWindow.worstWindow.rangeLabel} peak`,
      detail: isAlreadyCleanHour
        ? `Current ambient air (${livePm25.toFixed(0)} µg/m³) is already near or below today's cleanest window (${safeWindow.bestWindow.rangeLabel}, avg ${safeWindow.bestWindow.avgPm25} µg/m³).`
        : `Moves outdoor errands to ${safeWindow.bestWindow.rangeLabel} (avg ${safeWindow.bestWindow.avgPm25} µg/m³ vs ${livePm25.toFixed(0)} µg/m³ currently), avoiding ${safeWindow.worstWindow.rangeLabel}.`,
      checked: toggles.shiftSafeWindow,
    },
    {
      key: 'wetMopAndNoIncense',
      title: 'Wet mop + kitchen exhaust + skip incense',
      summary: 'Cuts indoor dust by ~15%',
      detail:
        'Stops settled dust resuspension from dry jhadu sweeping and prevents indoor agarbatti/dhoop and tadka smoke buildup (-15% extra indoor PM2.5, stacks with HEPA).',
      checked: toggles.wetMopAndNoIncense,
    },
  ];

  const scoreColor =
    animatedScore >= 75
      ? 'bg-emerald-600'
      : animatedScore >= 50
        ? 'bg-lime-500'
        : animatedScore >= 30
          ? 'bg-amber-500'
          : 'bg-red-500';

  return (
    <section
      className="elevated-card p-6"
      aria-label="See How Small Changes Protect Your Family"
    >
      <div className="mb-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            See How Small Changes Protect Your Family
          </h2>
          <p className="text-xs text-slate-600">
            Flip the switches below to see how simple habits cut smoke inhaled and daily pollution.
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          disabled={!anyActive}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 sm:self-auto"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Toggles</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 5 Toggles */}
        <div className="space-y-3 lg:col-span-7">
          {rows.map((row) => (
            <div
              key={row.key}
              className={`rounded-2xl border p-4 transition ${
                row.checked
                  ? 'border-emerald-400 bg-emerald-50/70'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900">{row.title}</div>
                  <p className="mt-0.5 text-xs font-medium text-emerald-700">
                    {row.summary}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={row.checked}
                  aria-label={row.title}
                  onClick={() => toggleField(row.key)}
                  className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                    row.checked
                      ? 'border-emerald-600 bg-emerald-600'
                      : 'border-slate-300 bg-slate-200'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      row.checked ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {row.key === 'commuteSwap' &&
                row.checked &&
                !result.alreadyLowEmissionTransit && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-emerald-200/70 pt-2.5">
                    <span className="mr-1 text-[11px] font-medium text-slate-600">
                      Swap target:
                    </span>
                    {(['metro', 'carpool', 'wfh'] as TargetCommuteSwap[]).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setTargetSwap(opt)}
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                          toggles.targetCommuteSwap === opt
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {TARGET_SWAP_LABELS[opt]}
                      </button>
                    ))}
                  </div>
                )}

              <ExpandableDetail label="Details" className="mt-2">
                {row.detail}
              </ExpandableDetail>
            </div>
          ))}
        </div>

        {/* 3 Big Live Readouts */}
        <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
          {/* Metric 1: Cigarette Equivalent */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Shield className="h-3.5 w-3.5 text-emerald-600" />
                24h Cigarette Dose
              </span>
              {result.cigaretteDropPct > 0 && (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200 bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  <ArrowDownRight className="h-3.5 w-3.5" />
                  ↓ {result.cigaretteDropPct}%
                </span>
              )}
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="tabular-nums text-4xl font-extrabold text-slate-900"
                data-testid="sim-cigarettes"
              >
                {animatedCigs.toFixed(1)}
              </span>
              <span className="text-sm font-medium text-slate-600">cig/day</span>
              <span className="ml-auto text-xs text-slate-500 tabular-nums">
                Baseline: {result.baselineCigarettes.toFixed(1)}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 tabular-nums">
              24h average PM2.5: {result.dailyAvgPm25} µg/m³ (indoors {result.indoorPm25} µg/m³)
            </p>
          </div>

          {/* Metric 2: CO2 Avoided */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Leaf className="h-3.5 w-3.5 text-emerald-600" />
              Daily CO₂ Avoided
            </div>
            {result.alreadyLowEmissionTransit ? (
              <div className="mt-2">
                <div
                  className="text-base font-bold text-emerald-700"
                  data-testid="sim-co2"
                >
                  0 kg — you're already on low-emission transit
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  Your baseline ({COMMUTE_MODE_LABELS[baselineCommuteMode]}) already avoids tailpipe emissions.
                </p>
              </div>
            ) : (
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className="tabular-nums text-4xl font-extrabold text-slate-900"
                  data-testid="sim-co2"
                >
                  {animatedCo2.toFixed(2)}
                </span>
                <span className="text-sm font-medium text-slate-600">kg CO₂/day</span>
                {result.co2AvoidedKgPerDay > 0 && (
                  <span className="ml-auto text-xs font-semibold text-emerald-700 tabular-nums">
                    ~{Math.round(result.co2AvoidedKgPerDay * 22)} kg/month
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Metric 3: Clean Air Score */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <Gauge className="h-3.5 w-3.5 text-emerald-600" />
                Clean Air Score
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                Baseline: {result.baselineScore}/100
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-2">
              <span
                className="tabular-nums text-4xl font-extrabold text-slate-900"
                data-testid="sim-score"
              >
                {animatedScore}
              </span>
              <span className="text-sm font-medium text-slate-600">/ 100</span>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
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
