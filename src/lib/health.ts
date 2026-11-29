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

export type WindowActivityStatus = 'active' | 'upcoming' | 'passed';

/** Current wall-clock hour (0–23) in Asia/Kolkata (IST). */
export function getCurrentIstHour(): number {
  try {
    const formatted = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hourCycle: 'h23',
    }).format(new Date());
    const parsed = Number.parseInt(formatted, 10);
    if (Number.isFinite(parsed)) {
      return parsed === 24 ? 0 : Math.max(0, Math.min(23, parsed));
    }
  } catch {
    // Fallback to fixed +05:30 IST offset.
  }
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.getUTCHours();
}

/**
 * Classifies a whole-hour [windowStartHour, windowEndHour) block relative to `currentIstHour`,
 * properly handling midnight wrap-around such as 9:00 PM – 12:00 AM (21..24 / 21..0) or 11:00 PM – 2:00 AM (23..2).
 */
export function getWindowStatus(
  windowStartHour: number,
  windowEndHour: number,
  currentIstHour: number,
): WindowActivityStatus {
  const start = ((Math.floor(windowStartHour) % 24) + 24) % 24;
  const rawEnd = Math.floor(windowEndHour);
  const endMod = ((rawEnd % 24) + 24) % 24;
  const curr = ((Math.floor(currentIstHour) % 24) + 24) % 24;

  // Compute duration within 1..24 hours.
  const duration =
    rawEnd === 24 && start < 24
      ? 24 - start
      : ((endMod - start + 24) % 24) || 3;

  const offsetFromStart = (curr - start + 24) % 24;
  if (offsetFromStart < duration) {
    return 'active';
  }

  // Same-day non-wrapping window (or ends cleanly at midnight, i.e., start + duration <= 24).
  if (start + duration <= 24) {
    return curr < start ? 'upcoming' : 'passed';
  }

  // Overnight wrap-around window (e.g., 23..2 or 22..1):
  // Hours right after wrap endMod (e.g., 2 AM - 5 AM) are considered "passed"; daytime/evening before start is "upcoming".
  const endHourAfterMidnight = (start + duration) % 24;
  const hoursAfterEnd = (curr - endHourAfterMidnight + 24) % 24;
  return hoursAfterEnd <= 4 ? 'passed' : 'upcoming';
}

export function getWorstWindowSubtitle(worstStartHour: number): string {
  const h = ((Math.floor(worstStartHour) % 24) + 24) % 24;
  if (h >= 18 || h <= 4) {
    return 'Cool night air & low wind trap smog near ground level.';
  }
  if (h >= 5 && h <= 10) {
    return 'Morning traffic & cool air trap smog near ground level.';
  }
  return "Peak pollution hours based on today's live 24-hour forecast.";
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
      explainer: getWorstWindowSubtitle(extractIstHour(fallbackWindow.startTime)),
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

  const bestWindow = buildWindowSummary(hourly24, bestStart, windowSize);
  const worstWindow = buildWindowSummary(hourly24, worstStart, windowSize);

  return {
    bestWindow,
    worstWindow,
    explainer: getWorstWindowSubtitle(extractIstHour(worstWindow.startTime)),
  };
}

/** Backwards-compatible alias for `computeSafeWindow`. */
export const detectSafeVentilationWindows = computeSafeWindow;

export interface ActivityHourBound {
  startHour: number;
  endHour: number;
}

export type ActivityWindowKey =
  | 'openWindows'
  | 'morningWalk'
  | 'eveningWalk'
  | 'walk'
  | 'kidsMorning'
  | 'kidsAfternoon'
  | 'kids'
  | 'balcony';

export const ACTIVITY_TIME_BOUNDS: Record<ActivityWindowKey, readonly ActivityHourBound[]> = {
  openWindows: [{ startHour: 10, endHour: 17 }],
  morningWalk: [{ startHour: 6, endHour: 9 }],
  eveningWalk: [{ startHour: 17, endHour: 20 }],
  walk: [
    { startHour: 6, endHour: 9 },
    { startHour: 17, endHour: 20 },
  ],
  kidsMorning: [{ startHour: 8, endHour: 11 }],
  kidsAfternoon: [{ startHour: 16, endHour: 19 }],
  kids: [
    { startHour: 8, endHour: 11 },
    { startHour: 16, endHour: 19 },
  ],
  balcony: [{ startHour: 9, endHour: 17 }],
};

/**
 * Finds the lowest-PM2.5 contiguous whole-hour window strictly inside `bounds`.
 * Evaluates 3-hour blocks first (falling back to 2-hour or 1-hour blocks if clipped at edges).
 */
export function findBestActivityWindow(
  hourly24: HourlyPoint[],
  bounds: readonly ActivityHourBound[],
  preferredSpanHours = 3,
): VentilationWindow {
  const safeBounds = bounds.length > 0 ? bounds : ACTIVITY_TIME_BOUNDS.openWindows;

  if (Array.isArray(hourly24) && hourly24.length > 0) {
    for (let span = Math.max(1, preferredSpanHours); span >= 1; span--) {
      let bestStart = -1;
      let bestAvg = Number.POSITIVE_INFINITY;

      for (let i = 0; i <= hourly24.length - span; i++) {
        const firstHour = extractIstHour(hourly24[i].time);
        const lastHour = extractIstHour(hourly24[i + span - 1].time);

        const matchingBound = safeBounds.some(
          (b) =>
            firstHour >= b.startHour &&
            lastHour < b.endHour &&
            lastHour - firstHour === span - 1,
        );
        if (!matchingBound) continue;

        let contiguous = true;
        let sum = 0;
        for (let k = 0; k < span; k++) {
          const expectedHour = firstHour + k;
          if (extractIstHour(hourly24[i + k].time) !== expectedHour) {
            contiguous = false;
            break;
          }
          sum += safePositiveNumber(hourly24[i + k].pm2_5, 'hourly.pm2_5');
        }
        if (!contiguous) continue;

        const avg = sum / span;
        if (avg < bestAvg) {
          bestAvg = avg;
          bestStart = i;
        }
      }

      if (bestStart >= 0) {
        return buildWindowSummary(hourly24, bestStart, span);
      }
    }
  }

  const fb = safeBounds[0];
  const fbStart = ((Math.floor(fb.startHour) % 24) + 24) % 24;
  const fbEnd = Math.min(fb.endHour, fbStart + preferredSpanHours);
  const startLabel = `${formatHour12(fbStart)} IST`;
  const endLabel = `${formatHour12(fbEnd)} IST`;
  const pad = (n: number) => String(n % 24).padStart(2, '0');
  return {
    startTime: `2026-11-29T${pad(fbStart)}:00`,
    endTime: `2026-11-29T${pad(Math.max(fbStart, fbEnd - 1))}:00`,
    startLabel,
    endLabel,
    rangeLabel: `${formatHour12(fbStart)} – ${formatHour12(fbEnd)} IST`,
    avgPm25: 90,
    cpcbAqi: 200,
    category: 'Moderate',
    color: '#eab308',
  };
}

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
