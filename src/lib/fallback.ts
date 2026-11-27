import { computeCpcbAqi, computePollutantSubIndex, getCpcbCategory } from './aqi';
import {
  computeCigarettesPerDay,
  detectSafeVentilationWindows,
  formatCompactHour,
} from './health';
import type {
  AirQualitySnapshot,
  CityLocation,
  CityPreset,
  HourlyPoint,
  PollutantConcentrations,
  WeatherSnapshot,
} from './types';

export interface CitySeed {
  city: CityLocation;
  pollutants: PollutantConcentrations;
  usAqi: number;
  weather: WeatherSnapshot;
}

export const PRESET_CITIES: Record<CityPreset, CitySeed> = {
  Delhi: {
    city: { name: 'Delhi', region: 'NCT Delhi', latitude: 28.6139, longitude: 77.209 },
    pollutants: {
      pm2_5: 214,
      pm10: 332,
      nitrogen_dioxide: 72,
      ozone: 42,
      sulphur_dioxide: 19,
      carbon_monoxide_ugm3: 2400,
    },
    usAqi: 264,
    weather: { temperatureC: 17.4, humidityPct: 69, windKmh: 4.8 },
  },
  Noida: {
    city: { name: 'Noida', region: 'Uttar Pradesh', latitude: 28.5355, longitude: 77.391 },
    pollutants: {
      pm2_5: 202,
      pm10: 318,
      nitrogen_dioxide: 66,
      ozone: 44,
      sulphur_dioxide: 18,
      carbon_monoxide_ugm3: 2200,
    },
    usAqi: 252,
    weather: { temperatureC: 17.1, humidityPct: 71, windKmh: 4.5 },
  },
  Patna: {
    city: { name: 'Patna', region: 'Bihar', latitude: 25.5941, longitude: 85.1376 },
    pollutants: {
      pm2_5: 176,
      pm10: 284,
      nitrogen_dioxide: 54,
      ozone: 49,
      sulphur_dioxide: 16,
      carbon_monoxide_ugm3: 1950,
    },
    usAqi: 226,
    weather: { temperatureC: 18.6, humidityPct: 73, windKmh: 5.9 },
  },
  Kolkata: {
    city: { name: 'Kolkata', region: 'West Bengal', latitude: 22.5726, longitude: 88.3639 },
    pollutants: {
      pm2_5: 118,
      pm10: 198,
      nitrogen_dioxide: 58,
      ozone: 53,
      sulphur_dioxide: 15,
      carbon_monoxide_ugm3: 1480,
    },
    usAqi: 183,
    weather: { temperatureC: 22.4, humidityPct: 66, windKmh: 7.4 },
  },
  Mumbai: {
    city: { name: 'Mumbai', region: 'Maharashtra', latitude: 19.076, longitude: 72.8777 },
    pollutants: {
      pm2_5: 68,
      pm10: 138,
      nitrogen_dioxide: 46,
      ozone: 58,
      sulphur_dioxide: 14,
      carbon_monoxide_ugm3: 980,
    },
    usAqi: 157,
    weather: { temperatureC: 27.8, humidityPct: 64, windKmh: 12.6 },
  },
  Bengaluru: {
    city: { name: 'Bengaluru', region: 'Karnataka', latitude: 12.9716, longitude: 77.5946 },
    pollutants: {
      pm2_5: 42,
      pm10: 78,
      nitrogen_dioxide: 34,
      ozone: 62,
      sulphur_dioxide: 9,
      carbon_monoxide_ugm3: 720,
    },
    usAqi: 117,
    weather: { temperatureC: 23.1, humidityPct: 59, windKmh: 11.4 },
  },
  Lucknow: {
    city: { name: 'Lucknow', region: 'Uttar Pradesh', latitude: 26.8467, longitude: 80.9462 },
    pollutants: {
      pm2_5: 168,
      pm10: 264,
      nitrogen_dioxide: 56,
      ozone: 47,
      sulphur_dioxide: 17,
      carbon_monoxide_ugm3: 1850,
    },
    usAqi: 218,
    weather: { temperatureC: 18.1, humidityPct: 71, windKmh: 5.5 },
  },
};

export const PRESET_CITY_LIST: CityPreset[] = [
  'Delhi',
  'Noida',
  'Patna',
  'Kolkata',
  'Mumbai',
  'Bengaluru',
  'Lucknow',
];

/**
 * Diurnal winter inversion curve multipliers by IST hour (0..23).
 * Morning (06-09 IST) and late evening (21-23 IST) trap smog near ground level;
 * afternoon (13-16 IST) lifts the boundary layer for the cleanest ventilation window.
 */
const DIURNAL_PM25_MULTIPLIER: number[] = [
  1.12, 1.09, 1.06, 1.04, 1.05, 1.11,
  1.22, 1.31, 1.27, 1.12, 0.94, 0.78,
  0.65, 0.56, 0.54, 0.58, 0.69, 0.84,
  0.98, 1.09, 1.18, 1.24, 1.22, 1.17,
];

