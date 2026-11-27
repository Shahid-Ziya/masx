import { Sparkles, Cpu, Loader2, Wifi, Database } from 'lucide-react';
import type { AiEngineStatus } from '../lib/types';

interface StatusPillProps {
  aiStatus: AiEngineStatus;
  isFallbackData: boolean;
}

export function StatusPill({ aiStatus, isFallbackData }: StatusPillProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${
          isFallbackData
            ? 'border-amber-500/35 bg-amber-500/10 text-amber-200'
            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
        }`}
        title={
          isFallbackData
            ? 'Open-Meteo unavailable or timed out (>6s); showing regional cached snapshot'
            : 'Live atmospheric & pollutant readings from Open-Meteo'
        }
      >
        {isFallbackData ? (
          <>
            <Database className="h-3 w-3 shrink-0" />
            <span>Cached snapshot</span>
          </>
        ) : (
          <>
            <Wifi className="h-3 w-3 shrink-0" />
            <span>Live Open-Meteo</span>
          </>
        )}
      </span>

      <span
        data-testid="ai-status-pill"
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
          aiStatus === 'live'
            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-200'
            : aiStatus === 'loading'
              ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
              : 'border-slate-500/40 bg-slate-500/15 text-slate-200'
        }`}
      >
        {aiStatus === 'live' && (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]" />
            <Sparkles className="h-3 w-3 shrink-0 text-emerald-300" />
            <span>Live Gemini AI</span>
          </>
        )}
        {aiStatus === 'loading' && (
          <>
            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-sky-300" />
            <span>Syncing Gemini AI</span>
          </>
        )}
        {aiStatus === 'offline' && (
          <>
            <Cpu className="h-3 w-3 shrink-0 text-slate-300" />
            <span>Offline Smart Engine</span>
          </>
        )}
      </span>
    </div>
  );
}
