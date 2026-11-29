import { ExternalLink, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 bg-white/80 pt-6 pb-24 md:pb-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Left: Brand & Author */}
          <div className="flex items-start gap-2.5 sm:items-center">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              <strong className="font-bold text-slate-900">MASX</strong> — Urban Air Quality Assistant ·{' '}
              <span className="font-medium text-slate-700">Built by MD SHAHID ZIYA</span>
            </p>
          </div>

          {/* Center / Right: GitHub Link + Data Attribution */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-600">
            <a
              href="https://github.com/Shahid-Ziya/masx"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 underline-offset-2 transition hover:text-emerald-800 hover:underline"
            >
              <span>GitHub (Shahid-Ziya/masx)</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <span>Data: CPCB NAQI &amp; Open-Meteo Live API</span>
          </div>
        </div>

        <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          Informational air-quality guidance only — not medical advice. Emergency: 108 / 112.
        </p>
      </div>
    </footer>
  );
}
