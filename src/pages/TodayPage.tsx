import { useEffect, useState } from 'react';
import {
  AlertOctagon,
  Baby,
  Footprints,
  Shirt,
  Square,
  Volume2,
  Wind,
} from 'lucide-react';
import { ExpandableDetail } from '../components/ExpandableDetail';
import { HeroCards } from '../components/HeroCards';
import { SmogCurve } from '../components/SmogCurve';
import { extractIstHour } from '../lib/health';
import type { AirQualitySnapshot, FamilyActionPlan } from '../lib/types';

interface TodayPageProps {
  snapshot: AirQualitySnapshot;
  plan: FamilyActionPlan;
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

function getCurrentIstHour(): number {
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
    // Fallback to fixed UTC+5:30 offset.
  }
  const ist = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return ist.getUTCHours();
}

function isHourInWindow(hour: number, startTime: string, spanHours = 3): boolean {
  const start = extractIstHour(startTime);
  for (let i = 0; i < spanHours; i++) {
    if ((start + i) % 24 === hour) return true;
  }
  return false;
}

function buildDecisionTiles(snapshot: AirQualitySnapshot): DecisionTile[] {
  const aqi = snapshot.cpcb.aqi;
  const currentHour = getCurrentIstHour();
  const inSafeWindow = isHourInWindow(currentHour, snapshot.safeWindow.bestWindow.startTime);
  const inWorstWindow = isHourInWindow(currentHour, snapshot.safeWindow.worstWindow.startTime);
  const bestLabel = snapshot.safeWindow.bestWindow.rangeLabel;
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
        summary: 'Fresh cross-ventilation is safe across the day.',
        detail: `Current CPCB AQI is ${aqi} (${snapshot.cpcb.category}). Cleanest window is ${bestLabel}.`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: 'Normal park time and school sports are safe.',
        detail: `At AQI ${aqi} (${snapshot.cpcb.category}), outdoor play poses low smoke risk.`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: 'Morning or afternoon outdoor exercise is safe.',
        detail: `Current PM2.5 is ${pm25Fixed} µg/m³. Prefer green streets away from traffic signals.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: 'Good air for sun-drying laundry outdoors.',
        detail: `Dust and smoke levels are low enough to dry clothes and bedding outside cleanly.`,
        icon: Shirt,
      },
    ];
  }

  // Band 2: Moderate (AQI 101-200) -> Activity-specific IST-aware verdicts
  if (aqi <= 200) {
    return [
      {
        id: 'windows',
        question: 'Open Windows?',
        verdict: inSafeWindow ? 'Open Now' : `Wait for ${bestLabel}`,
        tone: inSafeWindow ? 'green' : 'amber',
        summary: inSafeWindow
          ? 'Best fresh-air hour now — open for 20–30 minutes.'
          : `Keep shut outside ${bestLabel} to limit indoor dust buildup.`,
        detail: `Current CPCB AQI is ${aqi} (${snapshot.cpcb.category}). Your cleanest 3-hour window is ${bestLabel} (avg ${snapshot.safeWindow.bestWindow.avgPm25} µg/m³).`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: inSafeWindow ? 'Safe Now' : `Prefer ${bestLabel}`,
        tone: inSafeWindow ? 'green' : 'amber',
        summary: inSafeWindow
          ? 'Cleanest afternoon stretch now — fine for normal play.'
          : `Best to shift park time to ${bestLabel}.`,
        detail: `Moderate air (${aqi} AQI) is safer during warmer hours (${bestLabel}) than during smoky ${worstLabel}.`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: inSafeWindow ? 'Good to Go' : 'Light Walk Only',
        tone: inSafeWindow ? 'green' : 'amber',
        summary: inSafeWindow
          ? 'Optimal window now for brisk walks or exercise.'
          : `Skip heavy sprints right now; best air is ${bestLabel}.`,
        detail: `Moderate PM2.5 (${pm25Fixed} µg/m³) peaks around ${worstLabel}. Walk on leafy inner lanes rather than main roads.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Safe Now',
        tone: 'green',
        summary: 'Safe for balcony drying; clothes do not breathe.',
        detail: `At Moderate AQI (${aqi}), outdoor fabric drying is fine. Just bring laundry in before heavy night fog/smog after 8 PM.`,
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
        verdict: `Only ${bestLabel}`,
        tone: 'amber',
        summary: `Ventilate briefly during ${bestLabel} (max 15–20 min).`,
        detail: `Poor air (${aqi} AQI) raises indoor PM2.5 quickly outside the afternoon mixing window.`,
        icon: Wind,
      },
      {
        id: 'kids',
        question: 'Kids Outdoor Play?',
        verdict: inWorstWindow ? 'Avoid Outdoors' : `Keep Short in ${bestLabel}`,
        tone: inWorstWindow ? 'red' : 'amber',
        summary: inWorstWindow
          ? `Peak smog window (${worstLabel}) — play indoors right now.`
          : `Short gentle play only during ${bestLabel}; rest indoors otherwise.`,
        detail: `Children inhale more fine PM2.5 per kg than adults during running. Keep water breaks frequent.`,
        icon: Baby,
      },
      {
        id: 'walk',
        question: 'Walk or Jog?',
        verdict: inWorstWindow ? 'Avoid Outdoors' : `Keep Short in ${bestLabel}`,
        tone: inWorstWindow ? 'red' : 'amber',
        summary: inWorstWindow
          ? `Worst smog hour (${worstLabel}) — skip outdoor workouts.`
          : `Stick to light walking in ${bestLabel}; avoid intense jogging.`,
        detail: `At ${aqi} AQI (${snapshot.cpcb.category}), heavy mouth-breathing pulls PM2.5 deeper. Wear a fitted N95 on busy roads.`,
        icon: Footprints,
      },
      {
        id: 'balcony',
        question: 'Balcony / Drying Clothes?',
        verdict: 'Bring in by evening',
        tone: 'amber',
        summary: `Use afternoon sun (${bestLabel}) & collect before sunset.`,
        detail: `Avoid overnight balcony drying during ${worstLabel}, when trapped inversion soot settles onto damp fabric.`,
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

export function TodayPage({ snapshot, plan }: TodayPageProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  const speechSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, []);

  const toggleVoiceBriefing = () => {
    if (!speechSupported) return;
    try {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }

      window.speechSynthesis.cancel();
      const topAction = plan.dailyChecklist[0]?.title ?? 'wear a fitted N95 outdoors';
      const script = `${snapshot.city.name} air quality update from MASX. Today's CPCB AQI is ${snapshot.cpcb.aqi}, which is ${snapshot.cpcb.category}. Breathing this air all day equals about ${snapshot.cigarettesPerDay} cigarettes. Your safest time to open windows or step out is ${snapshot.safeWindow.bestWindow.rangeLabel}. Top step for your family: ${topAction}.`;

      const utterance = new SpeechSynthesisUtterance(script);
      utterance.lang = 'en-IN';
      utterance.rate = 0.98;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } catch {
      setIsSpeaking(false);
    }
  };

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
          className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-600 px-5 py-4 text-white shadow-sm"
        >
          <AlertOctagon className="mt-0.5 h-5 w-5 shrink-0" />
          <p className="text-sm font-semibold leading-snug">
            CAQM GRAP Stage {grapStageRoman} Threshold: Severe smog. Expect WFH advisories and hybrid school orders — verify official CAQM notifications.
          </p>
        </div>
      )}

      {/* Top Action Header with 1-Click Voice Briefing */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
            Today's Air Quality in {snapshot.city.name}
          </h2>
          <p className="text-xs text-slate-600">
            Official CPCB NAQI numbers, daily smoke equivalence, and safe fresh-air timings.
          </p>
        </div>

        {speechSupported && (
          <button
            type="button"
            onClick={toggleVoiceBriefing}
            className={`inline-flex items-center justify-center gap-2 self-start rounded-xl border px-4 py-2 text-xs font-semibold shadow-2xs transition sm:self-auto ${
              isSpeaking
                ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                : 'border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'
            }`}
          >
            {isSpeaking ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop Voice Briefing</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4 text-emerald-600" />
                <span>Play 20s Voice Briefing</span>
              </>
            )}
          </button>
        )}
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
