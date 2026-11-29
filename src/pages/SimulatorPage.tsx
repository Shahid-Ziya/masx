import { Cigarette, TrainFront } from 'lucide-react';
import { ExpandableDetail } from '../components/ExpandableDetail';
import { Simulator } from '../components/Simulator';
import type {
  CommuteMode,
  SafeWindowAnalysis,
  SimulatorResult,
  SimulatorToggles,
} from '../lib/types';

interface SimulatorPageProps {
  result: SimulatorResult;
  toggles: SimulatorToggles;
  baselineCommuteMode: CommuteMode;
  commuteKm: number;
  safeWindow: SafeWindowAnalysis;
  livePm25: number;
  onChangeToggles: (next: SimulatorToggles) => void;
  onReset: () => void;
}

interface CommuteShowdownRow {
  id: string;
  mode: string;
  co2FactorKgPerKm: number;
  exposureMult: number;
  note: string;
}

const COMMUTE_SHOWDOWN_MODES: CommuteShowdownRow[] = [
  {
    id: 'petrol-2w',
    mode: 'Petrol 2-Wheeler',
    co2FactorKgPerKm: 0.045,
    exposureMult: 1.25,
    note: 'Open roadside exhaust zone',
  },
  {
    id: 'open-auto',
    mode: 'Open Auto',
    co2FactorKgPerKm: 0.06,
    exposureMult: 1.15,
    note: 'Semi-open cabin in traffic',
  },
  {
    id: 'petrol-car',
    mode: 'Petrol Car',
    co2FactorKgPerKm: 0.14,
    exposureMult: 0.75,
    note: 'Closed cabin AC recirculation',
  },
  {
    id: 'metro',
    mode: 'Metro',
    co2FactorKgPerKm: 0.02,
    exposureMult: 0.4,
    note: 'Air-conditioned rail off-road',
  },
  {
    id: 'wfh',
    mode: 'Work From Home',
    co2FactorKgPerKm: 0,
    exposureMult: 0,
    note: 'Zero road travel or commute CO₂',
  },
];

export function SimulatorPage({
  result,
  toggles,
  baselineCommuteMode,
  commuteKm,
  safeWindow,
  livePm25,
  onChangeToggles,
  onReset,
}: SimulatorPageProps) {
  const baselinePacks = Number(((result.baselineCigarettes * 30) / 20).toFixed(1));
  const withHabitsPacks = Number(((result.cigarettes * 30) / 20).toFixed(1));
  const avoidedPct =
    result.baselineCigarettes > 0
      ? Math.max(
          0,
          Math.round(
            ((result.baselineCigarettes - result.cigarettes) /
              result.baselineCigarettes) *
              100,
          ),
        )
      : 0;

  const roundTripKm = Math.max(0, commuteKm) * 2;
  const maxBarPacks = Math.max(1, baselinePacks);
  const habitsWidthPct = Math.min(100, Math.round((withHabitsPacks / maxBarPacks) * 100));

  return (
    <div className="space-y-8">
      {/* 5-Toggle Choice-to-Impact Simulator */}
      <Simulator
        result={result}
        toggles={toggles}
        baselineCommuteMode={baselineCommuteMode}
        commuteKm={commuteKm}
        safeWindow={safeWindow}
        livePm25={livePm25}
        onChangeToggles={onChangeToggles}
        onReset={onReset}
      />

      {/* 30-Day Cigarette-Equivalent Exposure Projection Card */}
      <section
        className="elevated-card p-6"
        aria-label="30-Day Cigarette-Equivalent Exposure"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
              <Cigarette className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                30-Day Cigarette-Equivalent Exposure
              </h2>
              <p className="text-xs text-slate-600">
                See how one month of your simulator choices compares to doing nothing (20 cigarettes = 1 pack).
              </p>
            </div>
          </div>

          <span className="inline-flex self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 sm:self-auto">
            {avoidedPct}% exposure reduced
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
              <span>Without Protection (Baseline)</span>
              <span className="tabular-nums font-bold text-slate-900">
                {baselinePacks} packs/month
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200">
              <div className="h-full w-full rounded-full bg-rose-500" />
            </div>
            <p className="mt-2 text-xs text-slate-500 tabular-nums">
              {result.baselineCigarettes.toFixed(1)} cig/day × 30 days
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-semibold text-emerald-900">
              <span>With Your Habits</span>
              <span className="tabular-nums font-bold text-emerald-900">
                {withHabitsPacks} packs/month
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-emerald-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.max(4, habitsWidthPct)}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-emerald-800 tabular-nums">
              {result.cigarettes.toFixed(1)} cig/day × 30 days ({avoidedPct}% lower)
            </p>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Illustrative PM2.5 exposure equivalence (22 µg/m³ ≈ 1 cig/day), not actual tobacco smoking or clinical lung-damage prediction.
        </p>
      </section>

      {/* Indian Commute Showdown */}
      <section className="elevated-card p-6" aria-label="Indian Commute Showdown">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <TrainFront className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Indian Commute Showdown
              </h2>
              <p className="text-xs text-slate-600">
                Comparing your {roundTripKm} km round-trip daily commute ({commuteKm} km one-way) at today's PM2.5 ({livePm25.toFixed(0)} µg/m³).
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {COMMUTE_SHOWDOWN_MODES.map((row) => {
            const co2Daily = Number((row.co2FactorKgPerKm * roundTripKm).toFixed(2));
            const commutePm25 = Number((livePm25 * row.exposureMult).toFixed(1));
            const isCleanest = row.id === 'metro' || row.id === 'wfh';

            return (
              <div
                key={row.id}
                className={`rounded-2xl border p-4 ${
                  isCleanest
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50'
                }`}
              >
                <div className="text-sm font-bold text-slate-900">{row.mode}</div>
                <p className="mt-0.5 text-[11px] text-slate-500">{row.note}</p>

                <div className="mt-3 space-y-1.5 border-t border-slate-200/80 pt-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Commute PM2.5</span>
                    <span className="tabular-nums font-bold text-slate-900">
                      {commutePm25} µg/m³
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Daily CO₂</span>
                    <span className="tabular-nums font-bold text-slate-900">
                      {co2Daily} kg
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <ExpandableDetail label="Details (Estimate Assumptions)" className="mt-4">
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-800">
              Commute Showdown Assumptions ({roundTripKm} km/day round-trip)
            </p>
            <p>
              • Per-passenger-km CO₂ factors (kg/km): Petrol 2-Wheeler (0.045), Open Auto (0.060, single/shared urban occupancy), Petrol Car (0.140, solo driver), Metro (0.020), Work From Home (0).
            </p>
            <p>
              • Mode exposure multipliers vs ambient PM2.5: Petrol 2-Wheeler (1.25× roadside plume), Open Auto (1.15×), Petrol Car (0.75× closed cabin), Metro (0.40× filtered transit), Work From Home (0× commute exposure and 0 CO₂).
            </p>
          </div>
        </ExpandableDetail>
      </section>
    </div>
  );
}
