import type {
  CpcbCategory,
  CpcbResult,
  GrapStageInfo,
  PollutantConcentrations,
  PollutantKey,
} from './types';

interface BreakpointBand {
  cLo: number;
  cHi: number;
  aqiLo: number;
  aqiHi: number;
}

/**
 * Continuous upper-bound matching bands for CPCB National AQI (NAQI).
 * Using `cLo` equal to the previous band's `cHi` eliminates decimal gaps
 * (e.g. PM2.5 = 30.6 or CO = 1.05 mg/m³) so sub-index computation never produces NaN.
 */
const CPCB_BREAKPOINTS: Record<PollutantKey, BreakpointBand[]> = {
  pm2_5: [
    { cLo: 0, cHi: 30, aqiLo: 0, aqiHi: 50 },
    { cLo: 30, cHi: 60, aqiLo: 51, aqiHi: 100 },
    { cLo: 60, cHi: 90, aqiLo: 101, aqiHi: 200 },
    { cLo: 90, cHi: 120, aqiLo: 201, aqiHi: 300 },
    { cLo: 120, cHi: 250, aqiLo: 301, aqiHi: 400 },
  ],
  pm10: [
    { cLo: 0, cHi: 50, aqiLo: 0, aqiHi: 50 },
    { cLo: 50, cHi: 100, aqiLo: 51, aqiHi: 100 },
    { cLo: 100, cHi: 250, aqiLo: 101, aqiHi: 200 },
    { cLo: 250, cHi: 350, aqiLo: 201, aqiHi: 300 },
    { cLo: 350, cHi: 430, aqiLo: 301, aqiHi: 400 },
  ],
  nitrogen_dioxide: [
    { cLo: 0, cHi: 40, aqiLo: 0, aqiHi: 50 },
    { cLo: 40, cHi: 80, aqiLo: 51, aqiHi: 100 },
    { cLo: 80, cHi: 180, aqiLo: 101, aqiHi: 200 },
    { cLo: 180, cHi: 280, aqiLo: 201, aqiHi: 300 },
    { cLo: 280, cHi: 400, aqiLo: 301, aqiHi: 400 },
  ],
  ozone: [
    { cLo: 0, cHi: 50, aqiLo: 0, aqiHi: 50 },
    { cLo: 50, cHi: 100, aqiLo: 51, aqiHi: 100 },
    { cLo: 100, cHi: 168, aqiLo: 101, aqiHi: 200 },
    { cLo: 168, cHi: 208, aqiLo: 201, aqiHi: 300 },
    { cLo: 208, cHi: 748, aqiLo: 301, aqiHi: 400 },
  ],
  sulphur_dioxide: [
    { cLo: 0, cHi: 40, aqiLo: 0, aqiHi: 50 },
    { cLo: 40, cHi: 80, aqiLo: 51, aqiHi: 100 },
    { cLo: 80, cHi: 380, aqiLo: 101, aqiHi: 200 },
    { cLo: 380, cHi: 800, aqiLo: 201, aqiHi: 300 },
    { cLo: 800, cHi: 1600, aqiLo: 301, aqiHi: 400 },
  ],
  // Breakpoints for CO are in mg/m³.
  carbon_monoxide: [
    { cLo: 0, cHi: 1, aqiLo: 0, aqiHi: 50 },
    { cLo: 1, cHi: 2, aqiLo: 51, aqiHi: 100 },
    { cLo: 2, cHi: 10, aqiLo: 101, aqiHi: 200 },
    { cLo: 10, cHi: 17, aqiLo: 201, aqiHi: 300 },
    { cLo: 17, cHi: 34, aqiLo: 301, aqiHi: 400 },
  ],
};

export const POLLUTANT_LABELS: Record<PollutantKey, string> = {
  pm2_5: 'PM2.5',
  pm10: 'PM10',
  nitrogen_dioxide: 'NO₂',
  ozone: 'O₃',
  sulphur_dioxide: 'SO₂',
  carbon_monoxide: 'CO',
};

export const CPCB_CATEGORY_META: Record<
  CpcbCategory,
  { color: string; textClass: string; badgeClass: string; ringColor: string }
> = {
  Good: {
    color: '#10b981',
    textClass: 'text-emerald-400',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    ringColor: '#10b981',
  },
  Satisfactory: {
    color: '#84cc16',
    textClass: 'text-lime-400',
    badgeClass: 'bg-lime-500/15 text-lime-300 border-lime-500/30',
    ringColor: '#84cc16',
  },
  Moderate: {
    color: '#eab308',
    textClass: 'text-yellow-400',
    badgeClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    ringColor: '#eab308',
  },
  Poor: {
    color: '#f97316',
    textClass: 'text-orange-400',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
    ringColor: '#f97316',
  },
  'Very Poor': {
    color: '#ef4444',
    textClass: 'text-red-400',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30',
    ringColor: '#ef4444',
  },
  Severe: {
    color: '#7f1d1d',
    textClass: 'text-rose-300',
    badgeClass: 'bg-[#7f1d1d]/60 text-rose-100 border-rose-500/40',
    ringColor: '#b91c1c',
  },
};

export function safePositiveNumber(value: unknown, fieldName = 'input'): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    if (import.meta.env?.DEV) {
      console.warn(`[MASX] Invalid numeric ${fieldName}:`, value);
    }
    return 0;
  }
  return Math.max(0, value);
}

