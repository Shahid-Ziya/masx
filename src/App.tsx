import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { ChatDrawer } from './components/ChatDrawer';
import { Footer } from './components/Footer';
import { TopBar } from './components/TopBar';
import { useAirQuality } from './hooks/useAirQuality';
import { useGeminiPlan } from './hooks/useGeminiPlan';
import { computeRoomCadr } from './lib/cadr';
import { runChoiceSimulator } from './lib/simulator';
import {
  VALID_PAGES,
  type HouseholdProfile,
  type PageId,
  type PlanContextPayload,
  type SimulatorToggles,
} from './lib/types';
import { FamilyPlanPage } from './pages/FamilyPlanPage';
import { HomeLabPage } from './pages/HomeLabPage';
import { SharePage } from './pages/SharePage';
import { SimulatorPage } from './pages/SimulatorPage';
import { TodayPage } from './pages/TodayPage';

const DEFAULT_PROFILE: HouseholdProfile = {
  householdSize: 4,
  members: ['Kids', 'Seniors', 'Commuter'],
  commuteMode: 'petrol-car',
  commuteKm: 14,
  cookingFuel: 'lpg',
  roomSqFt: 160,
  ceilingHeightFt: 10,
  budgetTier: 'diy-hepa',
};

const DEFAULT_TOGGLES: SimulatorToggles = {
  n95: false,
  commuteSwap: false,
  targetCommuteSwap: 'metro',
  hepaPurifier: false,
  shiftSafeWindow: false,
  wetMopAndNoIncense: false,
};

