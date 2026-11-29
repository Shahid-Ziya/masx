import { computePollutantSubIndex, getCpcbCategory, safePositiveNumber } from './aqi';
import type {
  CommuteMode,
  HourlyPoint,
  SafeWindowAnalysis,
  TargetCommuteSwap,
  VentilationWindow,
} from './types';

export const CO2_FACTORS_KG_PER_KM: Record<CommuteMode, number> = {
  'petrol-2w': 0.045,
  'petrol-car': 0.14,
  'diesel-car': 0.16,
  metro: 0.02,
  carpool: 0.07,
  wfh: 0,
};

export const COMMUTE_MODE_LABELS: Record<CommuteMode, string> = {
  'petrol-2w': 'Petrol 2-Wheeler',
  'petrol-car': 'Petrol Car',
  'diesel-car': 'Diesel Car',
  metro: 'Metro / Rail',
  carpool: 'Carpool (2p)',
  wfh: 'Work From Home',
};

export const TARGET_SWAP_LABELS: Record<TargetCommuteSwap, string> = {
  metro: 'Metro',
  carpool: 'Carpool',
  wfh: 'WFH',
};

/**
 * Berkeley Earth cigarette equivalent from RAW PM2.5 (µg/m³).
 * Formula: 1 cigarette/day ≈ 22 µg/m³ over 24h exposure.
 */
export function computeCigarettesPerDay(pm25Ugm3: number): number {
  const safePm = safePositiveNumber(pm25Ugm3, 'pm25Ugm3');
  return Number((safePm / 22).toFixed(1));
}

export function extractIstHour(isoTimestamp: string): number {
  const match = /T(\d{2}):/.exec(isoTimestamp);
  if (!match) return 0;
  const h = Number.parseInt(match[1], 10);
  return Number.isFinite(h) ? h % 24 : 0;
}

export function formatHour12(hour24: number): string {
  const normalized = ((Math.floor(hour24) % 24) + 24) % 24;
  const suffix = normalized >= 12 ? 'PM' : 'AM';
  const h12 = normalized % 12 === 0 ? 12 : normalized % 12;
  return `${h12}:00 ${suffix}`;
}

export function formatCompactHour(isoTimestamp: string): string {
  const h = extractIstHour(isoTimestamp);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

function buildWindowSummary(
  hourly24: HourlyPoint[],
  startIdx: number,
  windowSize: number,
): VentilationWindow {
  const slice = hourly24.slice(startIdx, startIdx + windowSize);
  const sum = slice.reduce((acc, pt) => acc + safePositiveNumber(pt.pm2_5, 'hourly.pm2_5'), 0);
  const avgPm25 = Number((sum / Math.max(1, slice.length)).toFixed(1));
  const cpcbAqi = computePollutantSubIndex('pm2_5', avgPm25);
  const { category, color } = getCpcbCategory(cpcbAqi);

  const startHour = extractIstHour(slice[0].time);
  const endHour = (startHour + slice.length) % 24;
  const startLabel = `${formatHour12(startHour)} IST`;
  const endLabel = `${formatHour12(endHour)} IST`;

  return {
    startTime: slice[0].time,
    endTime: slice[slice.length - 1].time,
    startLabel,
    endLabel,
    rangeLabel: `${formatHour12(startHour)} – ${formatHour12(endHour)} IST`,
    avgPm25,
    cpcbAqi,
    category,
    color,
  };
}

/**
 * Dynamically scans all hours of `hourly24` using a 3-hour rolling PM2.5 average
 * to find the cleanest (`bestWindow`) and dirtiest (`worstWindow`) 3-hour blocks.
 * Falls back to an emergency default only when `hourly24` is empty.
 */
export function computeSafeWindow(hourly24: HourlyPoint[]): SafeWindowAnalysis {
  if (!Array.isArray(hourly24) || hourly24.length === 0) {
    const fallbackWindow: VentilationWindow = {
      startTime: '2026-11-27T13:00',
      endTime: '2026-11-27T15:00',
      startLabel: '1:00 PM IST',
      endLabel: '4:00 PM IST',
      rangeLabel: '1:00 PM – 4:00 PM IST',
      avgPm25: 90,
      cpcbAqi: 200,
      category: 'Moderate',
      color: '#eab308',
    };
    return {
      bestWindow: fallbackWindow,
      worstWindow: fallbackWindow,
      explainer:
        'Cold morning air traps smoke near the ground (overnight mixing height drops to ~80–150m).',
    };
  }

  const windowSize = Math.min(3, hourly24.length);
  let bestStart = 0;
  let worstStart = 0;
  let bestAvg = Number.POSITIVE_INFINITY;
  let worstAvg = Number.NEGATIVE_INFINITY;

  for (let i = 0; i <= hourly24.length - windowSize; i++) {
    let sum = 0;
    for (let j = 0; j < windowSize; j++) {
      sum += safePositiveNumber(hourly24[i + j].pm2_5, 'hourly.pm2_5');
    }
    const avg = sum / windowSize;
    if (avg < bestAvg) {
      bestAvg = avg;
      bestStart = i;
    }
    if (avg > worstAvg) {
      worstAvg = avg;
      worstStart = i;
    }
  }

  return {
    bestWindow: buildWindowSummary(hourly24, bestStart, windowSize),
    worstWindow: buildWindowSummary(hourly24, worstStart, windowSize),
    explainer:
      'Cold morning air traps smoke near the ground (overnight mixing height drops to ~80–150m).',
  };
}

/** Backwards-compatible alias for `computeSafeWindow`. */
export const detectSafeVentilationWindows = computeSafeWindow;

export function computeCo2AvoidedKgPerDay(
  baselineMode: CommuteMode,
  targetSwap: TargetCommuteSwap,
  commuteKm: number,
  enabled: boolean,
): { co2AvoidedKgPerDay: number; alreadyLowEmissionTransit: boolean } {
  const safeKm = safePositiveNumber(commuteKm, 'commuteKm');
  const alreadyLowEmissionTransit = baselineMode === 'metro' || baselineMode === 'wfh';

  if (!enabled || alreadyLowEmissionTransit) {
    return { co2AvoidedKgPerDay: 0, alreadyLowEmissionTransit };
  }

  const baselineFactor = CO2_FACTORS_KG_PER_KM[baselineMode];
  const newFactor = CO2_FACTORS_KG_PER_KM[targetSwap];
  const co2 = Math.max(0, (baselineFactor - newFactor) * safeKm * 2);

  return {
    co2AvoidedKgPerDay: Number(co2.toFixed(2)),
    alreadyLowEmissionTransit: false,
  };
}
