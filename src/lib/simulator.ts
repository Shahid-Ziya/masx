import { safePositiveNumber } from './aqi';
import { computeCo2AvoidedKgPerDay } from './health';
import type { CommuteMode, SimulatorResult, SimulatorToggles } from './types';

const COMMUTE_HOURS = 1.5;
const OTHER_OUTDOOR_HOURS = 1.5;
const INDOOR_HOURS = 21;
const INDOOR_FRACTION = 0.7;

export interface SimulatorInput {
  livePm25: number;
  safeWindowAvgPm25: number;
  baselineCommuteMode: CommuteMode;
  commuteKm: number;
  toggles: SimulatorToggles;
}

function calcExposure(params: {
  livePm25: number;
  safeWindowAvgPm25: number;
  n95: boolean;
  commuteSwap: boolean;
  hepaPurifier: boolean;
  shiftSafeWindow: boolean;
  wetMopAndNoIncense: boolean;
}) {
  const outdoorPm25 = params.livePm25;
  const commutePm25 = params.livePm25;
  const shiftedOutdoorPm25 = Math.min(params.livePm25, params.safeWindowAvgPm25);
  const otherOutdoorPm25 = params.shiftSafeWindow ? shiftedOutdoorPm25 : params.livePm25;

  const n95Mult = params.n95 ? 0.2 : 1.0;
  const commuteMult = params.commuteSwap ? 0.4 : 1.0;

  const effectiveCommutePm25 = commutePm25 * n95Mult * commuteMult;
  const effectiveOtherOutdoorPm25 = otherOutdoorPm25 * n95Mult;
  const indoorPm25 =
    outdoorPm25 *
    INDOOR_FRACTION *
    (params.hepaPurifier ? 0.3 : 1.0) *
    (params.wetMopAndNoIncense ? 0.85 : 1.0);

  const dailyAvgPm25 =
    (effectiveCommutePm25 * COMMUTE_HOURS +
      effectiveOtherOutdoorPm25 * OTHER_OUTDOOR_HOURS +
      indoorPm25 * INDOOR_HOURS) /
    24;

  const cigarettes = Number((dailyAvgPm25 / 22).toFixed(1));
  const cleanAirScore = Math.round(
    Math.max(0, Math.min(100, 100 - dailyAvgPm25 / 2.5)),
  );

  return {
    dailyAvgPm25: Number(dailyAvgPm25.toFixed(1)),
    cigarettes,
    cleanAirScore,
    effectiveCommutePm25: Number(effectiveCommutePm25.toFixed(1)),
    effectiveOtherOutdoorPm25: Number(effectiveOtherOutdoorPm25.toFixed(1)),
    indoorPm25: Number(indoorPm25.toFixed(1)),
  };
}

/**
 * Pure deterministic Choice-to-Impact simulator calculation.
 * Never returns NaN or negative numbers.
 */
export function runChoiceSimulator(input: SimulatorInput): SimulatorResult {
  const livePm25 = safePositiveNumber(input.livePm25, 'livePm25');
  const safeWindowAvgPm25 = safePositiveNumber(
    input.safeWindowAvgPm25,
    'safeWindowAvgPm25',
  );
  const commuteKm = safePositiveNumber(input.commuteKm, 'commuteKm');

  const baseline = calcExposure({
    livePm25,
    safeWindowAvgPm25,
    n95: false,
    commuteSwap: false,
    hepaPurifier: false,
    shiftSafeWindow: false,
    wetMopAndNoIncense: false,
  });

  const current = calcExposure({
    livePm25,
    safeWindowAvgPm25,
    n95: input.toggles.n95,
    commuteSwap: input.toggles.commuteSwap,
    hepaPurifier: input.toggles.hepaPurifier,
    shiftSafeWindow: input.toggles.shiftSafeWindow,
    wetMopAndNoIncense: input.toggles.wetMopAndNoIncense,
  });

  const cigaretteDropPct =
    baseline.dailyAvgPm25 > 0
      ? Math.max(
          0,
          Math.round(
            ((baseline.dailyAvgPm25 - current.dailyAvgPm25) / baseline.dailyAvgPm25) * 100,
          ),
        )
      : 0;

  const { co2AvoidedKgPerDay, alreadyLowEmissionTransit } = computeCo2AvoidedKgPerDay(
    input.baselineCommuteMode,
    input.toggles.targetCommuteSwap,
    commuteKm,
    input.toggles.commuteSwap,
  );

  return {
    baselineDailyPm25: baseline.dailyAvgPm25,
    baselineCigarettes: baseline.cigarettes,
    baselineScore: baseline.cleanAirScore,
    dailyAvgPm25: current.dailyAvgPm25,
    cigarettes: current.cigarettes,
    cigaretteDropPct,
    co2AvoidedKgPerDay,
    alreadyLowEmissionTransit,
    cleanAirScore: current.cleanAirScore,
    effectiveCommutePm25: current.effectiveCommutePm25,
    effectiveOtherOutdoorPm25: current.effectiveOtherOutdoorPm25,
    indoorPm25: current.indoorPm25,
  };
}
