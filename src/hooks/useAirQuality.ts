import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  computeCpcbAqi,
  computePollutantSubIndex,
  getCpcbCategory,
  safePositiveNumber,
} from '../lib/aqi';
import {
  findNearestCitySeed,
  getFallbackSnapshot,
  PRESET_CITIES,
  PRESET_CITY_LIST,
} from '../lib/fallback';
import {
  computeCigarettesPerDay,
  detectSafeVentilationWindows,
  formatCompactHour,
} from '../lib/health';
import type {
  AirQualitySnapshot,
  CityLocation,
  CityPreset,
  HourlyPoint,
  PollutantConcentrations,
  TomorrowOutlook,
} from '../lib/types';

const CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_TIMEOUT_MS = 5000;
const SELECTED_CITY_KEY = 'masx_selected_city';

interface StoredCityPayload {
  name: string;
  lat: number;
  lon: number;
}

interface CachedEntry {
  savedAt: number;
  snapshot: AirQualitySnapshot;
}

interface OpenMeteoAqResponse {
  current?: {
    time?: string;
    pm10?: number;
    pm2_5?: number;
    carbon_monoxide?: number;
    nitrogen_dioxide?: number;
    sulphur_dioxide?: number;
    ozone?: number;
    us_aqi?: number;
  };
  hourly?: {
    time?: string[];
    pm2_5?: Array<number | null>;
    pm10?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    temperature_2m?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
  };
}

interface GeocodingResponse {
  results?: Array<{
    name?: string;
    admin1?: string;
    country?: string;
    country_code?: string;
    latitude?: number;
    longitude?: number;
  }>;
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function saveSelectedCity(city: CityLocation): void {
  if (typeof window === 'undefined') return;
  try {
    if (!city.name || city.name.toLowerCase().startsWith('your location')) {
      return;
    }
    const payload: StoredCityPayload = {
      name: city.name,
      lat: city.latitude,
      lon: city.longitude,
    };
    localStorage.setItem(SELECTED_CITY_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage errors in private/restricted browsers.
  }
}

function readInitialCity(): CityLocation {
  if (typeof window === 'undefined') return PRESET_CITIES.Delhi.city;
  try {
    const raw = localStorage.getItem(SELECTED_CITY_KEY);
    if (!raw || !raw.trim()) return PRESET_CITIES.Delhi.city;

    const trimmed = raw.trim();
    if (trimmed.startsWith('{')) {
      const parsed = JSON.parse(trimmed) as Partial<StoredCityPayload>;
      if (
        typeof parsed.name === 'string' &&
        parsed.name.trim() &&
        typeof parsed.lat === 'number' &&
        Number.isFinite(parsed.lat) &&
        typeof parsed.lon === 'number' &&
        Number.isFinite(parsed.lon)
      ) {
        const presetMatch = PRESET_CITY_LIST.find(
          (p) => p.toLowerCase() === parsed.name!.trim().toLowerCase(),
        );
        return {
          name: parsed.name.trim(),
          region: presetMatch ? PRESET_CITIES[presetMatch].city.region : undefined,
          latitude: parsed.lat,
          longitude: parsed.lon,
        };
      }
    } else {
      const presetMatch = PRESET_CITY_LIST.find(
        (p) => p.toLowerCase() === trimmed.toLowerCase(),
      );
      if (presetMatch) {
        return PRESET_CITIES[presetMatch].city;
      }
      return getFallbackSnapshot(trimmed).city;
    }
  } catch {
    // Ignore malformed JSON or restricted storage.
  }
  return PRESET_CITIES.Delhi.city;
}

function getCacheKey(lat: number, lon: number): string {
  return `masx:aq:${lat.toFixed(2)},${lon.toFixed(2)}`;
}

function readCachedSnapshot(lat: number, lon: number): AirQualitySnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(getCacheKey(lat, lon));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEntry;
    if (
      !parsed ||
      typeof parsed.savedAt !== 'number' ||
      !parsed.snapshot ||
      typeof parsed.snapshot.tomorrowOutlook?.aqi !== 'number'
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > CACHE_TTL_MS) {
      sessionStorage.removeItem(getCacheKey(lat, lon));
      return null;
    }
    return parsed.snapshot;
  } catch {
    return null;
  }
}