function getCurrentIstParts(): { dateStr: string; hour: number } {
  const now = new Date();
  const istMs = now.getTime() + 5.5 * 60 * 60 * 1000;
  const ist = new Date(istMs);
  const year = ist.getUTCFullYear();
  const month = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const day = String(ist.getUTCDate()).padStart(2, '0');
  const hour = ist.getUTCHours();
  return { dateStr: `${year}-${month}-${day}`, hour };
}

function addHoursIst(baseDateStr: string, startHour: number, offsetHours: number): string {
  const [y, m, d] = baseDateStr.split('-').map((n) => Number.parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d, startHour + offsetHours, 0, 0));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  const hh = String(dt.getUTCHours()).padStart(2, '0');
  return `${yy}-${mm}-${dd}T${hh}:00`;
}

export function buildDiurnalHourly24(seed: CitySeed): HourlyPoint[] {
  const { dateStr, hour: startHour } = getCurrentIstParts();
  const basePm25 = seed.pollutants.pm2_5;
  const basePm10 = seed.pollutants.pm10;
  const baseNo2 = seed.pollutants.nitrogen_dioxide;
  const baseO3 = seed.pollutants.ozone;

  const points: HourlyPoint[] = [];
  for (let offset = 0; offset < 24; offset++) {
    const time = addHoursIst(dateStr, startHour, offset);
    const h = (startHour + offset) % 24;
    const mult = DIURNAL_PM25_MULTIPLIER[h];
    const pm25 = Number((basePm25 * mult).toFixed(1));
    const pm10 = Number((basePm10 * (0.3 + 0.7 * mult)).toFixed(1));
    const no2 = Number((baseNo2 * (0.5 + 0.5 * mult)).toFixed(1));
    const o3 = Number((baseO3 * (h >= 12 && h <= 16 ? 1.35 : 0.85)).toFixed(1));

    const cpcbAqi = Math.max(
      computePollutantSubIndex('pm2_5', pm25),
      computePollutantSubIndex('pm10', pm10),
    );
    const { category, color } = getCpcbCategory(cpcbAqi);

    points.push({
      time,
      hourLabel: formatCompactHour(time),
      pm2_5: pm25,
      pm10,
      nitrogen_dioxide: no2,
      ozone: o3,
      cpcbAqi,
      category,
      color,
      temperature_2m: Number(
        (seed.weather.temperatureC + (h >= 12 && h <= 16 ? 4.2 : -2.1)).toFixed(1),
      ),
      wind_speed_10m: Number(
        Math.max(2, seed.weather.windKmh + (h >= 12 && h <= 16 ? 3.4 : -1.2)).toFixed(1),
      ),
    });
  }
  return points;
}

export function findNearestCitySeed(lat: number, lon: number): CitySeed {
  let closest = PRESET_CITIES.Delhi;
  let minDist = Number.POSITIVE_INFINITY;

  for (const seed of Object.values(PRESET_CITIES)) {
    const dLat = seed.city.latitude - lat;
    const dLon = seed.city.longitude - lon;
    const dist = dLat * dLat + dLon * dLon;
    if (dist < minDist) {
      minDist = dist;
      closest = seed;
    }
  }
  return closest;
}

export function getFallbackSnapshot(
  cityOrName: CityLocation | string,
  fallbackReason = 'Using cached regional winter smog snapshot',
): AirQualitySnapshot {
  let seed: CitySeed;
  let customCity: CityLocation | null = null;

  if (typeof cityOrName === 'string') {
    const matchedKey = PRESET_CITY_LIST.find(
      (preset) => preset.toLowerCase() === cityOrName.trim().toLowerCase(),
    );
    seed = matchedKey ? PRESET_CITIES[matchedKey] : PRESET_CITIES.Delhi;
    if (!matchedKey && cityOrName.trim()) {
      customCity = {
        name: cityOrName.trim(),
        region: 'India (Estimated)',
        latitude: seed.city.latitude,
        longitude: seed.city.longitude,
      };
    }
  } else {
    seed = findNearestCitySeed(cityOrName.latitude, cityOrName.longitude);
    customCity = cityOrName;
  }

  const hourly24 = buildDiurnalHourly24(seed);
  const cpcb = computeCpcbAqi(seed.pollutants);
  const cigarettesPerDay = computeCigarettesPerDay(seed.pollutants.pm2_5);
  const safeWindow = detectSafeVentilationWindows(hourly24);

  return {
    city: customCity ?? seed.city,
    fetchedAt: new Date().toISOString(),
    isFallback: true,
    fallbackReason,
    usAqi: seed.usAqi,
    pollutants: { ...seed.pollutants },
    weather: { ...seed.weather },
    hourly24,
    cpcb,
    cigarettesPerDay,
    safeWindow,
  };
}
