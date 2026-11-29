import { DIY_HEPA_TOTAL_INR } from './cadr';
import { isAirQualityRelated, OFF_TOPIC_REFUSAL_REPLY } from './fallback';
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
    ? `${ctx.city} Air Alert: AQI is ${ctx.cpcbAqi} (${ctx.category}) — Stay indoors and open windows only between ${ctx.safeWindow}`
    : highSmog
      ? `${ctx.city} Today: AQI ${ctx.cpcbAqi} (${ctx.category}) — Equal to ${ctx.cigarettesPerDay} cigarettes/day. Mask up outdoors and open windows only at ${ctx.safeWindow}.`
      : `${ctx.city} Today: AQI ${ctx.cpcbAqi} (${ctx.category}) — Best time for fresh air is ${ctx.safeWindow}.`;

  const dailyChecklist: ChecklistItem[] = [
    {
      id: 'morning-seal',
      timeBlock: 'Morning',
      title: morningRatioHigh
        ? `Keep windows shut during ${ctx.worstWindow}`
        : 'Skip early morning walks outside today',
      detail: `Cold morning air traps smoke near the ground (${ctx.worstWindow}, avg ${ctx.worstWindowAvgPm25} µg/m³). Keep main doors and windows closed.`,
      impactTag: 'Avoids worst smoke',
    },
    {
      id: 'morning-mop',
      timeBlock: 'Morning',
      title: 'Wet mop floors instead of sweeping (jhadu)',
      detail:
        'A wet mop picks up fine dust without throwing it back into the air. Skip agarbatti, dhoop, and mosquito coils inside today.',
      impactTag: '-15% indoor smoke',
    },
    {
      id: 'commute-n95',
      timeBlock: 'Commute',
      title: highSmog
        ? `Wear a snug N95 mask for your ${ctx.commuteKm} km ${commuteLabel} trip`
        : `Keep a fitted N95 mask handy for ${commuteLabel} travel`,
      detail:
        ctx.commuteMode === 'petrol-car' || ctx.commuteMode === 'diesel-car'
          ? 'Switch car AC to inside-air loop (recirculate) in traffic so road smoke does not enter.'
          : 'Press the metal nose clip tight so air passes through the filter. Cloth or blue surgical masks do not stop smog.',
      impactTag: '-80% smoke inhaled',
    },
    {
      id: 'afternoon-window',
      timeBlock: 'Afternoon Window',
      title: `Open windows for 20–30 min around ${ctx.safeWindow}`,
      detail: `This is the cleanest part of the day (avg ${ctx.safeWindowAvgPm25} µg/m³). Let stale room air out, then close windows before 7 PM.`,
      impactTag: 'Best fresh-air time',
    },
    {
      id: 'evening-kitchen',
      timeBlock: 'Evening',
      title: 'Turn on kitchen exhaust fan while making tadka',
      detail:
        ctx.cookingFuel === 'biomass'
          ? 'Wood or solid fuel fills rooms with heavy smoke. Cook with maximum kitchen ventilation.'
          : 'Frying and tadka release tiny smoke droplets indoors. Keep the exhaust fan on and cover pans.',
      impactTag: 'Cleaner kitchen air',
    },
    {
      id: 'night-purify',
      timeBlock: 'Night',
      title:
        ctx.budgetTier === 'zero-cost'
          ? 'Tuck damp towels under bedroom door gaps at night'
          : `Run ${ctx.budgetTier === 'diy-hepa' ? 'your ₹2,000 DIY HEPA fan' : 'an air purifier'} (${ctx.requiredCadrRecommended} m³/h)`,
      detail: `Your ${ctx.roomSqFt} sq ft room needs ${ctx.requiredCadrRange} m³/h cleaning power to keep night air safe while everyone sleeps.`,
      impactTag: '-70% night smoke',
    },
    {
      id: 'night-recovery',
      timeBlock: 'Night',
      title: 'Drink warm water and rinse nose before bed',
      detail:
        'A warm water gargle or simple steam helps soothe dusty throats. Keep inhalers close if anyone has asthma.',
      impactTag: 'Easier breathing',
    },
  ];

  const familyProtection: FamilyProtectionCard[] = [];

  if (ctx.members.includes('Kids')) {
    familyProtection.push({
      group: 'Kids',
      advice: [
        highSmog
          ? `AQI is ${ctx.cpcbAqi} (${ctx.category}) — keep outdoor play and sports indoors today.`
          : `Send kids out to play only between ${ctx.safeWindow}.`,
        'Make sure they wear a child-size KN95/N95 mask while waiting for the school bus.',
        'Pack plenty of water plus Vitamin-C fruits like amla, guava, or oranges.',
      ],
    });
  }

  if (ctx.members.includes('Seniors')) {
    familyProtection.push({
      group: 'Seniors',
      advice: [
        `Move morning walks to ${ctx.safeWindow}, or walk inside the house.`,
        'Skip morning balcony tea while street smoke is thick; wait for afternoon sun.',
        'Check blood pressure regularly on heavy smog days and keep bedroom windows shut at night.',
      ],
    });
  }

  if (ctx.members.includes('Asthma') || ctx.members.includes('Cardiac')) {
    familyProtection.push({
      group: 'Respiratory/Cardiac',
      advice: [
        'Keep rescue inhalers, nebulizers, and daily medicines right beside the bed.',
        'Avoid brisk walks or heavy exercise outdoors today.',
        `Today's air equals ${ctx.cigarettesPerDay} cigarettes/day — always wear a tight N95 outside.`,
      ],
    });
  }

  if (ctx.members.includes('Commuter') || familyProtection.length === 0) {
    familyProtection.push({
      group: 'Commuters',
      advice: [
        `Wear a tight-fitting N95 mask on your ${ctx.commuteKm} km trip (avoid loose cloth masks).`,
        'Take the Metro or work from home when AQI crosses 300 to avoid road smoke.',
        'Wash your face and rinse your eyes as soon as you reach home or office.',
      ],
    });
  }

  const indoorHacks: IndoorHack[] = [
    {
      title:
        ctx.budgetTier === 'diy-hepa'
          ? `₹${DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')} DIY HEPA Room Cleaner`
          : ctx.budgetTier === 'branded'
            ? `Room Air Purifier (${ctx.requiredCadrRange} m³/h)`
            : 'Zero-Cost Window & Door Sealing',
      detail:
        ctx.budgetTier === 'diy-hepa'
          ? 'Tape a 150mm exhaust fan tightly onto a genuine H13 HEPA filter. Clears room dust in 40–45 min. Note: removes dust/smoke only, not gases.'
          : ctx.budgetTier === 'branded'
            ? `Pick a simple True-HEPA unit rated for ${ctx.requiredCadrRecommended} m³/h. Keep ionizer mode off.`
            : 'Press rolled damp towels into window gaps and under main doors during smoky hours.',
      cost:
        ctx.budgetTier === 'diy-hepa'
          ? '₹1,965–₹2,500'
          : ctx.budgetTier === 'branded'
            ? '₹12,000–₹23,000'
            : '₹0',
    },
    {
      title: 'Wet Mop Instead of Dry Broom',
      detail:
        'Dry sweeping lifts settled dust back into the air you breathe. Damp mopping traps it.',
      cost: '₹0',
    },
    {
      title: 'Quick Afternoon Air Refresh',
      detail: `Open two opposite windows for 25 minutes during ${ctx.safeWindow} (${ctx.safeWindowAvgPm25} µg/m³), then shut them tight.`,
      cost: '₹0',
    },
  ];

  const sustainableSwaps: SustainableSwap[] = [
    {
      swap:
        ctx.commuteMode === 'metro' || ctx.commuteMode === 'wfh'
          ? 'Keep riding the Metro or working from home on bad smog days'
          : `Swap ${commuteLabel} (${ctx.commuteKm} km) for Metro or Carpool 2–3 days a week`,
      impact: 'Cuts the road smoke you breathe by 60% and reduces tailpipe pollution.',
    },
    {
      swap:
        ctx.cookingFuel === 'biomass'
          ? 'Move from wood/coal stoves to LPG, PNG, or induction'
          : 'Soak dal/rice earlier and cook with lids on to cut gas burn time',
      impact: 'Keeps indoor kitchen air much cleaner for everyone at home.',
    },
    {
      swap: 'Say no to leaf burning, crackers, and indoor incense sticks',
      impact: 'Prevents sudden smoke spikes right outside your building.',
    },
  ];

  const whatsappEnglish = `🛡️ *MASX Family Alert — ${ctx.city}*\n• Today's AQI: *${ctx.cpcbAqi}* (${ctx.category}) | ${ctx.grapStage}\n• Smoke Risk: *≈ ${ctx.cigarettesPerDay} cigarettes/day* (PM2.5: ${ctx.pm25} µg/m³)\n• ⚠️ *Stay Indoors:* ${ctx.worstWindow} (avg ${ctx.worstWindowAvgPm25} µg/m³)\n• ✅ *Best Time to Open Windows / Walk:* ${ctx.safeWindow} (avg ${ctx.safeWindowAvgPm25} µg/m³)\n• 😷 Quick Tips: Wear N95 outdoors, wet-mop instead of jhadu, turn on kitchen exhaust for tadka, close windows by 7 PM.`;

  const whatsappHinglish = `🛡️ *MASX Family Alert — ${ctx.city}*\n• Aaj ka AQI: *${ctx.cpcbAqi}* (${ctx.category}) | ${ctx.grapStage}\n• Hawa ka asar: *≈ ${ctx.cigarettesPerDay} cigarettes/day* ke barabar (PM2.5: ${ctx.pm25} µg/m³)\n• ⚠️ *Is time bahar mat niklein:* ${ctx.worstWindow} (avg ${ctx.worstWindowAvgPm25} µg/m³)\n• ✅ *Khidki kholne / walk ka best time:* ${ctx.safeWindow} (avg ${ctx.safeWindowAvgPm25} µg/m³)\n• 😷 Zaroori tips: Bahar N95 pehnein, ghar mein jhadu ki jagah geela pocha lagayein, tadka lagate waqt exhaust chalayein aur shaam 7 baje se pehle khidki band karein.`;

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
  if (!isAirQualityRelated(query)) {
    return OFF_TOPIC_REFUSAL_REPLY;
  }

  const q = query.toLowerCase();

  if (q.includes('main road') || q.includes('window') || q.includes('ventilat')) {
    return `• Open only back or inner windows for 20 minutes during ${ctx.safeWindow} (cleanest window in ${ctx.city} today, avg ${ctx.safeWindowAvgPm25} µg/m³).\n• Keep road-facing windows shut all day, especially during ${ctx.worstWindow} and traffic rush hours.\n• Put damp cloth strips along window gaps and run a HEPA fan (${ctx.requiredCadrRecommended} m³/h needed for your room).`;
  }

  if (q.includes('diy') || q.includes('2,500') || q.includes('2500') || q.includes('2000') || q.includes('hepa') || q.includes('build')) {
    return `• Buy 4 items (~₹1,965 total): 150mm exhaust fan (₹750), genuine H13 HEPA filter (₹1,000), switch/wire (₹65), cardboard + tape (₹150).\n• Tape the filter airtight onto the fan intake side so no air leaks past the sides.\n• Run it inside a closed room (clears dust in ~45 min). Note: it catches dust/smoke only, not gases like NO₂ or CO.`;
  }

  if (q.includes('kid') || q.includes('school') || q.includes('bus') || q.includes('morning')) {
    return `• In ${ctx.city} today (AQI ${ctx.cpcbAqi}), give your child a snug child-size KN95/N95 mask for the bus stop.\n• Reach the bus stop 3–5 minutes before pickup so they spend less time near road smoke.\n• Shift outdoor games to ${ctx.safeWindow} (or keep play indoors if AQI stays above 300).`;
  }

  if (q.includes('mask') || q.includes('n95') || q.includes('kn95') || q.includes('surgical')) {
    return `• Pick a fitted N95, FFP2, or BIS-certified KN95 with a metal nose clip (${ctx.city} AQI is ${ctx.cpcbAqi}, ≈ ${ctx.cigarettesPerDay} cig/day).\n• Skip cloth masks, dupattas, and loose blue surgical masks—fine smog slips straight through gaps.\n• Press the nose wire flat against your cheeks so air filters properly.`;
  }

  return `• ${ctx.city} AQI is ${ctx.cpcbAqi} (${ctx.category}) right now—like breathing ${ctx.cigarettesPerDay} cigarettes/day.\n• Open windows or walk only around ${ctx.safeWindow}; avoid outside during ${ctx.worstWindow}.\n• Wear an N95 on the road, wet-mop instead of jhadu, and keep windows closed before evening.`;
}
