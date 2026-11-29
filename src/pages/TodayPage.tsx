import {
  AlertOctagon,
  Baby,
  Footprints,
  Shirt,
  Wind,
} from 'lucide-react';
import { ExpandableDetail } from '../components/ExpandableDetail';
import { HeroCards } from '../components/HeroCards';
import { SmogCurve } from '../components/SmogCurve';
import {
  ACTIVITY_TIME_BOUNDS,
  extractIstHour,
  findBestActivityWindow,
  getCurrentIstHour,
  getWindowStatus,
} from '../lib/health';
import type { AirQualitySnapshot, VentilationWindow } from '../lib/types';

interface TodayPageProps {
  snapshot: AirQualitySnapshot;
}

type DecisionTone = 'green' | 'amber' | 'red';

interface DecisionTile {
  id: string;
  question: string;
  verdict: string;
  tone: DecisionTone;
  summary: string;
  detail: string;
  icon: typeof Wind;
}

function isHourInVentilationWindow(hour: number, win: VentilationWindow): boolean {
  const startH = extractIstHour(win.startTime);
  const endH = (extractIstHour(win.endTime) + 1) % 24;
  return getWindowStatus(startH, endH, hour) === 'active';
}

function getVentilationWindowStatus(hour: number, win: VentilationWindow) {
  const startH = extractIstHour(win.startTime);
  const endH = (extractIstHour(win.endTime) + 1) % 24;
  return getWindowStatus(startH, endH, hour);
}

