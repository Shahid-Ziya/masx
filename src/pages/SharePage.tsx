import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Printer, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import type { AirQualitySnapshot, FamilyActionPlan } from '../lib/types';

interface SharePageProps {
  snapshot: AirQualitySnapshot;
  plan: FamilyActionPlan;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 2,
): number {
  const words = text.split(/\s+/);
  let line = '';
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, y + linesDrawn * lineHeight);
      linesDrawn++;
      if (linesDrawn >= maxLines) return y + linesDrawn * lineHeight;
      line = words[i];
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, y + linesDrawn * lineHeight);
    linesDrawn++;
  }
  return y + linesDrawn * lineHeight;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function SharePage({ snapshot, plan }: SharePageProps) {
  const [lang, setLang] = useState<'english' | 'hinglish'>('english');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const currentWhatsappText =
    lang === 'english' ? plan.whatsappEnglish : plan.whatsappHinglish;

  const topTips =
    lang === 'english'
      ? [
          plan.dailyChecklist[0]?.title || 'Wear a snug N95 outdoors today.',
          `Open windows only during ${snapshot.safeWindow.bestWindow.rangeLabel}.`,
        ]
      : [
          'Bahar tight N95 mask pehnein aur jhadu ki jagah geela pocha lagayein.',
          `Khidki sirf ${snapshot.safeWindow.bestWindow.rangeLabel} ke beech kholein.`,
        ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1080;
    const H = 1080;

    // Clean light card background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, W, H);

    // Top color bar matching CPCB category
    ctx.fillStyle = snapshot.cpcb.color;
    ctx.fillRect(0, 0, W, 24);

    // Header brand + date
    const todayStr = new Date().toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillText('MASX · URBAN AIR QUALITY ALERT', 64, 96);

    ctx.fillStyle = '#475569';
    ctx.font = '600 28px Inter, sans-serif';
    ctx.fillText(`${snapshot.city.name} · ${todayStr}`, 64, 142);

    // Main AQI Card
    drawRoundedRect(ctx, 64, 184, 952, 260, 28);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('OFFICIAL CPCB NAQI', 104, 242);

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 132px Inter, sans-serif';
    ctx.fillText(String(snapshot.cpcb.aqi), 104, 376);

    // Category pill
    drawRoundedRect(ctx, 430, 250, 260, 56, 28);
    ctx.fillStyle = snapshot.cpcb.color;
    ctx.fill();
    ctx.fillStyle = snapshot.cpcb.category === 'Moderate' || snapshot.cpcb.category === 'Satisfactory' ? '#0f172a' : '#ffffff';
    ctx.font = 'bold 28px Inter, sans-serif';
    ctx.fillText(snapshot.cpcb.category.toUpperCase(), 462, 288);

    // Cigarettes equivalent
    ctx.fillStyle = '#be123c';
    ctx.font = 'bold 40px Inter, sans-serif';
    ctx.fillText(`≈ ${snapshot.cigarettesPerDay} cigarettes / day`, 430, 360);
    ctx.fillStyle = '#475569';
    ctx.font = '500 24px Inter, sans-serif';
    ctx.fillText('Berkeley Earth 24h breathing dose', 430, 400);

    // Safe Window & Worst Hours Cards
    drawRoundedRect(ctx, 64, 476, 460, 196, 24);
    ctx.fillStyle = '#ecfdf5';
    ctx.fill();
    ctx.strokeStyle = '#a7f3d0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#065f46';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('BEST TIME TO OPEN WINDOWS', 96, 528);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 34px Inter, sans-serif';
    ctx.fillText(snapshot.safeWindow.bestWindow.rangeLabel, 96, 586);
    ctx.fillStyle = '#047857';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(`Avg PM2.5: ${snapshot.safeWindow.bestWindow.avgPm25} µg/m³`, 96, 634);

    drawRoundedRect(ctx, 556, 476, 460, 196, 24);
    ctx.fillStyle = '#fef2f2';
    ctx.fill();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#991b1b';
    ctx.font = 'bold 24px Inter, sans-serif';
    ctx.fillText('WORST SMOG HOURS (AVOID)', 588, 528);
    ctx.fillStyle = '#0f172a';
    ctx.font = '800 34px Inter, sans-serif';
    ctx.fillText(snapshot.safeWindow.worstWindow.rangeLabel, 588, 586);
    ctx.fillStyle = '#b91c1c';
    ctx.font = '600 22px Inter, sans-serif';
    ctx.fillText(`Avg PM2.5: ${snapshot.safeWindow.worstWindow.avgPm25} µg/m³`, 588, 634);

    // Top 2 Family Tips Card
    drawRoundedRect(ctx, 64, 704, 952, 260, 24);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#059669';
    ctx.font = 'bold 26px Inter, sans-serif';
    ctx.fillText(
      lang === 'english' ? 'TOP 2 FAMILY ACTIONS TODAY' : 'AAJ KE 2 ZAROORI STEPS',
      100,
      758,
    );

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 28px Inter, sans-serif';
    let nextY = wrapCanvasText(ctx, `1. ${topTips[0]}`, 100, 814, 880, 38, 2);
    wrapCanvasText(ctx, `2. ${topTips[1]}`, 100, nextY + 24, 880, 38, 2);

    // Footer
    ctx.fillStyle = '#64748b';
    ctx.font = '500 22px Inter, sans-serif';
    ctx.fillText(
      'MASX · CPCB NAQI · Open-Meteo & Berkeley Earth · Not medical advice',
      64,
      1024,
    );
  }, [snapshot, lang, topTips]);

  const handleDownloadPoster = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    const safeCity = snapshot.city.name.replace(/[^a-z0-9]/gi, '_');
    link.download = `MASX_Air_Alert_${safeCity}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('WhatsApp poster downloaded (1080×1080 PNG)!');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(currentWhatsappText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = currentWhatsappText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    toast.success(
      `Copied ${lang === 'english' ? 'English' : 'Hinglish'} WhatsApp alert!`,
    );
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8">
      <section className="elevated-card p-6" aria-label="Share and WhatsApp Studio">
        <div className="no-print mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Share & WhatsApp Studio
              </h2>
              <p className="text-xs text-slate-600">
                Download a 1080×1080 family poster, copy an English/Hinglish WhatsApp alert, or print a fridge sheet.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setLang('english')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  lang === 'english'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hinglish')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  lang === 'hinglish'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hinglish
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" />
              <span>Print Fridge Sheet</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 1080x1080 Poster Preview + Download */}
          <div className="space-y-4 lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 p-3">
              <canvas
                ref={canvasRef}
                width={1080}
                height={1080}
                data-testid="whatsapp-poster-canvas"
                className="mx-auto aspect-square w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleDownloadPoster}
              className="no-print inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Download className="h-4 w-4" />
              <span>Download WhatsApp Image (PNG)</span>
            </button>
          </div>

          {/* WhatsApp Text Alert + Printable Checklist Summary */}
          <div className="space-y-4 lg:col-span-6">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                  WhatsApp Family Text ({lang === 'english' ? 'English' : 'Hinglish'})
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  className="no-print inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy WhatsApp Alert</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 sm:text-sm">
                {currentWhatsappText}
              </pre>
            </div>

            {/* Fridge Sheet Checklist Summary (great when printed!) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Daily Family Fridge Sheet — {snapshot.city.name}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                CPCB AQI {snapshot.cpcb.aqi} ({snapshot.cpcb.category}) · Best Window:{' '}
                <strong>{snapshot.safeWindow.bestWindow.rangeLabel}</strong> · Worst:{' '}
                <strong>{snapshot.safeWindow.worstWindow.rangeLabel}</strong>
              </p>
              <ul className="mt-3 space-y-1.5">
                {plan.dailyChecklist.slice(0, 6).map((item) => (
                  <li key={item.id} className="flex items-start gap-2 text-xs text-slate-700">
                    <span className="mt-0.5 font-bold text-emerald-700">[ ]</span>
                    <span>
                      <strong>{item.timeBlock}:</strong> {item.title}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