/**
 * Compute CPCB NAQI sub-index for a single pollutant.
 * Note: carbon_monoxide concentration MUST be passed in mg/m³.
 * Concentrations above the top band extrapolate linearly using the 301–400 band slope.
 */
export function computePollutantSubIndex(
  pollutant: PollutantKey,
  concentration: number,
): number {
  const c = safePositiveNumber(concentration, pollutant);
  const bands = CPCB_BREAKPOINTS[pollutant];

  for (const band of bands) {
    if (c <= band.cHi) {
      const span = band.cHi - band.cLo;
      if (span <= 0) return band.aqiLo;
      const raw = band.aqiLo + ((c - band.cLo) * (band.aqiHi - band.aqiLo)) / span;
      return Math.round(raw);
    }
  }

  const lastBand = bands[bands.length - 1];
  const lastSpan = lastBand.cHi - lastBand.cLo;
  const raw = 401 + ((c - lastBand.cHi) / lastSpan) * 99;
  return Math.round(raw);
}

export function getCpcbCategory(aqi: number): { category: CpcbCategory; color: string } {
  const safeAqi = safePositiveNumber(aqi, 'aqi');
  if (safeAqi <= 50) return { category: 'Good', color: CPCB_CATEGORY_META.Good.color };
  if (safeAqi <= 100) {
    return { category: 'Satisfactory', color: CPCB_CATEGORY_META.Satisfactory.color };
  }
  if (safeAqi <= 200) {
    return { category: 'Moderate', color: CPCB_CATEGORY_META.Moderate.color };
  }
  if (safeAqi <= 300) return { category: 'Poor', color: CPCB_CATEGORY_META.Poor.color };
  if (safeAqi <= 400) {
    return { category: 'Very Poor', color: CPCB_CATEGORY_META['Very Poor'].color };
  }
  return { category: 'Severe', color: CPCB_CATEGORY_META.Severe.color };
}

/**
 * CAQM GRAP stage mapping using Revised GRAP Schedule dated 29 Sept 2026.
 */
export function getGrapStage(aqi: number): GrapStageInfo | null {
  const safeAqi = safePositiveNumber(aqi, 'aqi');
  const note = 'Indicative only. Formal invocation requires an official CAQM order.';

  if (safeAqi <= 200) return null;
  if (safeAqi <= 300) {
    return {
      stage: 'Stage I',
      label: 'Stage I (Poor)',
      summary: 'Dust control, anti-smog guns at construction sites & PUC enforcement.',
      note,
      badgeColor: '#f97316',
    };
  }
  if (safeAqi <= 400) {
    return {
      stage: 'Stage II',
      label: 'Stage II (Very Poor)',
      summary: 'Staggered office timings & enhanced public transit (CAQM Sept 2026 Revised Schedule).',
      note,
      badgeColor: '#ef4444',
    };
  }
  if (safeAqi <= 450) {
    return {
      stage: 'Stage III',
      label: 'Stage III (Severe)',
      summary: 'WFH / hybrid school advisories & non-essential BS-III/IV restrictions (CAQM Sept 2026 Revised Schedule).',
      note,
      badgeColor: '#b91c1c',
    };
  }
  return {
    stage: 'Stage IV',
    label: 'Stage IV (Severe+ Emergency)',
    summary: 'Emergency curbs: truck entry ban, school closures & odd-even/WFH triggers.',
    note,
    badgeColor: '#7f1d1d',
  };
}

/**
 * Compute overall CPCB National AQI from Open-Meteo pollutant concentrations.
 * Converts carbon_monoxide from µg/m³ to mg/m³ internally.
 */
export function computeCpcbAqi(pollutants: PollutantConcentrations): CpcbResult {
  const pm25 = safePositiveNumber(pollutants.pm2_5, 'pm2_5');
  const pm10 = safePositiveNumber(pollutants.pm10, 'pm10');
  const no2 = safePositiveNumber(pollutants.nitrogen_dioxide, 'nitrogen_dioxide');
  const o3 = safePositiveNumber(pollutants.ozone, 'ozone');
  const so2 = safePositiveNumber(pollutants.sulphur_dioxide, 'sulphur_dioxide');
  const coMgM3 = safePositiveNumber(pollutants.carbon_monoxide_ugm3, 'carbon_monoxide') / 1000;

  const subIndices: Record<PollutantKey, number> = {
    pm2_5: computePollutantSubIndex('pm2_5', pm25),
    pm10: computePollutantSubIndex('pm10', pm10),
    nitrogen_dioxide: computePollutantSubIndex('nitrogen_dioxide', no2),
    ozone: computePollutantSubIndex('ozone', o3),
    sulphur_dioxide: computePollutantSubIndex('sulphur_dioxide', so2),
    carbon_monoxide: computePollutantSubIndex('carbon_monoxide', coMgM3),
  };

  let dominantPollutant: PollutantKey = 'pm2_5';
  let maxSubIndex = subIndices.pm2_5;

  (Object.keys(subIndices) as PollutantKey[]).forEach((key) => {
    if (subIndices[key] > maxSubIndex) {
      maxSubIndex = subIndices[key];
      dominantPollutant = key;
    }
  });

  const { category, color } = getCpcbCategory(maxSubIndex);

  return {
    aqi: maxSubIndex,
    displayCappedAqi: Math.min(500, maxSubIndex),
    category,
    color,
    dominantPollutant,
    dominantLabel: POLLUTANT_LABELS[dominantPollutant],
    subIndices,
    grapStage: getGrapStage(maxSubIndex),
  };
}