function buildDecisionTiles(snapshot: AirQualitySnapshot): DecisionTile[] {
  const aqi = snapshot.cpcb.aqi;
  const currentHour = getCurrentIstHour();

  const windowsBest = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.openWindows,
    3,
  );
  const walkMorning = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.morningWalk,
    3,
  );
  const walkEvening = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.eveningWalk,
    3,
  );
  const walkBest =
    walkMorning.avgPm25 <= walkEvening.avgPm25 ? walkMorning : walkEvening;

  const kidsMorning = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.kidsMorning,
    3,
  );
  const kidsAfternoon = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.kidsAfternoon,
    3,
  );
  const kidsBest =
    kidsMorning.avgPm25 <= kidsAfternoon.avgPm25 ? kidsMorning : kidsAfternoon;

  const balconyBest = findBestActivityWindow(
    snapshot.hourly24,
    ACTIVITY_TIME_BOUNDS.balcony,
    3,
  );

  const windowsStatus = getVentilationWindowStatus(currentHour, windowsBest);
  const inWindowsSafe = windowsStatus === 'active';
  const inWalkSafe = isHourInVentilationWindow(currentHour, walkBest);
  const inKidsSafe = isHourInVentilationWindow(currentHour, kidsBest);
  const inWorstWindow = isHourInVentilationWindow(
    currentHour,
    snapshot.safeWindow.worstWindow,
  );

  const worstLabel = snapshot.safeWindow.worstWindow.rangeLabel;
  const pm25Fixed = snapshot.pollutants.pm2_5.toFixed(0);

  // Band 1: Good / Satisfactory (AQI <= 100) -> all 4 tiles Green (Safe Now)
  if (aqi <= 100) {
    return [
      {
        id: 'windows',
        question: 'Open Windows?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: `Fresh cross-ventilation is safe (best daytime slot: ${windowsBest.rangeLabel}).`,
        detail: `Current CPCB AQI is ${aqi} (${snapshot.cpcb.category}). Daytime ventilation window (${windowsBest.rangeLabel}) averages ${windowsBest.avgPm25} µg/m³.`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: `Normal park play is safe (best slots: ${kidsBest.rangeLabel}).`,
        detail: `Late morning (${kidsMorning.rangeLabel}) & late afternoon (${kidsAfternoon.rangeLabel}) are both low-risk at AQI ${aqi}.`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: `Morning (${walkMorning.rangeLabel}) or evening (${walkEvening.rangeLabel}) walks are safe.`,
        detail: `Current PM2.5 is ${pm25Fixed} µg/m³. Prefer green inner lanes away from traffic signals.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: `Good daytime air (${balconyBest.rangeLabel}) for outdoor drying.`,
        detail: `Dust and smoke levels are low enough to dry clothes and bedding outside cleanly between 9:00 AM and 5:00 PM.`,
        icon: Shirt,
      },
    ];
  }

  // Band 2: Moderate (AQI 101-200) -> Activity-specific IST-aware verdicts within whole-hour bounds
  if (aqi <= 200) {
    return [
      {
        id: 'windows',
        question: 'Open Windows?',
        verdict: inWindowsSafe
          ? 'Open Now'
          : windowsStatus === 'passed'
            ? `Next: ${windowsBest.rangeLabel}`
            : `Wait for ${windowsBest.rangeLabel}`,
        tone: inWindowsSafe ? 'green' : 'amber',
        summary: inWindowsSafe
          ? `Best fresh-air hour now — open for 20–30 minutes.`
          : windowsStatus === 'passed'
            ? `Daytime window passed — next cleanest slot is ${windowsBest.rangeLabel}.`
            : `Open between ${windowsBest.rangeLabel} to limit indoor dust buildup.`,
        detail: `Current CPCB AQI is ${aqi} (${snapshot.cpcb.category}). Cleanest daytime window inside 10:00 AM – 5:00 PM is ${windowsBest.rangeLabel} (avg ${windowsBest.avgPm25} µg/m³).`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: inKidsSafe ? 'Safe Now' : `Prefer ${kidsBest.rangeLabel}`,
        tone: inKidsSafe ? 'green' : 'amber',
        summary: inKidsSafe
          ? 'Clean kids play hour now — fine for normal park time.'
          : `Best park play slots today: ${kidsBest.rangeLabel}.`,
        detail: `Kids play bounds check late morning (${kidsMorning.rangeLabel}, avg ${kidsMorning.avgPm25} µg/m³) vs late afternoon (${kidsAfternoon.rangeLabel}, avg ${kidsAfternoon.avgPm25} µg/m³).`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: inWalkSafe ? 'Good to Go' : 'Light Walk Only',
        tone: inWalkSafe ? 'green' : 'amber',
        summary: inWalkSafe
          ? 'Optimal walk hour now — stick to green inner lanes.'
          : `Prefer ${walkBest.rangeLabel} for cleaner outdoor walks.`,
        detail: `Morning walk (${walkMorning.rangeLabel}, avg ${walkMorning.avgPm25} µg/m³) vs evening walk (${walkEvening.rangeLabel}, avg ${walkEvening.avgPm25} µg/m³). Peak haze occurs around ${worstLabel}.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: `Safe outdoors between ${balconyBest.rangeLabel}; clothes do not breathe.`,
        detail: `At Moderate AQI (${aqi}), outdoor laundry drying in 9:00 AM – 5:00 PM (${balconyBest.rangeLabel}) is fine. Collect before late-evening smog.`,
        icon: Shirt,
      },
    ];
  }

  // Band 3: Poor (AQI 201-300)
  if (aqi <= 300) {
    return [
      {
        id: 'windows',
        question: 'Open Windows?',
        verdict: `Only ${windowsBest.rangeLabel}`,
        tone: 'amber',
        summary: `Ventilate briefly during ${windowsBest.rangeLabel} (max 15–20 min).`,
        detail: `Poor air (${aqi} AQI) raises indoor PM2.5 quickly outside ${windowsBest.rangeLabel} (10:00 AM – 5:00 PM window).`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: inWorstWindow ? 'Avoid Outdoors' : `Keep Short in ${kidsBest.rangeLabel}`,
        tone: inWorstWindow ? 'red' : 'amber',
        summary: inWorstWindow
          ? `Peak smog window (${worstLabel}) — play indoors right now.`
          : `Short gentle play only during ${kidsBest.rangeLabel}; rest indoors otherwise.`,
        detail: `Comparing kids slots: ${kidsMorning.rangeLabel} vs ${kidsAfternoon.rangeLabel}. Keep intense running short with water breaks.`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: inWorstWindow ? 'Avoid Outdoors' : `Keep Short in ${walkBest.rangeLabel}`,
        tone: inWorstWindow ? 'red' : 'amber',
        summary: inWorstWindow
          ? `Worst smog hour (${worstLabel}) — skip outdoor workouts.`
          : `Stick to light walking in ${walkBest.rangeLabel}; avoid intense jogging.`,
        detail: `At ${aqi} AQI (${snapshot.cpcb.category}), heavy mouth-breathing pulls PM2.5 deeper. Prefer ${walkBest.rangeLabel} and wear a fitted N95 on busy roads.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Bring in by evening',
        tone: 'amber',
        summary: `Dry between ${balconyBest.rangeLabel} & collect before 5:00 PM.`,
        detail: `Avoid leaving damp laundry outside past 5:00 PM or during ${worstLabel}, when trapped inversion soot settles onto wet fabric.`,
        icon: Shirt,
      },
    ];
  }

  // Band 4: Very Poor / Severe (AQI > 300) -> all 4 tiles Red
  return [
    {
      id: 'windows',
      question: 'Open Windows?',
      verdict: 'Keep Shut',
      tone: 'red',
      summary: 'Seal road-facing gaps; run indoor filtration if available.',
      detail: `At AQI ${aqi} (${snapshot.cpcb.category}), opening windows floods bedrooms with high PM2.5 (${pm25Fixed} µg/m³).`,
      icon: Wind,
    },
    {
      id: 'kids',
      question: 'Kids Outdoor Play?',
      verdict: 'Indoor Only',
      tone: 'red',
      summary: 'Air is too smoky for outdoor games or school sports.',
      detail: `Very Poor/Severe air (${aqi} AQI) irritates developing lungs. Keep all children's play indoors.`,
      icon: Baby,
    },
    {
      id: 'walk',
      question: 'Walk or Jog?',
      verdict: 'Skip Outdoor Walk',
      tone: 'red',
      summary: 'Exercise indoors; wear a fitted N95 for essential errands.',
      detail: `Heavy breathing pulls toxic PM2.5 deep into airways. Shift walking inside corridors or home.`,
      icon: Footprints,
    },
    {
      id: 'balcony',
      question: 'Balcony / Drying Clothes?',
      verdict: 'Dry Indoors',
      tone: 'red',
      summary: 'Outdoor soot & haze stick to damp clothes and bedding.',
      detail: `High PM2.5 (${pm25Fixed} µg/m³) settles into wet fabric fibres. Dry laundry on an indoor rack under a ceiling fan.`,
      icon: Shirt,
    },
  ];
}

