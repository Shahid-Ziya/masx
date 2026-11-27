import { DIY_HEPA_TOTAL_INR } from './cadr';
import { COMMUTE_MODE_LABELS } from './health';
import type {
  ChecklistItem,
  FamilyActionPlan,
  FamilyProtectionCard,
  IndoorHack,
  PlanContextPayload,
  SustainableSwap,
} from './types';

export function generateFallbackPlan(ctx: PlanContextPayload): FamilyActionPlan {
  const highSmog = ctx.cpcbAqi > 300;
  const severeSmog = ctx.cpcbAqi > 400;
  const morningRatioHigh = ctx.worstWindowAvgPm25 > ctx.safeWindowAvgPm25 * 1.4;
  const commuteLabel = COMMUTE_MODE_LABELS[ctx.commuteMode];

  const headline = severeSmog
    ? `Emergency ${ctx.city} Smog Shield: AQI ${ctx.cpcbAqi} (${ctx.category}) — Seal Indoors & Shift Everything to ${ctx.safeWindow}`
    : highSmog
      ? `${ctx.city} High-Exposure Protocol: AQI ${ctx.cpcbAqi} (${ctx.category}) — Cut ${ctx.cigarettesPerDay} cig/day Dose with Timed Windows & N95`
      : `${ctx.city} Daily Clean-Air Plan: AQI ${ctx.cpcbAqi} (${ctx.category}) — Target ${ctx.safeWindow} for Fresh Air`;

  const dailyChecklist: ChecklistItem[] = [
    {
      id: 'morning-seal',
      timeBlock: 'Morning',
      title: morningRatioHigh
        ? `Keep windows sealed during peak inversion (${ctx.worstWindow})`
        : 'Delay morning balcony / park exposure until boundary layer lifts',
      detail: `Worst air hits ${ctx.worstWindow} (avg PM2.5 ${ctx.worstWindowAvgPm25} µg/m³). Keep bedroom doors/windows closed and avoid dry broom sweeping.`,
      impactTag: 'Blocks peak inversion dose',
    },
    {
      id: 'morning-mop',
      timeBlock: 'Morning',
      title: 'Wet-mop floors & skip indoor agarbatti / dhoop',
      detail:
        'Wet mopping traps settled ultrafine dust instead of resuspending it. Pause incense sticks and mosquito coils today to save ~15% indoor PM2.5.',
      impactTag: '-15% indoor PM2.5',
    },
    {
      id: 'commute-n95',
      timeBlock: 'Commute',
      title: highSmog
        ? `Mandatory fitted N95/FFP2 for ${ctx.commuteKm} km ${commuteLabel} travel`
        : `Use fitted N95 mask on high-traffic stretches (${commuteLabel})`,
      detail:
        ctx.commuteMode === 'petrol-car' || ctx.commuteMode === 'diesel-car'
          ? 'Keep car AC on Recirculate mode (not fresh-air intake) in traffic jams to cut cabin NO₂ and PM2.5.'
          : 'Check nose-clip seal so air does not bypass the filter. Avoid cloth or loose surgical masks.',
      impactTag: '-80% inhaled PM2.5',
    },
    {
      id: 'afternoon-window',
      timeBlock: 'Afternoon Window',
      title: `Open cross-ventilation & step out only in ${ctx.safeWindow}`,
      detail: `Cleanest 3-hour window averages ${ctx.safeWindowAvgPm25} µg/m³ PM2.5. Flush stale indoor CO₂ for 20–30 minutes, then close up before sunset.`,
      impactTag: 'Safest outdoor window',
    },
    {
      id: 'evening-kitchen',
      timeBlock: 'Evening',
      title:
        ctx.cookingFuel === 'biomass' || ctx.cookingFuel === 'lpg'
          ? 'Run kitchen exhaust + crack kitchen window during tadka/frying'
          : 'Keep kitchen exhaust running while cooking dinner',
      detail:
        ctx.cookingFuel === 'biomass'
          ? 'Solid/biomass cooking spikes indoor PM2.5 and CO above 500 µg/m³ — isolate kitchen and ventilate heavily.'
          : 'High-heat frying and LPG combustion generate ultrafine particles and NO₂; keep lids on pans when possible.',
      impactTag: 'Cuts indoor NO₂ & PM spikes',
    },
    {
      id: 'night-purify',
      timeBlock: 'Night',
      title:
        ctx.budgetTier === 'zero-cost'
          ? 'Seal bedroom door gaps with damp towels before sleeping'
          : `Run ${ctx.budgetTier === 'diy-hepa' ? 'DIY H13 HEPA unit' : 'HEPA purifier'} targeting ${ctx.requiredCadrRecommended} m³/h CADR`,
      detail: `For your ${ctx.roomSqFt} sq ft room (${ctx.roomVolumeM3} m³), maintaining ${ctx.requiredCadrRange} m³/h keeps overnight PM2.5 low during nighttime inversion.`,
      impactTag: '-70% overnight exposure',
    },
    {
      id: 'night-recovery',
      timeBlock: 'Night',
      title: 'Saline nasal rinse & hydration before bed',
      detail:
        'Warm saline nasal wash or plain steam clears trapped soot from upper airways; hydrate well and keep rescue inhalers bedside if sensitive.',
      impactTag: 'Airway recovery',
    },
  ];

  const familyProtection: FamilyProtectionCard[] = [];

  if (ctx.members.includes('Kids')) {
    familyProtection.push({
      group: 'Kids',
      advice: [
        highSmog
          ? `AQI is ${ctx.cpcbAqi} (${ctx.category}) — pause outdoor sports and morning assembly; shift play indoors.`
          : `Schedule outdoor play strictly within ${ctx.safeWindow} (${ctx.safeWindowAvgPm25} µg/m³ PM2.5).`,
        'Provide a child-sized fitted KN95/N95 for school bus/van waits along main roads.',
        'Pack warm water and vitamin-C rich fruits (amla, guava, oranges) to reduce airway oxidative stress.',
      ],
    });
  }

  if (ctx.members.includes('Seniors')) {
    familyProtection.push({
      group: 'Seniors',
      advice: [
        `Shift morning walks from ${ctx.worstWindow} to ${ctx.safeWindow} or walk indoors in a ventilated hallway.`,
        'Monitor blood pressure and breathlessness if AQI exceeds 300; keep bedroom air filtered overnight.',
        'Avoid morning balcony tea when street smog peaks; wait for afternoon sunshine.',
      ],
    });
  }

  if (ctx.members.includes('Asthma') || ctx.members.includes('Cardiac')) {
    familyProtection.push({
      group: 'Respiratory/Cardiac',
      advice: [
        'Keep prescribed rescue inhalers / nebulizer / cardiac meds within reach and never skip controller doses during winter peaks.',
        'Avoid all strenuous outdoor exercise today; track resting pulse or peak-flow if coughing/wheezing starts.',
        `At ${ctx.cigarettesPerDay} cigarettes/day equivalent (${ctx.pm25} µg/m³), even brief unmasked walks near traffic can trigger bronchospasm — wear a valveless fitted N95.`,
      ],
    });
  }

  if (ctx.members.includes('Commuter') || familyProtection.length === 0) {
    familyProtection.push({
      group: 'Commuters',
      advice: [
        `Wear a tight-sealing N95 (two-strap head harness seals far better than ear-loops) on your ${ctx.commuteKm} km commute.`,
        'If possible on Stage II+ days (AQI > 300), switch from 2-wheeler/car to Metro or WFH to cut both roadside PM2.5 and CO₂.',
        'Wash face and rinse eyes with clean water immediately on reaching office/home.',
      ],
    });
  }

  const indoorHacks: IndoorHack[] = [
    {
      title:
        ctx.budgetTier === 'diy-hepa'
          ? `₹${DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')} DIY H13 HEPA Box Purifier`
          : ctx.budgetTier === 'branded'
            ? `True-HEPA Purifier (CADR ${ctx.requiredCadrRange} m³/h)`
            : 'Zero-Cost Door/Window Gap Sealing',
      detail:
        ctx.budgetTier === 'diy-hepa'
          ? '150mm exhaust fan (₹750) + genuine H13/H14 cylindrical HEPA filter (₹1,000) + switch/wire (₹65) + cardboard shroud & tape (₹150). Drops bedroom PM2.5 sharply in 40–45 min. Note: removes particles only, not NO₂/CO.'
          : ctx.budgetTier === 'branded'
            ? `Size your unit for ${ctx.roomVolumeM3} m³ room volume at 4.5 ACH (${ctx.requiredCadrRecommended} m³/h). Disable any ionizer/UV mode.`
            : 'Roll damp cotton towels along window tracks and under main doors during peak inversion hours; keep kitchen exhaust on.',
      cost:
        ctx.budgetTier === 'diy-hepa'
          ? '₹1,965–₹2,500'
          : ctx.budgetTier === 'branded'
            ? '₹12,000–₹23,000'
            : '₹0',
    },
    {
      title: 'Wet Mopping + Microfiber Dusting',
      detail:
        'Replace morning jhadu/dry sweeping with damp mopping so settled PM10 and soot do not become airborne again.',
      cost: '₹0',
    },
    {
      title: 'Timed Afternoon Flush',
      detail: `Open opposite windows for 25 minutes during ${ctx.safeWindow} (${ctx.safeWindowAvgPm25} µg/m³) to purge indoor CO₂ buildup, then seal before 5 PM.`,
      cost: '₹0',
    },
  ];

  const sustainableSwaps: SustainableSwap[] = [
    {
      swap:
        ctx.commuteMode === 'metro' || ctx.commuteMode === 'wfh'
          ? 'Maintain low-emission Metro/WFH routine & encourage carpooling in your RWA'
          : `Swap ${commuteLabel} (${ctx.commuteKm} km one-way) to Metro or 2-person Carpool 3 days/week`,
      impact: 'Cuts roadside PM2.5 inhalation by ~60% during transit and trims tailpipe NO₂ + CO₂.',
    },
    {
      swap:
        ctx.cookingFuel === 'biomass'
          ? 'Transition from solid fuel to LPG/PNG or induction for indoor cooking'
          : 'Pre-soak dals/rice and use pressure cookers + lids to cut stove burn time',
      impact: 'Lowers indoor NO₂ and ultrafine cooking aerosols inside small apartments.',
    },
    {
      swap: 'Report leaf/garbage burning to local municipal helpline & avoid firecrackers/incense',
      impact: 'Prevents hyper-local PM2.5 spikes that raise neighborhood AQI by 100+ points.',
    },
  ];

  const whatsappEnglish = `🛡️ *MASX Alert — ${ctx.city}*\n• CPCB AQI: *${ctx.cpcbAqi}* (${ctx.category}) | ${ctx.grapStage}\n• Health Dose: *≈ ${ctx.cigarettesPerDay} cigarettes/day* (PM2.5: ${ctx.pm25} µg/m³)\n• ⚠️ *Avoid Outside:* ${ctx.worstWindow} (avg ${ctx.worstWindowAvgPm25} µg/m³)\n• ✅ *Best Window to Ventilate/Walk:* ${ctx.safeWindow} (avg ${ctx.safeWindowAvgPm25} µg/m³)\n• 😷 Today's Must-Do: Fitted N95 outdoors, wet-mop indoors (no broom/incense), run room purifier (${ctx.requiredCadrRecommended} m³/h CADR target) at night.`;

  const whatsappHinglish = `🛡️ *MASX Smog Alert — ${ctx.city}*\n• Aaj ka CPCB AQI: *${ctx.cpcbAqi}* (${ctx.category}) | ${ctx.grapStage}\n• Hawa ka asar: *≈ ${ctx.cigarettesPerDay} cigarettes/day* ke barabar (PM2.5: ${ctx.pm25} µg/m³)\n• ⚠️ *Is time bahar mat niklein:* ${ctx.worstWindow} (avg ${ctx.worstWindowAvgPm25} µg/m³)\n• ✅ *Khidki kholne / walk ka best time:* ${ctx.safeWindow} (avg ${ctx.safeWindowAvgPm25} µg/m³)\n• 😷 Family ke liye zaroori: Bahar fitted N95 pehnein, ghar mein jhadu ki jagah geela pocha lagayein, agarbatti band rakhein aur raat ko bedroom seal karke purifier chalayein.`;

  return {
    headline,
    dailyChecklist,
    familyProtection,
    indoorHacks,
    sustainableSwaps,
    whatsappEnglish,
    whatsappHinglish,
  };
}

