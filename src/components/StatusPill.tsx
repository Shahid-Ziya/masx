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
            ? 'border-amber-300 bg-amber-50 text-amber-800'
            : 'border-emerald-200 bg-emerald-50 text-emerald-800'
        }`}
        title={
          isFallbackData
            ? 'Open-Meteo unavailable or offline; showing saved regional snapshot'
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
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : aiStatus === 'loading'
              ? 'border-sky-200 bg-sky-50 text-sky-800'
              : 'border-slate-300 bg-slate-100 text-slate-700'
        }`}
      >
        {aiStatus === 'live' && (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <Sparkles className="h-3 w-3 shrink-0 text-emerald-600" />
            <span>Live Gemini AI</span>
          </>
        )}
        {aiStatus === 'loading' && (
          <>
            <Loader2 className="h-3 w-3 shrink-0 animate-spin text-sky-600" />
            <span>Syncing Gemini AI</span>
          </>
        )}
        {aiStatus === 'offline' && (
          <>
            <Cpu className="h-3 w-3 shrink-0 text-slate-600" />
            <span>Offline Smart Engine</span>
          </>
        )}
      </span>
    </div>
  );
}