const TONE_CLASSES: Record<
  DecisionTone,
  { card: string; badge: string; iconBg: string }
> = {
  green: {
    card: 'border-emerald-200 bg-emerald-50/60',
    badge: 'bg-emerald-100 text-emerald-900',
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  amber: {
    card: 'border-amber-200 bg-amber-50/60',
    badge: 'bg-amber-100 text-amber-900',
    iconBg: 'bg-amber-100 text-amber-700',
  },
  red: {
    card: 'border-red-200 bg-red-50/60',
    badge: 'bg-red-100 text-red-900',
    iconBg: 'bg-red-100 text-red-700',
  },
};

export function TodayPage({ snapshot }: TodayPageProps) {
  const decisionTiles = buildDecisionTiles(snapshot);
  const showGrapBanner = snapshot.cpcb.aqi > 400;
  const grapStageRoman = snapshot.cpcb.aqi > 450 ? 'IV' : 'III';

  return (
    <div className="space-y-8">
      {/* Conditional GRAP Stage III/IV Emergency Banner (only when AQI > 400) */}
      {showGrapBanner && (
        <div
          role="alert"
          data-testid="grap-emergency-banner"
          className="rounded-2xl border border-red-300 bg-red-600 px-5 py-4 text-white shadow-sm"
        >
          <div className="flex items-start gap-3">
            <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">
                CAQM Revised GRAP (29 Sept 2026) Stage {grapStageRoman} Threshold: Severe smog. Expect WFH advisories and hybrid school orders — verify official CAQM notifications.
              </p>
              <ExpandableDetail
                label="Citizen Charter Do's & Don'ts"
                className="mt-2.5"
                buttonClassName="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-white/25 focus:outline-none focus:ring-2 focus:ring-white/40"
              >
                <p className="font-semibold text-slate-900">
                  Official CAQM Citizen Charter (Revised Schedule, 29 Sept 2026)
                </p>
                <p className="mt-1 text-slate-700">
                  Skip open waste burning, avoid coal/wood heating, report dust/smoke violations, and switch to public transport or carpooling.
                </p>
              </ExpandableDetail>
            </div>
          </div>
        </div>
      )}

      {/* Top Page Heading */}
      <div>
        <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
          Today's Air Quality in {snapshot.city.name}
        </h2>
        <p className="text-xs text-slate-600">
          Official CPCB NAQI numbers, daily smoke equivalence, and safe fresh-air timings.
        </p>
      </div>

      {/* Hero Grid */}
      <HeroCards snapshot={snapshot} />

      {/* "Can We Do This Right Now?" 4-Tile Live Decision Bar */}
      <section className="elevated-card p-6" aria-label="Can We Do This Right Now">
        <div className="mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            Can We Do This Right Now?
          </h2>
          <p className="text-xs text-slate-600">
            Instant yes/no answers based on {snapshot.city.name}'s live AQI ({snapshot.cpcb.aqi}) and hourly forecast.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {decisionTiles.map((tile) => {
            const Icon = tile.icon;
            const style = TONE_CLASSES[tile.tone];
            return (
              <div
                key={tile.id}
                className={`flex flex-col justify-between rounded-2xl border p-4 ${style.card}`}
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.iconBg}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <span
                      data-testid={`decision-verdict-${tile.id}`}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold leading-tight ${style.badge}`}
                    >
                      {tile.verdict}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-bold text-slate-900">
                    {tile.question}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {tile.summary}
                  </p>
                </div>

                <ExpandableDetail label="Details" className="mt-2.5">
                  {tile.detail}
                </ExpandableDetail>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dark-Contrast 24-Hour Smog Curve */}
      <SmogCurve snapshot={snapshot} />
    </div>
  );
}
