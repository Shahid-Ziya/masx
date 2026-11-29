import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Bell,
  BellRing,
  Home,
  Loader2,
  LocateFixed,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Sliders,
  Sun,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { PRESET_CITY_LIST } from '../lib/fallback';
import type {
  AiEngineStatus,
  CityLocation,
  CityPreset,
  CpcbCategory,
  PageId,
} from '../lib/types';
import { StatusPill } from './StatusPill';

interface TopBarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  currentCity: CityLocation;
  aqi: number;
  category: CpcbCategory;
  isLoadingData: boolean;
  isFallbackData: boolean;
  aiStatus: AiEngineStatus;
  gpsStatus: string | null;
  onSelectPreset: (city: CityPreset) => void;
  onSelectLocation: (loc: CityLocation) => void;
  onSearchCities: (query: string) => Promise<CityLocation[]>;
  onUseGps: () => Promise<void>;
  onRefresh: () => void;
  children?: ReactNode;
}

function BrandBadge({
  onNavigate,
  compact = false,
}: {
  onNavigate: (page: PageId) => void;
  compact?: boolean;
}) {
  return (
    <a
      href="#today"
      onClick={(e) => {
        e.preventDefault();
        onNavigate('today');
      }}
      className="flex items-center gap-2.5"
    >
      <div
        className={`flex shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 shadow-xs ${
          compact ? 'h-9 w-9' : 'h-10 w-10'
        }`}
      >
        <ShieldCheck className="h-5 w-5 text-emerald-600" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            MASX
          </span>
          <span
            className={`rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-700 ${
              compact ? 'hidden sm:inline-block' : 'inline-block'
            }`}
          >
            CPCB NAQI
          </span>
        </div>
        <p
          className={`truncate text-[11px] text-slate-500 ${
            compact ? 'hidden sm:block' : 'block'
          }`}
        >
          Urban Air Quality Assistant
        </p>
      </div>
    </a>
  );
}

const ALERTS_ENABLED_KEY = 'masx_alerts_enabled';
const ALERTS_LAST_SENT_KEY = 'masx_alerts_last_sent';
const ALERTS_THRESHOLD_KEY = 'masx_alert_threshold';
const VALID_ALERT_THRESHOLDS = [150, 200, 300] as const;
type AlertThreshold = (typeof VALID_ALERT_THRESHOLDS)[number];

const ALERT_THRESHOLD_OPTIONS: Array<{ value: AlertThreshold; label: string }> = [
  { value: 150, label: '150+ (Sensitive)' },
  { value: 200, label: '200+ (Poor)' },
  { value: 300, label: '300+ (Very Poor)' },
];

function SmogAlertsControls({
  alertsEnabled,
  threshold,
  onToggle,
  onChangeThreshold,
  compact = false,
}: {
  alertsEnabled: boolean;
  threshold: AlertThreshold;
  onToggle: () => void;
  onChangeThreshold: (next: AlertThreshold) => void;
  compact?: boolean;
}) {
  return (
    <div className={`flex items-center gap-1.5 ${compact ? '' : 'w-full'}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={alertsEnabled}
        title={
          alertsEnabled
            ? `Alerts active at AQI ${threshold}+ while MASX is open (click to turn off)`
            : `Get browser alert while MASX is open if AQI crosses ${threshold}`
        }
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 border text-xs font-semibold transition ${
          compact ? 'rounded-full px-2.5 py-1' : 'rounded-xl px-2.5 py-1.5'
        } ${
          alertsEnabled
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
        }`}
      >
        {alertsEnabled ? (
          <BellRing className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
        ) : (
          <Bell className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        )}
        <span className={compact ? 'hidden sm:inline' : 'inline'}>
          {alertsEnabled ? 'Alerts On' : 'Smog Alerts'}
        </span>
      </button>

      <select
        aria-label="Smog alert threshold"
        value={threshold}
        onChange={(e) => {
          const parsed = Number.parseInt(e.target.value, 10);
          if ((VALID_ALERT_THRESHOLDS as readonly number[]).includes(parsed)) {
            onChangeThreshold(parsed as AlertThreshold);
          }
        }}
        className={`min-w-0 border border-slate-200 bg-white font-semibold text-slate-700 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/15 ${
          compact
            ? 'rounded-full px-2 py-1 text-[11px]'
            : 'flex-1 rounded-xl px-2 py-1.5 text-[11px]'
        }`}
      >
        {ALERT_THRESHOLD_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

const NAV_ITEMS: Array<{
  id: PageId;
  label: string;
  mobileLabel: string;
  icon: typeof Sun;
}> = [
  { id: 'today', label: 'Today', mobileLabel: 'Today', icon: Sun },
  { id: 'simulator', label: 'Simulator', mobileLabel: 'Simulator', icon: Sliders },
  { id: 'family', label: 'Family Plan', mobileLabel: 'Family', icon: Users },
  { id: 'lab', label: 'Home Lab', mobileLabel: 'Home Lab', icon: Home },
  { id: 'share', label: 'Share Card', mobileLabel: 'Share', icon: Share2 },
];

const ALERT_CHECK_INTERVAL_MS = 15 * 60 * 1000;
const ALERT_THROTTLE_MS = 60 * 60 * 1000;

function readAlertThreshold(): AlertThreshold {
  if (typeof window === 'undefined') return 300;
  try {
    const raw = localStorage.getItem(ALERTS_THRESHOLD_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 300;
    return (VALID_ALERT_THRESHOLDS as readonly number[]).includes(parsed)
      ? (parsed as AlertThreshold)
      : 300;
  } catch {
    return 300;
  }
}

function saveAlertThreshold(threshold: AlertThreshold): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ALERTS_THRESHOLD_KEY, String(threshold));
  } catch {
    // Ignore restricted storage.
  }
}

function readAlertsEnabled(): boolean {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  try {
    return (
      localStorage.getItem(ALERTS_ENABLED_KEY) === 'true' &&
      Notification.permission === 'granted'
    );
  } catch {
    return false;
  }
}

function saveAlertsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ALERTS_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore restricted storage.
  }
}

