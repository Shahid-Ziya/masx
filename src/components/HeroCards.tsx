import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Cigarette,
  Droplets,
  Minus,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Wind,
  Activity,
} from 'lucide-react';
import { toast } from 'sonner';
import { CPCB_CATEGORY_META, POLLUTANT_LABELS } from '../lib/aqi';
import {
  extractIstHour,
  getCurrentIstHour,
  getWindowStatus,
  getWorstWindowSubtitle,
} from '../lib/health';
import type { AirQualitySnapshot, CpcbCategory, PollutantKey } from '../lib/types';
import { ExpandableDetail } from './ExpandableDetail';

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

const LIGHT_CATEGORY_INFO: Record<
  CpcbCategory,
  { badge: string; verdict: string }
> = {
  Good: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    verdict: 'Good — Safe for all outdoor plans',
  },
  Satisfactory: {
    badge: 'bg-lime-50 text-lime-800 border-lime-200',
    verdict: 'Satisfactory — Normal routines okay',
  },
  Moderate: {
    badge: 'bg-yellow-50 text-yellow-800 border-yellow-300',
    verdict: 'Moderate — Sensitive groups take care',
  },
  Poor: {
    badge: 'bg-orange-50 text-orange-800 border-orange-300',
    verdict: 'Poor — Limit long outdoor play',
  },
  'Very Poor': {
    badge: 'bg-red-50 text-red-800 border-red-300',
    verdict: 'Very Poor — Keep kids indoors',
  },
  Severe: {
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
    verdict: 'Severe — Stay indoors & seal rooms',
  },
};

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function parseIstIsoToEpochMs(isoTimestamp: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(isoTimestamp.trim());
  if (!match) return Date.now();
  const [, y, m, d, h, min] = match;
  // Open-Meteo Asia/Kolkata local timestamp -> UTC epoch ms (subtract 5h 30m).
  return (
    Date.UTC(
      Number.parseInt(y, 10),
      Number.parseInt(m, 10) - 1,
      Number.parseInt(d, 10),
      Number.parseInt(h, 10),
      Number.parseInt(min, 10),
      0,
    ) -
    330 * 60 * 1000
  );
}

