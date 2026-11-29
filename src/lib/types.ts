export const VALID_PAGES = ['today', 'simulator', 'family', 'lab', 'share'] as const;

export type PageId = (typeof VALID_PAGES)[number];

export type PollutantKey =
  | 'pm2_5'
  | 'pm10'
  | 'nitrogen_dioxide'
  | 'ozone'
  | 'sulphur_dioxide'
  | 'carbon_monoxide';

export interface PollutantConcentrations {
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide: number;
  ozone: number;
  sulphur_dioxide: number;
  carbon_monoxide_ugm3: number;
}

export type CpcbCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export interface GrapStageInfo {
  stage: 'Stage I' | 'Stage II' | 'Stage III' | 'Stage IV';
  label: string;
  summary: string;
  note: string;
  badgeColor: string;
}

export interface CpcbResult {
  aqi: number;
  displayCappedAqi: number;
  category: CpcbCategory;
  color: string;
  dominantPollutant: PollutantKey;
  dominantLabel: string;
  subIndices: Record<PollutantKey, number>;
  grapStage: GrapStageInfo | null;
}

export interface HourlyPoint {
  time: string;
  hourLabel: string;
  pm2_5: number;
  pm10: number;
  nitrogen_dioxide: number;
  ozone: number;
  cpcbAqi: number;
  category: CpcbCategory;
  color: string;
  temperature_2m?: number;
  wind_speed_10m?: number;
}

export interface VentilationWindow {
  startTime: string;
  endTime: string;
  startLabel: string;
  endLabel: string;
  rangeLabel: string;
  avgPm25: number;
  cpcbAqi: number;
  category: CpcbCategory;
  color: string;
}

export interface SafeWindowAnalysis {
  bestWindow: VentilationWindow;
  worstWindow: VentilationWindow;
  explainer: string;
}

export interface TomorrowOutlook {
  aqi: number;
  category: CpcbCategory;
  delta: number;
  basis: 'pm25_estimate';
}

export type CityPreset =
  | 'Delhi'
  | 'Noida'
  | 'Patna'
  | 'Kolkata'
  | 'Mumbai'
  | 'Bengaluru'
  | 'Lucknow';

export interface CityLocation {
  name: string;
  region?: string;
  latitude: number;
  longitude: number;
}

export interface WeatherSnapshot {
  temperatureC: number;
  humidityPct: number;
  windKmh: number;
}

export interface AirQualitySnapshot {
  city: CityLocation;
  fetchedAt: string;
  isFallback: boolean;
  fallbackReason?: string;
  usAqi: number | null;
  pollutants: PollutantConcentrations;
  weather: WeatherSnapshot;
  hourly24: HourlyPoint[];
  cpcb: CpcbResult;
  cigarettesPerDay: number;
  safeWindow: SafeWindowAnalysis;
  tomorrowOutlook: TomorrowOutlook;
}

export type CommuteMode =
  | 'petrol-2w'
  | 'petrol-car'
  | 'diesel-car'
  | 'metro'
  | 'carpool'
  | 'wfh';

export type TargetCommuteSwap = 'metro' | 'carpool' | 'wfh';

export type MemberGroup = 'Kids' | 'Seniors' | 'Asthma' | 'Cardiac' | 'Commuter';

export type CookingFuel = 'lpg' | 'png' | 'induction' | 'biomass';

export type BudgetTier = 'zero-cost' | 'diy-hepa' | 'branded';

export interface HouseholdProfile {
  householdSize: number;
  members: MemberGroup[];
  commuteMode: CommuteMode;
  commuteKm: number;
  cookingFuel: CookingFuel;
  roomSqFt: number;
  ceilingHeightFt: number;
  budgetTier: BudgetTier;
}

export interface SimulatorToggles {
  n95: boolean;
  commuteSwap: boolean;
  targetCommuteSwap: TargetCommuteSwap;
  hepaPurifier: boolean;
  shiftSafeWindow: boolean;
  wetMopAndNoIncense: boolean;
}

export interface SimulatorResult {
  baselineDailyPm25: number;
  baselineCigarettes: number;
  baselineScore: number;
  dailyAvgPm25: number;
  cigarettes: number;
  cigaretteDropPct: number;
  co2AvoidedKgPerDay: number;
  alreadyLowEmissionTransit: boolean;
  cleanAirScore: number;
  effectiveCommutePm25: number;
  effectiveOtherOutdoorPm25: number;
  indoorPm25: number;
}

export interface CadrResult {
  roomVolumeM3: number;
  requiredCadrMin: number;
  requiredCadrRecommended: number;
  requiredCadrMax: number;
  recommendationTitle: string;
  recommendationDetail: string;
  estimatedCostLabel: string;
}

export type ChecklistTimeBlock =
  | 'Morning'
  | 'Commute'
  | 'Afternoon Window'
  | 'Evening'
  | 'Night';

export interface ChecklistItem {
  id: string;
  timeBlock: ChecklistTimeBlock;
  title: string;
  detail: string;
  impactTag: string;
}

export interface FamilyProtectionCard {
  group: 'Kids' | 'Seniors' | 'Respiratory/Cardiac' | 'Commuters';
  advice: string[];
}

export interface IndoorHack {
  title: string;
  detail: string;
  cost: string;
}

export interface SustainableSwap {
  swap: string;
  impact: string;
}

export interface FamilyActionPlan {
  headline: string;
  dailyChecklist: ChecklistItem[];
  familyProtection: FamilyProtectionCard[];
  indoorHacks: IndoorHack[];
  sustainableSwaps: SustainableSwap[];
  whatsappEnglish: string;
  whatsappHinglish: string;
}

export type AiEngineStatus = 'live' | 'offline' | 'loading';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface PlanContextPayload {
  city: string;
  cpcbAqi: number;
  category: CpcbCategory;
  grapStage: string;
  dominantPollutant: string;
  cigarettesPerDay: number;
  pm25: number;
  safeWindow: string;
  safeWindowAvgPm25: number;
  worstWindow: string;
  worstWindowAvgPm25: number;
  temperatureC: number;
  windKmh: number;
  humidityPct: number;
  roomSqFt: number;
  ceilingHeightFt: number;
  roomVolumeM3: number;
  requiredCadrRecommended: number;
  requiredCadrRange: string;
  budgetTier: BudgetTier;
  householdSize: number;
  members: MemberGroup[];
  commuteMode: CommuteMode;
  commuteKm: number;
  cookingFuel: CookingFuel;
}