function parseHashPage(hash: string): PageId {
  const cleaned = hash.replace(/^#/, '').trim().toLowerCase();
  if ((VALID_PAGES as readonly string[]).includes(cleaned)) {
    return cleaned as PageId;
  }
  return 'today';
}

export function App() {
  const {
    snapshot,
    isLoading,
    gpsStatus,
    loadLocation,
    selectPresetCity,
    searchCities,
    detectGpsLocation,
    refresh,
  } = useAirQuality();

  const [activePage, setActivePage] = useState<PageId>(() =>
    typeof window !== 'undefined' ? parseHashPage(window.location.hash) : 'today',
  );

  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [toggles, setToggles] = useState<SimulatorToggles>(DEFAULT_TOGGLES);
  const [chatSourceOverride, setChatSourceOverride] = useState<'live' | 'offline' | null>(null);
  const [isManualGenerating, setIsManualGenerating] = useState(false);
  const actionHubRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onHashChange = () => {
      setActivePage(parseHashPage(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigateTo = useCallback((page: PageId) => {
    setActivePage(page);
    if (typeof window !== 'undefined') {
      const targetHash = `#${page}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const cadr = useMemo(
    () => computeRoomCadr(profile.roomSqFt, profile.ceilingHeightFt, profile.budgetTier),
    [profile.roomSqFt, profile.ceilingHeightFt, profile.budgetTier],
  );

  const simResult = useMemo(
    () =>
      runChoiceSimulator({
        livePm25: snapshot.pollutants.pm2_5,
        safeWindowAvgPm25: snapshot.safeWindow.bestWindow.avgPm25,
        baselineCommuteMode: profile.commuteMode,
        commuteKm: profile.commuteKm,
        toggles,
      }),
    [
      snapshot.pollutants.pm2_5,
      snapshot.safeWindow.bestWindow.avgPm25,
      profile.commuteMode,
      profile.commuteKm,
      toggles,
    ],
  );

  const planContext = useMemo<PlanContextPayload>(
    () => ({
      city: snapshot.city.name,
      cpcbAqi: snapshot.cpcb.aqi,
      category: snapshot.cpcb.category,
      grapStage: snapshot.cpcb.grapStage?.label ?? 'Below GRAP (AQI ≤ 200)',
      dominantPollutant: snapshot.cpcb.dominantLabel,
      cigarettesPerDay: snapshot.cigarettesPerDay,
      pm25: Number(snapshot.pollutants.pm2_5.toFixed(1)),
      safeWindow: snapshot.safeWindow.bestWindow.rangeLabel,
      safeWindowAvgPm25: snapshot.safeWindow.bestWindow.avgPm25,
      worstWindow: snapshot.safeWindow.worstWindow.rangeLabel,
      worstWindowAvgPm25: snapshot.safeWindow.worstWindow.avgPm25,
      temperatureC: snapshot.weather.temperatureC,
      windKmh: snapshot.weather.windKmh,
      humidityPct: snapshot.weather.humidityPct,
      roomSqFt: profile.roomSqFt,
      ceilingHeightFt: profile.ceilingHeightFt,
      roomVolumeM3: cadr.roomVolumeM3,
      requiredCadrRecommended: cadr.requiredCadrRecommended,
      requiredCadrRange: `${cadr.requiredCadrMin}–${cadr.requiredCadrMax}`,
      budgetTier: profile.budgetTier,
      householdSize: profile.householdSize,
      members: profile.members,
      commuteMode: profile.commuteMode,
      commuteKm: profile.commuteKm,
      cookingFuel: profile.cookingFuel,
    }),
    [snapshot, profile, cadr],
  );

  const autoKey = `${snapshot.city.name}-${snapshot.isFallback ? 'fb' : 'live'}-${snapshot.cpcb.aqi}`;
  const { plan, aiStatus, checkedIds, toggleChecklistItem, generatePlan } = useGeminiPlan(
    planContext,
    autoKey,
  );

  const displayedAiStatus =
    aiStatus === 'loading'
      ? 'loading'
      : chatSourceOverride ?? aiStatus;

  const handleUseGps = async () => {
    const res = await detectGpsLocation();
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.info(res.message);
    }
  };

  const handleGeneratePlan = async () => {
    setChatSourceOverride(null);
    setIsManualGenerating(true);
    try {
      const outcome = await generatePlan(planContext);
      if (outcome !== 'aborted') {
        toast.success('Family plan updated!');
        actionHubRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } finally {
      setIsManualGenerating(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-slate-50 text-slate-900">
      <Toaster theme="light" position="top-center" richColors />

      <TopBar
        activePage={activePage}
        onNavigate={navigateTo}
        currentCity={snapshot.city}
        aqi={snapshot.cpcb.aqi}
        category={snapshot.cpcb.category}
        isLoadingData={isLoading}
        isFallbackData={snapshot.isFallback}
        aiStatus={displayedAiStatus}
        gpsStatus={gpsStatus}
        onSelectPreset={selectPresetCity}
        onSelectLocation={(loc) => void loadLocation(loc, { persist: true })}
        onSearchCities={searchCities}
        onUseGps={handleUseGps}
        onRefresh={refresh}
      >
        <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        {activePage === 'today' && (
          <TodayPage snapshot={snapshot} plan={plan} />
        )}

        {activePage === 'simulator' && (
          <SimulatorPage
            result={simResult}
            toggles={toggles}
            baselineCommuteMode={profile.commuteMode}
            commuteKm={profile.commuteKm}
            safeWindow={snapshot.safeWindow}
            livePm25={snapshot.pollutants.pm2_5}
            onChangeToggles={setToggles}
            onReset={() => setToggles(DEFAULT_TOGGLES)}
          />
        )}

        {activePage === 'family' && (
          <FamilyPlanPage
            profile={profile}
            isGenerating={isManualGenerating}
            plan={plan}
            checkedIds={checkedIds}
            cadr={cadr}
            actionHubRef={actionHubRef}
            onChangeProfile={setProfile}
            onGeneratePlan={() => void handleGeneratePlan()}
            onToggleChecklist={toggleChecklistItem}
          />
        )}

        {activePage === 'lab' && (
          <HomeLabPage
            profile={profile}
            plan={plan}
            checkedIds={checkedIds}
            cadr={cadr}
            cpcbAqi={snapshot.cpcb.aqi}
            onChangeProfile={setProfile}
            onToggleChecklist={toggleChecklistItem}
          />
        )}

        {activePage === 'share' && (
          <SharePage snapshot={snapshot} plan={plan} />
        )}
        </main>
        <Footer />
      </TopBar>

      {/* Globally mounted outside conditional page views so chat history persists across page switches */}
      <ChatDrawer
        context={planContext}
        onAiSource={(source) => setChatSourceOverride(source === 'gemini' ? 'live' : 'offline')}
      />
    </div>
  );
}

export default App;
