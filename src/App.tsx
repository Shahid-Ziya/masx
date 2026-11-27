import { useMemo, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { TopBar } from './components/TopBar';
import { HeroCards } from './components/HeroCards';
import { SmogCurve } from './components/SmogCurve';
import { Simulator } from './components/Simulator';
import { Customizer } from './components/Customizer';
import { ActionHub } from './components/ActionHub';
import { ChatDrawer } from './components/ChatDrawer';
import { useAirQuality } from './hooks/useAirQuality';
import { useGeminiPlan } from './hooks/useGeminiPlan';
import { computeRoomCadr } from './lib/cadr';
import { runChoiceSimulator } from './lib/simulator';
import type {
  HouseholdProfile,
  PlanContextPayload,
  SimulatorToggles,
} from './lib/types';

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

  const [profile, setProfile] = useState<HouseholdProfile>(DEFAULT_PROFILE);
  const [toggles, setToggles] = useState<SimulatorToggles>(DEFAULT_TOGGLES);
  const [chatSourceOverride, setChatSourceOverride] = useState<'live' | 'offline' | null>(null);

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

  const handleGeneratePlan = () => {
    setChatSourceOverride(null);
    void generatePlan(planContext);
  };

  return (
    <div className="relative min-h-screen bg-[#0f172a] text-slate-100">
      {/* Subtle atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="absolute -right-32 top-40 h-96 w-96 rounded-full bg-teal-500/10 blur-3xl" />
      </div>

      <Toaster theme="dark" position="top-center" richColors />

      <TopBar
        currentCity={snapshot.city}
        isLoadingData={isLoading}
        isFallbackData={snapshot.isFallback}
        aiStatus={displayedAiStatus}
        gpsStatus={gpsStatus}
        onSelectPreset={selectPresetCity}
        onSelectLocation={(loc) => void loadLocation(loc)}
        onSearchCities={searchCities}
        onUseGps={handleUseGps}
        onRefresh={refresh}
      />

      <main className="relative z-10 mx-auto max-w-7xl space-y-5 px-3 py-5 pb-24 sm:px-6 sm:py-6">
        <HeroCards snapshot={snapshot} />

        <SmogCurve snapshot={snapshot} />

        <Simulator
          result={simResult}
          toggles={toggles}
          baselineCommuteMode={profile.commuteMode}
          commuteKm={profile.commuteKm}
          safeWindow={snapshot.safeWindow}
          livePm25={snapshot.pollutants.pm2_5}
          onChangeToggles={setToggles}
          onReset={() => setToggles(DEFAULT_TOGGLES)}
        />

        <Customizer
          profile={profile}
          aiStatus={displayedAiStatus}
          onChangeProfile={setProfile}
          onGeneratePlan={handleGeneratePlan}
        />

        <ActionHub
          plan={plan}
          checkedIds={checkedIds}
          cadr={cadr}
          budgetTier={profile.budgetTier}
          roomSqFt={profile.roomSqFt}
          ceilingHeightFt={profile.ceilingHeightFt}
          onToggleChecklist={toggleChecklistItem}
        />

        <footer className="border-t border-white/10 pt-5 pb-4 text-center text-xs text-slate-400">
          <p>
            Data: Open-Meteo · AQI: CPCB NAQI · Research: CAQM Nov 2025, Berkeley Earth, AIIMS. Not medical advice.
          </p>
          <p className="mt-1.5">
            MASX · Built for Indian families navigating winter smog ·{' '}
            <a
              href="https://github.com/your-username/masx"
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 underline-offset-2 hover:underline"
            >
              GitHub Repository
            </a>
          </p>
        </footer>
      </main>

      <ChatDrawer
        context={planContext}
        onAiSource={(source) => setChatSourceOverride(source === 'gemini' ? 'live' : 'offline')}
      />
    </div>
  );
}

export default App;
