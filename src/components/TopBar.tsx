import { useEffect, useRef, useState } from 'react';
import { LocateFixed, RefreshCw, Search, ShieldCheck, Loader2 } from 'lucide-react';
import { PRESET_CITY_LIST } from '../lib/fallback';
import type { AiEngineStatus, CityLocation, CityPreset } from '../lib/types';
import { StatusPill } from './StatusPill';

interface TopBarProps {
  currentCity: CityLocation;
  isLoadingData: boolean;
  isFallbackData: boolean;
  aiStatus: AiEngineStatus;
  gpsStatus: string | null;
  onSelectPreset: (city: CityPreset) => void;
  onSelectLocation: (loc: CityLocation) => void;
  onSearchCities: (query: string) => Promise<CityLocation[]>;
  onUseGps: () => Promise<void>;
  onRefresh: () => void;
}

export function TopBar({
  currentCity,
  isLoadingData,
  isFallbackData,
  aiStatus,
  gpsStatus,
  onSelectPreset,
  onSelectLocation,
  onSearchCities,
  onUseGps,
  onRefresh,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const found = await onSearchCities(trimmed);
      setResults(found);
      setDropdownOpen(found.length > 0);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timer);
  }, [query, onSearchCities]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsSearching(true);
    const found = await onSearchCities(trimmed);
    setIsSearching(false);
    if (found.length > 0) {
      onSelectLocation(found[0]);
      setQuery('');
      setDropdownOpen(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0f172a]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-3 py-3 sm:px-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold tracking-tight text-white">
                    MASX
                  </span>
                  <span className="hidden rounded-md border border-emerald-500/20 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300 sm:inline-block">
                    CPCB NAQI
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Urban Air Quality Assistant · Indian Winter Smog
                </p>
              </div>
            </div>

            <div className="lg:hidden">
              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoadingData}
                aria-label="Refresh air quality data"
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoadingData ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center lg:flex-1 lg:justify-end">
            <div ref={containerRef} className="relative flex-1 sm:max-w-xs">
              <form onSubmit={handleSubmit} className="relative flex items-center">
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onFocus={() => results.length > 0 && setDropdownOpen(true)}
                  placeholder="Search Indian city (e.g. Gurugram, Kanpur)..."
                  aria-label="Search city"
                  className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-8 text-sm text-white placeholder-slate-400 outline-none transition focus:border-emerald-500/50 focus:bg-white/10"
                />
                {isSearching && (
                  <Loader2 className="absolute right-2.5 h-4 w-4 animate-spin text-emerald-400" />
                )}
              </form>

              {dropdownOpen && results.length > 0 && (
                <ul className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-white/15 bg-slate-900/95 shadow-2xl backdrop-blur-xl">
                  {results.map((loc, idx) => (
                    <li key={`${loc.name}-${loc.latitude}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLocation(loc);
                          setQuery('');
                          setDropdownOpen(false);
                        }}
                        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm text-slate-200 transition hover:bg-emerald-500/15 hover:text-white"
                      >
                        <span className="font-medium">{loc.name}</span>
                        {loc.region && (
                          <span className="ml-2 truncate text-xs text-slate-400">
                            {loc.region}
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start">
              <button
                type="button"
                onClick={() => void onUseGps()}
                disabled={isLoadingData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/20 disabled:opacity-60"
              >
                <LocateFixed className="h-3.5 w-3.5 shrink-0" />
                <span>Use my location</span>
              </button>

              <button
                type="button"
                onClick={onRefresh}
                disabled={isLoadingData}
                title="Refresh Open-Meteo readings"
                className="hidden h-8.5 w-8.5 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50 lg:inline-flex"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
              </button>

              <StatusPill aiStatus={aiStatus} isFallbackData={isFallbackData} />
            </div>
          </div>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Quick Cities:
          </span>
          {PRESET_CITY_LIST.map((city) => {
            const active =
              currentCity.name.toLowerCase() === city.toLowerCase() ||
              currentCity.name.toLowerCase().startsWith(`${city.toLowerCase()} (`);
            return (
              <button
                key={city}
                type="button"
                onClick={() => onSelectPreset(city)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 shadow-[0_0_12px_rgba(16,185,129,0.2)]'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/25 hover:bg-white/10 hover:text-white'
                }`}
              >
                {city}
              </button>
            );
          })}
          {gpsStatus && (
            <span className="ml-auto text-xs text-amber-300/90">{gpsStatus}</span>
          )}
        </div>
      </div>
    </header>
  );
}
