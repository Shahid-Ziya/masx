import { safePositiveNumber } from './aqi';
import type { BudgetTier, CadrResult } from './types';

const CUBIC_FEET_TO_CUBIC_METERS = 0.0283168;

export interface DiyHepaPart {
  item: string;
  costInr: number;
  note: string;
}

export const DIY_HEPA_PARTS: DiyHepaPart[] = [
  { item: '150mm AC Exhaust Fan (high static flow)', costInr: 750, note: 'Local hardware/electrical store' },
  { item: 'True H13 / H14 Cylindrical or Box HEPA Filter', costInr: 1000, note: 'Check H13/H14 rating, avoid carbon-only' },
  { item: '2-pin plug, inline switch & insulated wire', costInr: 65, note: 'Secure strain-relieved wiring' },
  { item: 'Rigid cardboard/plywood shroud, gasket & tape', costInr: 150, note: 'Zero-gap air seal is critical' },
];

export const DIY_HEPA_TOTAL_INR = DIY_HEPA_PARTS.reduce((sum, p) => sum + p.costInr, 0);

export const DIY_HEPA_STEPS: string[] = [
  'Seal the H13/H14 filter tightly to the exhaust fan intake using foam gasket and heavy-duty double-sided tape so no unfiltered air leaks around the edges.',
  'Mount the fan-filter assembly onto a rigid cardboard or plywood frame so air pulls solely through the HEPA pleats and exhausts cleanly into the room.',
  'Place in a closed bedroom (doors & window gaps sealed with wet cloth/draft strips) and run continuously; expect indoor PM2.5 to drop sharply within 40–45 min.',
];

export const DIY_HEPA_MANDATORY_CAVEAT =
  'Removes particles only. Does NOT remove NO₂, VOCs, or CO. Use only a genuine H13/H14 filter. Follow electrical safety. Not a substitute for a certified purifier.';

/**
 * Computes room air volume (m³) and required CADR (m³/h) for 4–5 ACH (default 4.5).
 */
export function computeRoomCadr(
  roomSqFt: number,
  ceilingHeightFt: number,
  budgetTier: BudgetTier,
): CadrResult {
  const safeSqFt = Math.max(40, safePositiveNumber(roomSqFt, 'roomSqFt'));
  const safeHeight = Math.max(6, safePositiveNumber(ceilingHeightFt, 'ceilingHeightFt'));

  const roomVolumeM3 = Number(
    (safeSqFt * safeHeight * CUBIC_FEET_TO_CUBIC_METERS).toFixed(1),
  );
  const requiredCadrMin = Math.round(roomVolumeM3 * 4);
  const requiredCadrRecommended = Math.round(roomVolumeM3 * 4.5);
  const requiredCadrMax = Math.round(roomVolumeM3 * 5);

  if (budgetTier === 'zero-cost') {
    return {
      roomVolumeM3,
      requiredCadrMin,
      requiredCadrRecommended,
      requiredCadrMax,
      recommendationTitle: 'Zero-Cost Sealing & Timed Cross-Ventilation',
      recommendationDetail:
        'Block window/door bottom gaps with damp rolled towels during inversion peaks, wet-mop floors twice daily (never dry-sweep), and cross-ventilate strictly during the afternoon safe window.',
      estimatedCostLabel: '₹0',
    };
  }

  if (budgetTier === 'diy-hepa') {
    return {
      roomVolumeM3,
      requiredCadrMin,
      requiredCadrRecommended,
      requiredCadrMax,
      recommendationTitle: '₹1,965–₹2,500 DIY H13/H14 HEPA Box Fan Purifier',
      recommendationDetail: `A single 150mm exhaust fan + sealed H13 filter delivers ~140–180 m³/h CADR. For your ${safeSqFt} sq ft room (target ${requiredCadrRecommended} m³/h), run 1 unit continuously in a sealed bedroom or 2 units for large halls.`,
      estimatedCostLabel: `≈ ₹${DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')} (₹2,000–₹2,500 range)`,
    };
  }

  return {
    roomVolumeM3,
    requiredCadrMin,
    requiredCadrRecommended,
    requiredCadrMax,
    recommendationTitle: `Certified True-HEPA Purifier (CADR ≥ ${requiredCadrRecommended} m³/h)`,
    recommendationDetail: `Look for an H13 True-HEPA unit rated at ${requiredCadrMin}–${requiredCadrMax} m³/h (avoid ionizers/ozone generators). In India, reliable models in this CADR band typically cost ₹12,000–₹23,000.`,
    estimatedCostLabel: '₹12,000–₹23,000',
  };
}