function formatUtcIcs(ms: number): string {
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  const h = String(dt.getUTCHours()).padStart(2, '0');
  const min = String(dt.getUTCMinutes()).padStart(2, '0');
  const s = String(dt.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function downloadSafeWindowIcs(snapshot: AirQualitySnapshot): void {
  const { safeWindow, city } = snapshot;
  const startMs = parseIstIsoToEpochMs(safeWindow.bestWindow.startTime);
  const lastSampleMs = parseIstIsoToEpochMs(safeWindow.bestWindow.endTime);
  // Exclusive DTEND: add 1 hour past the final hourly sample (so 1 PM, 2 PM, 3 PM -> ends 4 PM).
  const endMs = Math.max(startMs + 3 * 3600 * 1000, lastSampleMs + 3600 * 1000);

  const summary = escapeIcsText(
    `MASX Safe Window: Open Windows & Walk (${city.name})`,
  );
  const description = escapeIcsText(
    `Cleanest 3-hour window in ${city.name}: ${safeWindow.bestWindow.rangeLabel} (avg PM2.5 ${safeWindow.bestWindow.avgPm25} ug/m3, ${safeWindow.bestWindow.category}). Cross-ventilate rooms for 20-30 min and close windows before evening smog.`,
  );
  const location = escapeIcsText(city.region ? `${city.name}, ${city.region}` : city.name);

  const icsLines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MASX//Air Quality Assistant//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:MASX-${Date.now()}@masx.app`,
    `DTSTAMP:${formatUtcIcs(Date.now())}`,
    `DTSTART:${formatUtcIcs(startMs)}`,
    `DTEND:${formatUtcIcs(endMs)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${location}`,
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ];

  const blob = new Blob([icsLines.join('\r\n')], {
    type: 'text/calendar;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'MASX_Safe_Window.ics';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  toast.success('Safe window calendar invite downloaded (MASX_Safe_Window.ics)');
}

export function HeroCards({ snapshot }: HeroCardsProps) {
  const {
    cpcb,
    pollutants,
    weather,
    cigarettesPerDay,
    safeWindow,
    tomorrowOutlook,
    usAqi,
    city,
  } = snapshot;
  const meta = CPCB_CATEGORY_META[cpcb.category];
  const lightInfo = LIGHT_CATEGORY_INFO[cpcb.category];

  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(1, cpcb.displayCappedAqi / 500);
  const strokeDashoffset = circumference * (1 - progress);

  const coMgM3 = (pollutants.carbon_monoxide_ugm3 / 1000).toFixed(2);
  const deltaSign = tomorrowOutlook.delta > 0 ? '+' : '';

  const currentIstHour = getCurrentIstHour();
  const bestStartHour = extractIstHour(safeWindow.bestWindow.startTime);
  const bestEndHour = (extractIstHour(safeWindow.bestWindow.endTime) + 1) % 24;
  const bestStatus = getWindowStatus(bestStartHour, bestEndHour, currentIstHour);

  const worstStartHour = extractIstHour(safeWindow.worstWindow.startTime);
  const worstEndHour = (extractIstHour(safeWindow.worstWindow.endTime) + 1) % 24;
  const worstStatus = getWindowStatus(worstStartHour, worstEndHour, currentIstHour);
  const dynamicSubtitle = getWorstWindowSubtitle(worstStartHour);

  const bestStatusCopy =
    bestStatus === 'active'
      ? 'Open now — cleanest hours to air out rooms'
      : 'Best hours to open windows & air out rooms';

  const worstStatusCopy =
    worstStatus === 'active'
      ? 'Active now — keep doors & windows shut'
      : worstStatus === 'upcoming'
        ? `Upcoming — shut doors & windows before ${safeWindow.worstWindow.startLabel}`
        : 'Peak smog window — keep doors & windows shut during these hours';

  return (
    <section
      aria-label="Current Air Quality Overview"
      className="grid grid-cols-1 gap-6 lg:grid-cols-3"
    >
      {/* Card 1: CPCB NAQI Gauge + Tomorrow Outlook */}
      <div className="elevated-card relative flex flex-col justify-between overflow-hidden p-6">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1.5"
          style={{ backgroundColor: meta.ringColor }}
        />

        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {city.name} · Today's Air Score
              </p>
              <h1 className="mt-0.5 text-sm font-medium text-slate-600">
                {city.region || 'India Air Quality Monitor'}
              </h1>
            </div>

            <span
              className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${lightInfo.badge}`}
              data-testid="cpcb-category-badge"
            >
              {cpcb.category}
            </span>
          </div>

          <div className="my-5 flex items-center gap-5">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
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
                  className="tabular-nums text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900"
                  data-testid="cpcb-aqi-value"
                >
                  {cpcb.aqi}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  CPCB NAQI
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-base font-bold leading-snug text-slate-900">
                {lightInfo.verdict}
              </p>

              {/* Tomorrow PM2.5-led estimate pill */}
              <div
                data-testid="tomorrow-outlook-pill"
                className="inline-flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
              >
                {tomorrowOutlook.delta > 5 ? (
                  <TrendingUp className="h-3.5 w-3.5 shrink-0 text-red-600" />
                ) : tomorrowOutlook.delta < -5 ? (
                  <TrendingDown className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                ) : (
                  <Minus className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                )}
                <span>
                  Tomorrow (PM2.5 est.): {tomorrowOutlook.aqi} ({tomorrowOutlook.category})
                </span>
                <span
                  className={`tabular-nums text-[11px] ${
                    tomorrowOutlook.delta > 5
                      ? 'text-red-700'
                      : tomorrowOutlook.delta < -5
                        ? 'text-emerald-700'
                        : 'text-slate-500'
                  }`}
                >
                  {deltaSign}
                  {tomorrowOutlook.delta}
                </span>
              </div>

              {cpcb.grapStage ? (
                <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  <span
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{ backgroundColor: cpcb.grapStage.badgeColor }}
                  />
                  <span>CAQM {cpcb.grapStage.label}</span>
                </div>
              ) : (
                <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                  Below GRAP curbs (AQI ≤ 200)
                </span>
              )}

              {cpcb.aqi > 500 && (
                <span className="ml-1.5 inline-flex rounded-md border border-rose-300 bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-900">
                  500+ Scale
                </span>
              )}
            </div>
          </div>
        </div>

        <ExpandableDetail label="Details">
          <div className="space-y-2.5">
            {usAqi !== null && (
              <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                <span className="font-semibold text-slate-800">vs US AQI: {usAqi}</span>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  US AQI reads lower than India's official CPCB NAQI. All MASX alerts and GRAP rules use CPCB NAQI.
                </p>
              </div>
            )}

            <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-2">
              <span className="font-semibold text-slate-800">
                Tomorrow's PM2.5-Led Estimate
              </span>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Calculated from tomorrow's 24-hour forecast PM2.5 average vs today's PM2.5 sub-index ({cpcb.subIndices.pm2_5} → {tomorrowOutlook.aqi}).
              </p>
            </div>

            <div>
              <div className="mb-1 font-semibold text-slate-700">
                Raw Pollutants & Sub-Indices
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SUB_INDEX_ORDER.map((key) => (
                  <div
                    key={key}
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1"
                  >
                    <div className="text-[10px] text-slate-500">{POLLUTANT_LABELS[key]}</div>
                    <div className="tabular-nums font-bold text-slate-900">
                      {cpcb.subIndices[key]}
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                PM2.5: {pollutants.pm2_5.toFixed(1)} µg/m³ · PM10: {pollutants.pm10.toFixed(1)} µg/m³ · NO₂: {pollutants.nitrogen_dioxide.toFixed(1)} · O₃: {pollutants.ozone.toFixed(1)} · SO₂: {pollutants.sulphur_dioxide.toFixed(1)} · CO: {coMgM3} mg/m³
              </p>
            </div>

            {cpcb.grapStage ? (
              <div className="rounded-lg border border-slate-200 bg-white p-2">
                <div className="font-semibold text-slate-800">
                  CAQM Sept 2026 {cpcb.grapStage.label}
                </div>
                <p className="mt-0.5 text-[11px] text-slate-600">{cpcb.grapStage.summary}</p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Citizen Charter: Skip open waste burning, avoid coal/wood heating, report dust/smoke violations, and switch to public transport or carpooling.
                </p>
                <p className="mt-0.5 text-[10px] text-slate-400">{cpcb.grapStage.note}</p>
              </div>
            ) : (
              <p className="text-[10px] text-slate-400">
                Indicative only. Formal invocation requires an official CAQM order.
              </p>
            )}
          </div>
        </ExpandableDetail>
      </div>

      {/* Card 2: Cigarette Equivalent & Weather */}
      <div className="elevated-card flex flex-col justify-between p-6">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                How Today's Air Affects You
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Main Bad Gas / Dust Today:{' '}
                <span className="font-semibold text-slate-800">{cpcb.dominantLabel}</span>
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              <Activity className="h-3 w-3 text-emerald-600" />
              {cpcb.dominantLabel}
            </span>
          </div>

          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
                <Cigarette className="h-5 w-5" />
              </div>
              <div>
                <div className="tabular-nums text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
                  ≈ {cigarettesPerDay}
                </div>
                <div className="text-sm font-semibold text-rose-900">
                  cigarettes/day
                </div>
                <p className="text-xs text-slate-600">
                  Breathing today's air all day
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <Thermometer className="h-3.5 w-3.5 shrink-0 text-amber-500" />
              <span className="tabular-nums font-semibold">{weather.temperatureC}°C</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <Wind className="h-3.5 w-3.5 shrink-0 text-sky-600" />
              <span className="tabular-nums font-semibold">{weather.windKmh} km/h</span>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-slate-700">
              <Droplets className="h-3.5 w-3.5 shrink-0 text-cyan-600" />
              <span className="tabular-nums font-semibold">{weather.humidityPct}% RH</span>
            </div>
          </div>
        </div>

        <ExpandableDetail label="Details" className="mt-3">
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-800">
              Berkeley Earth Cigarette Equivalent
            </p>
            <p>
              Berkeley Earth research estimates that breathing 22 µg/m³ of fine PM2.5 over 24 hours equals roughly 1 cigarette/day.
            </p>
            <p className="tabular-nums text-slate-700">
              Today's raw PM2.5 is <span className="font-semibold">{pollutants.pm2_5.toFixed(1)} µg/m³</span> ÷ 22 ={' '}
              <span className="font-semibold">≈ {cigarettesPerDay} cigarettes/day</span>.
            </p>
          </div>
        </ExpandableDetail>
      </div>

      {/* Card 3: Best Time to Open Windows + Calendar Button */}
      <div className="elevated-card flex flex-col justify-between p-6">
        <div>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Best Time to Open Windows
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {dynamicSubtitle}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  <span>Best Time to Open Windows</span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-slate-950"
                  style={{ backgroundColor: safeWindow.bestWindow.color }}
                >
                  {safeWindow.bestWindow.category}
                </span>
              </div>
              <div className="mt-1 text-lg font-extrabold text-slate-900">
                {safeWindow.bestWindow.rangeLabel}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-emerald-800">
                  {bestStatusCopy}
                </span>
                <button
                  type="button"
                  onClick={() => downloadSafeWindowIcs(snapshot)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 shadow-2xs transition hover:bg-emerald-100"
                >
                  <CalendarPlus className="h-3.5 w-3.5" />
                  <span>Add Safe Window to Calendar</span>
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-900">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                  <span>Worst Time (Smog Trap)</span>
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ backgroundColor: safeWindow.worstWindow.color }}
                >
                  {safeWindow.worstWindow.category}
                </span>
              </div>
              <div className="mt-1 text-lg font-extrabold text-slate-900">
                {safeWindow.worstWindow.rangeLabel}
              </div>
              <div className="mt-0.5 text-xs text-red-800">
                {worstStatusCopy}
              </div>
            </div>
          </div>
        </div>

        <ExpandableDetail label="Details" className="mt-3">
          <div className="space-y-1.5">
            <p className="font-semibold text-slate-800">
              Diurnal Smog &amp; Inversion Science
            </p>
            <p>
              {dynamicSubtitle} Shallow atmospheric mixing (~80–150m during stagnant hours) traps vehicle and stove smoke near street level until wind or daytime warming disperses it.
            </p>
            <p className="tabular-nums text-slate-700">
              Best window avg PM2.5: <span className="font-semibold">{safeWindow.bestWindow.avgPm25} µg/m³</span> · Worst window avg PM2.5:{' '}
              <span className="font-semibold">{safeWindow.worstWindow.avgPm25} µg/m³</span>.
            </p>
          </div>
        </ExpandableDetail>
      </div>
    </section>
  );
}