export function generateFallbackChatReply(
  query: string,
  ctx: PlanContextPayload,
): string {
  const q = query.toLowerCase();

  if (q.includes('main road') || q.includes('window') || q.includes('ventilat')) {
    return `For a home on a busy main road in ${ctx.city} (current CPCB AQI ${ctx.cpcbAqi}, ${ctx.category}):\n\n• **Best ventilation window today:** **${ctx.safeWindow}** (avg PM2.5 **${ctx.safeWindowAvgPm25} µg/m³**). Open only inner/backyard-facing windows for 20–25 minutes then.\n• **Keep sealed during:** **${ctx.worstWindow}** (avg **${ctx.worstWindowAvgPm25} µg/m³**), plus morning/evening rush hour (8–10 AM & 6–9 PM) when roadside NO₂ and brake/tailpipe PM2.5 spike.\n• **Tip:** Put damp cloth strips along road-facing window tracks and run a HEPA or DIY box-fan purifier (target **${ctx.requiredCadrRecommended} m³/h CADR** for your ${ctx.roomSqFt} sq ft room).`;
  }

  if (q.includes('diy') || q.includes('2,500') || q.includes('2500') || q.includes('2000') || q.includes('hepa') || q.includes('build')) {
    return `Here is the **₹1,965–₹2,500 DIY H13 HEPA Purifier** build sized for your ${ctx.roomSqFt} sq ft room (target **${ctx.requiredCadrRecommended} m³/h CADR**):\n\n1. **150mm AC Exhaust Fan** (~₹750) — high static airflow.\n2. **Genuine H13/H14 HEPA Filter** (~₹1,000) — check for H13/H14 label.\n3. **Inline switch, wire & 2-pin plug** (~₹65) + **rigid cardboard/plywood shroud, foam gasket & tape** (~₹150).\n\n**Assembly:** Seal the filter airtight to the fan intake side with gasket + tape so zero air bypasses the pleats, mount inside a closed room, and run continuously (expect indoor PM2.5 to drop sharply in 40–45 min).\n\n⚠️ **Caveat:** Removes particles only — does NOT remove NO₂, VOCs, or CO. Use a genuine H13/H14 filter and follow electrical safety.`;
  }

  if (q.includes('kid') || q.includes('school') || q.includes('bus') || q.includes('morning')) {
    return `For your child's morning school bus commute in ${ctx.city} (today's AQI **${ctx.cpcbAqi}**, worst window **${ctx.worstWindow}** averaging **${ctx.worstWindowAvgPm25} µg/m³**):\n\n• **Masking:** Use a child-sized fitted **KN95 / N95** while waiting at the bus stop — cloth or surgical masks leak unfiltered PM2.5 around the cheeks.\n• **Bus wait timing:** Reach the stop just 3–5 minutes before arrival rather than standing roadside for 15 minutes.\n• **After school:** Shift outdoor play to **${ctx.safeWindow}** (avg **${ctx.safeWindowAvgPm25} µg/m³**) if AQI allows, or keep play indoors when AQI > 300.\n• **Recovery:** Give warm water/fluids and rinse face + nostrils after returning home.`;
  }

  if (q.includes('mask') || q.includes('n95') || q.includes('kn95') || q.includes('surgical')) {
    return `For ${ctx.city} smog (AQI **${ctx.cpcbAqi}**, dominant pollutant **${ctx.dominantPollutant}**, ≈ **${ctx.cigarettesPerDay} cigarettes/day**):\n\n• **Best choice:** **Certified N95 / FFP2 / BIS-certified KN95** with a moldable metal nose clip and snug cheek seal (headband straps seal tighter than ear-loops).\n• **Avoid:** Cloth masks, hankies/dupattas, and loose blue surgical masks — PM2.5 is 30× thinner than human hair and passes right around gaps.\n• **Usage tip:** Replace when breathing resistance rises or inner lining gets damp/soiled (~30–40 hours of commute use). Skip exhalation valves if protecting others from droplets.`;
  }

  return `In **${ctx.city}** right now, CPCB AQI is **${ctx.cpcbAqi}** (**${ctx.category}**, **${ctx.grapStage}**), equal to **≈ ${ctx.cigarettesPerDay} cigarettes/day** (PM2.5: **${ctx.pm25} µg/m³**).\n\n• **Best window to step out/ventilate:** **${ctx.safeWindow}** (avg ${ctx.safeWindowAvgPm25} µg/m³)\n• **Avoid outdoors:** **${ctx.worstWindow}** (avg ${ctx.worstWindowAvgPm25} µg/m³)\n• **Your room target:** **${ctx.requiredCadrRecommended} m³/h CADR** (${ctx.roomSqFt} sq ft).\n\nWear a fitted N95 outdoors, wet-mop indoors instead of sweeping, and keep doors/windows sealed outside the afternoon window.`;
}