function readLastAlertSentMs(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = localStorage.getItem(ALERTS_LAST_SENT_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveLastAlertSentMs(ts: number): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ALERTS_LAST_SENT_KEY, String(ts));
  } catch {
    // Ignore restricted storage.
  }
}

export function TopBar({
  activePage,
  onNavigate,
  currentCity,
  aqi,
  category,
  isLoadingData,
  isFallbackData,
  aiStatus,
  gpsStatus,
  onSelectPreset,
  onSelectLocation,
  onSearchCities,
  onUseGps,
  onRefresh,
  children,
}: TopBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<CityLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState<boolean>(readAlertsEnabled);
  const [alertThreshold, setAlertThreshold] = useState<AlertThreshold>(readAlertThreshold);
  const containerRef = useRef<HTMLDivElement>(null);

  const notificationsSupported =
    typeof window !== 'undefined' && 'Notification' in window;

  // Keep latest live values in a ref so the 15-minute interval never reads stale closures.
  const latestReadingsRef = useRef({
    aqi,
    category,
    cityName: currentCity.name,
    alertThreshold,
  });
  latestReadingsRef.current = {
    aqi,
    category,
    cityName: currentCity.name,
    alertThreshold,
  };

  const handleChangeAlertThreshold = (next: AlertThreshold) => {
    setAlertThreshold(next);
    saveAlertThreshold(next);
  };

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
      try {
        const found = await onSearchCities(trimmed);
        setResults(found);
        setDropdownOpen(found.length > 0);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, onSearchCities]);

  useEffect(() => {
    if (!alertsEnabled || !notificationsSupported) return;

    const checkAndNotify = () => {
      try {
        if (Notification.permission !== 'granted') return;
        const {
          aqi: liveAqi,
          category: liveCategory,
          cityName,
          alertThreshold: threshold,
        } = latestReadingsRef.current;
        if (liveAqi < threshold) return;

        const now = Date.now();
        const lastSent = readLastAlertSentMs();
        if (now - lastSent < ALERT_THROTTLE_MS) return;

        new Notification(`MASX Smog Alert — ${cityName}`, {
          body: `${cityName} CPCB AQI reached ${liveAqi} (${liveCategory}), crossing your ${threshold}+ alert threshold. Keep windows shut and use an N95 outdoors.`,
        });
        saveLastAlertSentMs(now);
      } catch {
        // Ignore Notification errors on restricted browsers.
      }
    };

    const intervalId = window.setInterval(checkAndNotify, ALERT_CHECK_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [alertsEnabled, alertThreshold, notificationsSupported]);

  const handleToggleAlerts = async () => {
    if (!notificationsSupported) {
      toast.info('Browser notifications are not supported on this device.');
      return;
    }

    if (alertsEnabled) {
      setAlertsEnabled(false);
      saveAlertsEnabled(false);
      toast.info('Smog alerts turned off');
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission === 'granted') {
        setAlertsEnabled(true);
        saveAlertsEnabled(true);
        const {
          aqi: liveAqi,
          category: liveCategory,
          cityName,
          alertThreshold: threshold,
        } = latestReadingsRef.current;
        new Notification('MASX Alerts Active', {
          body: `${cityName} CPCB AQI is ${liveAqi} (${liveCategory}). We'll alert you while MASX is open if air crosses ${threshold}.`,
        });
        saveLastAlertSentMs(Date.now());
      } else {
        setAlertsEnabled(false);
        saveAlertsEnabled(false);
        toast.error('Notifications blocked by browser');
      }
    } catch {
      setAlertsEnabled(false);
      saveAlertsEnabled(false);
      toast.error('Notifications blocked by browser');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setIsSearching(true);
    try {
      const found = await onSearchCities(trimmed);
      if (found.length > 0) {
        onSelectLocation(found[0]);
        setQuery('');
        setDropdownOpen(false);
      }
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <>
      <div className="md:flex md:min-h-screen">
        {/* Desktop Left Sidebar Navigation (md and up) */}
        <aside
          aria-label="Sidebar navigation"
          className="no-print sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between overflow-y-auto border-r border-slate-200 bg-white md:flex"
        >
          {/* Top: Brand */}
          <div className="border-b border-slate-100 px-5 py-5">
            <BrandBadge onNavigate={onNavigate} />
          </div>

          {/* Middle: Vertical Stack of 5 Nav Links */}
          <nav aria-label="Primary sections" className="flex-1 space-y-1.5 px-3 py-5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex items-center gap-3 rounded-r-xl border-l-4 px-3.5 py-2.5 text-sm transition ${
                    active
                      ? 'border-emerald-600 bg-emerald-50 font-semibold text-emerald-700'
                      : 'border-transparent font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </a>
              );
            })}
          </nav>

          {/* Bottom: Compact AI Status Pill + Smog Alerts Toggle + Threshold */}
          <div className="space-y-2.5 border-t border-slate-100 bg-slate-50/70 p-4">
            <StatusPill aiStatus={aiStatus} isFallbackData={isFallbackData} />
            {notificationsSupported && (
              <SmogAlertsControls
                alertsEnabled={alertsEnabled}
                threshold={alertThreshold}
                onToggle={() => void handleToggleAlerts()}
                onChangeThreshold={handleChangeAlertThreshold}
              />
            )}
          </div>
        </aside>

        {/* Main Content Column (Right side on desktop, full width on mobile) */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Slim Sticky Top Bar: Mobile shows brand + alerts + status + city bar; Desktop shows ONLY City chips, search, GPS & refresh */}
          <header className="no-print sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
              {/* Mobile Top Row (< md): Brand + Alerts + AI Status */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 md:hidden">
                <BrandBadge onNavigate={onNavigate} compact />
                <div className="flex flex-wrap items-center gap-1.5">
                  {notificationsSupported && (
                    <SmogAlertsControls
                      alertsEnabled={alertsEnabled}
                      threshold={alertThreshold}
                      onToggle={() => void handleToggleAlerts()}
                      onChangeThreshold={handleChangeAlertThreshold}
                      compact
                    />
                  )}
                  <StatusPill aiStatus={aiStatus} isFallbackData={isFallbackData} />
                </div>
              </div>

              {/* City Quick Chips + City Search + GPS + Refresh */}
              <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Cities:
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
                        className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {city}
                      </button>
                    );
                  })}
                  {gpsStatus && (
                    <span className="ml-1 text-xs font-medium text-amber-700">
                      {gpsStatus}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div ref={containerRef} className="relative min-w-0 flex-1 sm:w-64 sm:flex-none">
                    <form onSubmit={handleSubmit} className="relative flex items-center">
                      <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onFocus={() => results.length > 0 && setDropdownOpen(true)}
                        placeholder="Search Indian city..."
                        aria-label="Search city"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-8 text-xs text-slate-900 placeholder-slate-400 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/15 sm:text-sm"
                      />
                      {isSearching && (
                        <Loader2 className="absolute right-2.5 h-4 w-4 animate-spin text-emerald-600" />
                      )}
                    </form>

                    {dropdownOpen && results.length > 0 && (
                      <ul className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                        {results.map((loc, idx) => (
                          <li key={`${loc.name}-${loc.latitude}-${idx}`}>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLocation(loc);
                                setQuery('');
                                setDropdownOpen(false);
                              }}
                              className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-900"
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

                  <button
                    type="button"
                    onClick={() => void onUseGps()}
                    disabled={isLoadingData}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-60"
                  >
                    <LocateFixed className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">Use my location</span>
                    <span className="sm:hidden">GPS</span>
                  </button>

                  <button
                    type="button"
                    onClick={onRefresh}
                    disabled={isLoadingData}
                    title="Refresh Open-Meteo readings"
                    aria-label="Refresh air quality data"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isLoadingData ? 'animate-spin' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          </header>

          {children}
        </div>
      </div>

      {/* Sticky Mobile Bottom Navigation (< md) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.id);
                }}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold transition ${
                  active ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-emerald-600' : ''}`} />
                <span className="truncate">{item.mobileLabel}</span>
              </a>
            );
          })}
        </div>
      </nav>
    </>
  );
}