function writeCachedSnapshot(lat: number, lon: number, snapshot: AirQualitySnapshot): void {
  if (typeof window === 'undefined' || snapshot.isFallback) return;
  try {
    const entry: CachedEntry = { savedAt: Date.now(), snapshot };
    sessionStorage.setItem(getCacheKey(lat, lon), JSON.stringify(entry));
  } catch {
    // Ignore storage quota issues.
  }
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = FETCH_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function getCurrentIstHourKey(): string {
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  const y = ist.getUTCFullYear();
  const m = String(ist.getUTCMonth() + 1).padStart(2, '0');
  const d = String(ist.getUTCDate()).padStart(2, '0');
  const h = String(ist.getUTCHours()).padStart(2, '0');
  return `${y}-${m}-${d}T${h}`;
}

function buildHourly24(
  aq: OpenMeteoAqResponse,
  weather: OpenMeteoWeatherResponse | null,
  fallbackPm25: number,
  fallbackPm10: number,
): HourlyPoint[] {
  const times = aq.hourly?.time ?? [];
  const pm25Arr = aq.hourly?.pm2_5 ?? [];
  const pm10Arr = aq.hourly?.pm10 ?? [];
  const no2Arr = aq.hourly?.nitrogen_dioxide ?? [];
  const o3Arr = aq.hourly?.ozone ?? [];

  const weatherTimes = weather?.hourly?.time ?? [];
  const tempArr = weather?.hourly?.temperature_2m ?? [];
  const windArr = weather?.hourly?.wind_speed_10m ?? [];

  const weatherByHour = new Map<string, { temp?: number; wind?: number }>();
  weatherTimes.forEach((t, idx) => {
    const temp = tempArr[idx];
    const wind = windArr[idx];
    weatherByHour.set(t.slice(0, 13), {
      temp: typeof temp === 'number' && Number.isFinite(temp) ? temp : undefined,
      wind: typeof wind === 'number' && Number.isFinite(wind) ? wind : undefined,
    });
  });

  const targetHourKey = (aq.current?.time ?? getCurrentIstHourKey()).slice(0, 13);
  let startIdx = times.findIndex((t) => t.slice(0, 13) === targetHourKey);
  if (startIdx < 0) {
    const fallbackKey = getCurrentIstHourKey();
    startIdx = times.findIndex((t) => t.slice(0, 13) >= fallbackKey);
  }
  if (startIdx < 0) startIdx = 0;
  if (startIdx + 24 > times.length) {
    startIdx = Math.max(0, times.length - 24);
  }

  const endIdx = Math.min(times.length, startIdx + 24);
  const result: HourlyPoint[] = [];

  for (let i = startIdx; i < endIdx; i++) {
    const time = times[i];
    const pm25 = safePositiveNumber(pm25Arr[i] ?? fallbackPm25, 'hourly.pm2_5');
    const pm10 = safePositiveNumber(pm10Arr[i] ?? fallbackPm10, 'hourly.pm10');
    const no2 = safePositiveNumber(no2Arr[i] ?? 0, 'hourly.no2');
    const o3 = safePositiveNumber(o3Arr[i] ?? 0, 'hourly.o3');

    const cpcbAqi = Math.max(
      computePollutantSubIndex('pm2_5', pm25),
      computePollutantSubIndex('pm10', pm10),
    );
    const { category, color } = getCpcbCategory(cpcbAqi);
    const wx = weatherByHour.get(time.slice(0, 13));

    result.push({
      time,
      hourLabel: formatCompactHour(time),
      pm2_5: Number(pm25.toFixed(1)),
      pm10: Number(pm10.toFixed(1)),
      nitrogen_dioxide: Number(no2.toFixed(1)),
      ozone: Number(o3.toFixed(1)),
      cpcbAqi,
      category,
      color,
      temperature_2m: wx?.temp,
      wind_speed_10m: wx?.wind,
    });
  }

  return result;
}

/**
 * Computes Tomorrow's Outlook exclusively from hours 24–47 of the full 48h IST array.
 * Falls back to today's PM2.5 sub-index if forecast hours 24–47 contain no valid readings.
 */
function computeTomorrowOutlook(
  hourlyPm25All48: Array<number | null> | undefined,
  todayPm25SubIndex: number,
): TomorrowOutlook {
  const safeTodayPmSub = Number.isFinite(todayPm25SubIndex) ? todayPm25SubIndex : 100;
  const tomorrowValues = (hourlyPm25All48 ?? [])
    .slice(24, 48)
    .filter((v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);

  let tomorrowAqi = safeTodayPmSub;
  if (tomorrowValues.length > 0) {
    const avgPm25 =
      tomorrowValues.reduce((sum, val) => sum + val, 0) / tomorrowValues.length;
    tomorrowAqi = computePollutantSubIndex('pm2_5', avgPm25);
  }

  const { category } = getCpcbCategory(tomorrowAqi);
  return {
    aqi: tomorrowAqi,
    category,
    delta: tomorrowAqi - safeTodayPmSub,
    basis: 'pm25_estimate',
  };
}

export function useAirQuality() {
  // Read saved city BEFORE initializing snapshot state and BEFORE initial fetch effect.
  const initialCityRef = useRef<CityLocation>(readInitialCity());
  const [snapshot, setSnapshot] = useState<AirQualitySnapshot>(() => {
    const initial = initialCityRef.current;
    return (
      readCachedSnapshot(initial.latitude, initial.longitude) ??
      getFallbackSnapshot(initial)
    );
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const activeRequestId = useRef(0);

  const loadLocation = useCallback(
    async (
      city: CityLocation,
      options?: { bypassCache?: boolean; persist?: boolean },
    ) => {
      const requestId = ++activeRequestId.current;
      setGpsStatus(null);

      if (options?.persist !== false) {
        saveSelectedCity(city);
      }

      if (isBrowserOffline()) {
        const offlineSnapshot = getFallbackSnapshot(
          city.name,
          "You're offline — showing saved snapshot",
        );
        setSnapshot(offlineSnapshot);
        setIsLoading(false);
        toast.info("You're offline — showing saved snapshot", {
          id: 'offline-aq-toast',
        });
        return;
      }

      if (!options?.bypassCache) {
        const cached = readCachedSnapshot(city.latitude, city.longitude);
        if (cached) {
          setSnapshot({ ...cached, city });
          setIsLoading(false);
          return;
        }
      }

      setIsLoading(true);
      const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${city.latitude}&longitude=${city.longitude}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi&hourly=pm2_5,pm10,nitrogen_dioxide,ozone&timezone=Asia%2FKolkata&forecast_days=2`;
      const wxUrl = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,wind_speed_10m&timezone=Asia%2FKolkata&forecast_days=2`;

      try {
        const [aqResult, wxResult] = await Promise.allSettled([
          fetchJsonWithTimeout<OpenMeteoAqResponse>(aqUrl, FETCH_TIMEOUT_MS),
          fetchJsonWithTimeout<OpenMeteoWeatherResponse>(wxUrl, FETCH_TIMEOUT_MS),
        ]);

        if (requestId !== activeRequestId.current) return;

        if (aqResult.status !== 'fulfilled' || !aqResult.value?.current) {
          setSnapshot(
            getFallbackSnapshot(
              city,
              'Open-Meteo unavailable or timed out (>5s) — showing cached snapshot',
            ),
          );
          return;
        }

        const aq = aqResult.value;
        const curr = aq.current!;
        const pollutants: PollutantConcentrations = {
          pm2_5: safePositiveNumber(curr.pm2_5, 'current.pm2_5'),
          pm10: safePositiveNumber(curr.pm10, 'current.pm10'),
          nitrogen_dioxide: safePositiveNumber(curr.nitrogen_dioxide, 'current.no2'),
          ozone: safePositiveNumber(curr.ozone, 'current.o3'),
          sulphur_dioxide: safePositiveNumber(curr.sulphur_dioxide, 'current.so2'),
          carbon_monoxide_ugm3: safePositiveNumber(curr.carbon_monoxide, 'current.co'),
        };

        const nearestSeed = findNearestCitySeed(city.latitude, city.longitude);
        const wxData = wxResult.status === 'fulfilled' ? wxResult.value : null;
        const weather = {
          temperatureC:
            typeof wxData?.current?.temperature_2m === 'number' &&
            Number.isFinite(wxData.current.temperature_2m)
              ? Number(wxData.current.temperature_2m.toFixed(1))
              : nearestSeed.weather.temperatureC,
          humidityPct:
            typeof wxData?.current?.relative_humidity_2m === 'number' &&
            Number.isFinite(wxData.current.relative_humidity_2m)
              ? Math.round(wxData.current.relative_humidity_2m)
              : nearestSeed.weather.humidityPct,
          windKmh:
            typeof wxData?.current?.wind_speed_10m === 'number' &&
            Number.isFinite(wxData.current.wind_speed_10m)
              ? Number(wxData.current.wind_speed_10m.toFixed(1))
              : nearestSeed.weather.windKmh,
        };

        const hourly24 = buildHourly24(aq, wxData, pollutants.pm2_5, pollutants.pm10);
        const finalHourly =
          hourly24.length >= 6 ? hourly24 : getFallbackSnapshot(city).hourly24;

        const cpcb = computeCpcbAqi(pollutants);
        const cigarettesPerDay = computeCigarettesPerDay(pollutants.pm2_5);
        const safeWindow = detectSafeVentilationWindows(finalHourly);
        const tomorrowOutlook = computeTomorrowOutlook(
          aq.hourly?.pm2_5,
          cpcb.subIndices.pm2_5,
        );
        const usAqi =
          typeof curr.us_aqi === 'number' && Number.isFinite(curr.us_aqi)
            ? Math.round(curr.us_aqi)
            : null;

        const liveSnapshot: AirQualitySnapshot = {
          city,
          fetchedAt: new Date().toISOString(),
          isFallback: false,
          usAqi,
          pollutants,
          weather,
          hourly24: finalHourly,
          cpcb,
          cigarettesPerDay,
          safeWindow,
          tomorrowOutlook,
        };

        writeCachedSnapshot(city.latitude, city.longitude, liveSnapshot);
        setSnapshot(liveSnapshot);
      } catch {
        if (requestId !== activeRequestId.current) return;
        setSnapshot(
          getFallbackSnapshot(
            city,
            'Network timeout — showing cached regional snapshot',
          ),
        );
      } finally {
        if (requestId === activeRequestId.current) {
          setIsLoading(false);
        }
      }
    },
    [],
  );

  const selectPresetCity = useCallback(
    (preset: CityPreset) => {
      const seed = PRESET_CITIES[preset];
      void loadLocation(seed.city, { persist: true });
    },
    [loadLocation],
  );

  const searchCities = useCallback(async (query: string): Promise<CityLocation[]> => {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const localMatches = Object.values(PRESET_CITIES)
      .map((s) => s.city)
      .filter((c) => c.name.toLowerCase().includes(trimmed.toLowerCase()));

    if (isBrowserOffline()) {
      return localMatches;
    }

    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=5&language=en&format=json`;
      const data = await fetchJsonWithTimeout<GeocodingResponse>(url, FETCH_TIMEOUT_MS);
      const results = (data.results ?? [])
        .filter(
          (r) =>
            typeof r.name === 'string' &&
            typeof r.latitude === 'number' &&
            typeof r.longitude === 'number',
        )
        .sort((a, b) => {
          const aIn = a.country_code === 'IN' ? 0 : 1;
          const bIn = b.country_code === 'IN' ? 0 : 1;
          return aIn - bIn;
        })
        .map((r) => ({
          name: r.name!,
          region: [r.admin1, r.country].filter(Boolean).join(', '),
          latitude: r.latitude!,
          longitude: r.longitude!,
        }));

      return results.length > 0 ? results : localMatches;
    } catch {
      return localMatches;
    }
  }, []);

  const detectGpsLocation = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const msg = 'GPS location is unavailable here. Search any Indian city above.';
      setGpsStatus(msg);
      return { ok: false, message: msg };
    }

    setIsLoading(true);
    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lon = Number(pos.coords.longitude.toFixed(4));
          const nearest = findNearestCitySeed(lat, lon);
          const distDeg = Math.hypot(
            nearest.city.latitude - lat,
            nearest.city.longitude - lon,
          );
          const resolvedRealCity = distDeg < 0.45;
          const label = resolvedRealCity
            ? nearest.city.name
            : `Your location (${lat.toFixed(2)}°N, ${lon.toFixed(2)}°E)`;
          const loc: CityLocation = {
            name: label,
            region: resolvedRealCity ? nearest.city.region : 'India GPS',
            latitude: lat,
            longitude: lon,
          };
          void loadLocation(loc, { bypassCache: true, persist: resolvedRealCity });
          const msg = `Located ${label}`;
          setGpsStatus(msg);
          resolve({ ok: true, message: msg });
        },
        (err) => {
          setIsLoading(false);
          const msg =
            err.code === err.PERMISSION_DENIED
              ? 'Location permission denied — keeping current city.'
              : 'Unable to determine GPS location — keeping current city.';
          setGpsStatus(msg);
          resolve({ ok: false, message: msg });
        },
        { enableHighAccuracy: false, timeout: 5000, maximumAge: 300000 },
      );
    });
  }, [loadLocation]);

  const refresh = useCallback(() => {
    const isGenericGps = snapshot.city.name.toLowerCase().startsWith('your location');
    void loadLocation(snapshot.city, { bypassCache: true, persist: !isGenericGps });
  }, [loadLocation, snapshot.city]);

  useEffect(() => {
    void loadLocation(initialCityRef.current, { persist: false });
  }, [loadLocation]);

  return {
    snapshot,
    isLoading,
    gpsStatus,
    loadLocation,
    selectPresetCity,
    searchCities,
    detectGpsLocation,
    refresh,
  };
}
