import type { VercelRequest, VercelResponse } from '@vercel/node';

interface PlanContext {
  city: string;
  cpcbAqi: number;
  category: string;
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
  budgetTier: string;
  householdSize: number;
  members: string[];
  commuteMode: string;
  commuteKm: number;
  cookingFuel: string;
}

interface IncomingChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface GeminiRequestBody {
  mode?: 'plan' | 'chat';
  context?: PlanContext;
  messages?: IncomingChatMessage[];
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('```')) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/, '')
      .trim();
  }
  return trimmed;
}

function isValidPlan(data: unknown): boolean {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;

  if (typeof obj.headline !== 'string' || !obj.headline.trim()) return false;
  if (typeof obj.whatsappEnglish !== 'string' || !obj.whatsappEnglish.trim()) return false;
  if (typeof obj.whatsappHinglish !== 'string' || !obj.whatsappHinglish.trim()) return false;

  if (
    !Array.isArray(obj.dailyChecklist) ||
    obj.dailyChecklist.length < 6 ||
    obj.dailyChecklist.length > 8
  ) {
    return false;
  }

  for (const item of obj.dailyChecklist) {
    if (!item || typeof item !== 'object') return false;
    const row = item as Record<string, unknown>;
    if (
      typeof row.id !== 'string' ||
      typeof row.timeBlock !== 'string' ||
      typeof row.title !== 'string' ||
      typeof row.detail !== 'string' ||
      typeof row.impactTag !== 'string'
    ) {
      return false;
    }
  }

  if (!Array.isArray(obj.familyProtection) || obj.familyProtection.length === 0) {
    return false;
  }
  for (const card of obj.familyProtection) {
    if (!card || typeof card !== 'object') return false;
    const row = card as Record<string, unknown>;
    if (typeof row.group !== 'string' || !Array.isArray(row.advice) || row.advice.length === 0) {
      return false;
    }
  }

  if (!Array.isArray(obj.indoorHacks) || obj.indoorHacks.length === 0) return false;
  if (!Array.isArray(obj.sustainableSwaps) || obj.sustainableSwaps.length === 0) return false;

  return true;
}

function buildPlanPrompt(ctx: PlanContext): string {
  return `You are MASX, an urban air quality specialist helping an Indian family navigate severe winter smog.

CRITICAL RULES:
- NEVER invent, round differently, or recompute any number. Use the provided numbers EXACTLY as given in the JSON context below.
- Only select, tailor, and explain practical India-specific actions.
- Keep advice grounded in Indian urban realities (jhadu vs wet mopping, agarbatti/dhoop, tadka/kitchen exhaust, Metro vs 2-wheeler, CAQM GRAP, ₹2,000 DIY H13 HEPA box purifier if diy-hepa, N95 vs cloth/surgical mask).
- Return strictly valid JSON matching the exact schema below with NO markdown wrapper.

COMPUTED LIVE CONTEXT (DO NOT ALTER ANY NUMBER):
${JSON.stringify(ctx, null, 2)}

REQUIRED OUTPUT JSON SCHEMA:
{
  "headline": "string (1 concise sentence summarizing city, CPCB AQI, cigarettes/day & action focus)",
  "dailyChecklist": [
    {
      "id": "string",
      "timeBlock": "Morning|Commute|Afternoon Window|Evening|Night",
      "title": "string",
      "detail": "string",
      "impactTag": "string (short badge like '-80% inhaled PM2.5' or 'Safest window')"
    }
  ],
  "familyProtection": [
    {
      "group": "Kids|Seniors|Respiratory/Cardiac|Commuters",
      "advice": ["string", "string"]
    }
  ],
  "indoorHacks": [
    {
      "title": "string",
      "detail": "string",
      "cost": "string"
    }
  ],
  "sustainableSwaps": [
    {
      "swap": "string",
      "impact": "string"
    }
  ],
  "whatsappEnglish": "string (ready-to-forward WhatsApp alert mentioning exact city, CPCB AQI, cigarettes/day, worst window, best window, and top actions)",
  "whatsappHinglish": "string (natural Hinglish WhatsApp alert for family groups with exact same numbers and windows)"
}

CONSTRAINTS:
- dailyChecklist MUST contain 6 to 8 items ordered across Morning, Commute, Afternoon Window, Evening, Night.
- familyProtection MUST include cards matching the household members (${ctx.members.join(', ') || 'Commuter'}).
- Return ONLY the JSON object.`;
}

function buildChatSystemPrompt(ctx: PlanContext): string {
  return `You are MASX AI, an India-specific urban air quality assistant helping families survive winter smog.
Live Context (use these exact numbers when relevant; never invent numbers):
- City: ${ctx.city}
- CPCB AQI: ${ctx.cpcbAqi} (${ctx.category}), GRAP: ${ctx.grapStage}
- Dominant Pollutant: ${ctx.dominantPollutant}, PM2.5: ${ctx.pm25} µg/m³ (≈ ${ctx.cigarettesPerDay} cigarettes/day Berkeley Earth)
- Best Safe Window: ${ctx.safeWindow} (avg ${ctx.safeWindowAvgPm25} µg/m³)
- Worst Inversion Window: ${ctx.worstWindow} (avg ${ctx.worstWindowAvgPm25} µg/m³)
- Room: ${ctx.roomSqFt} sq ft, Required CADR: ${ctx.requiredCadrRecommended} m³/h (${ctx.requiredCadrRange} m³/h), Budget: ${ctx.budgetTier}
- Household Members: ${ctx.members.join(', ') || 'General family'}, Commute: ${ctx.commuteMode} (${ctx.commuteKm} km), Cooking: ${ctx.cookingFuel}

Instructions:
- Answer concisely in 3–5 short bullet points or 2 short paragraphs.
- Be practical, accurate, and India-specific (mention N95/FFP2 vs cloth/surgical, H13/H14 HEPA, DIY ₹1,965–₹2,500 exhaust-fan build caveat that HEPA removes particles only and not NO2/CO/VOCs, wet mopping, Metro/WFH).
- Never provide medical diagnoses; recommend consulting a doctor for worsening asthma/cardiac symptoms.`;
}

function extractCandidateText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const data = payload as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string; thought?: boolean }>;
      };
    }>;
  };
  const parts = data.candidates?.[0]?.content?.parts;
  if (!Array.isArray(parts)) return '';
  return parts
    .filter((p) => p && p.thought !== true && typeof p.text === 'string')
    .map((p) => p.text!)
    .join('')
    .trim();
}

async function callGeminiWithFallback(
  apiKey: string,
  primaryModel: string,
  requestBody: Record<string, unknown>,
  signal: AbortSignal,
): Promise<
  | { ok: true; data: unknown; model: string }
  | { ok: false; reason: string }
> {
  const candidates = Array.from(
    new Set([primaryModel, 'gemini-3.5-flash-lite'].filter(Boolean)),
  );
  let lastReason = 'upstream_error';

  for (const model of candidates) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(requestBody),
      signal,
    });

    if (upstream.ok) {
      const data = (await upstream.json()) as unknown;
      return { ok: true, data, model };
    }

    lastReason = `upstream_${upstream.status}`;
    if (upstream.status !== 404 && upstream.status !== 429 && upstream.status !== 503) {
      return { ok: false, reason: lastReason };
    }
  }

  return { ok: false, reason: lastReason };
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ fallback: true, reason: 'method_not_allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = (process.env.GEMINI_MODEL || 'gemini-3.8-flash').trim();

  if (!apiKey) {
    return res.status(200).json({ fallback: true, reason: 'missing_api_key' });
  }

  try {
    const body = (req.body ?? {}) as GeminiRequestBody;
    const mode = body.mode === 'chat' ? 'chat' : 'plan';
    const context = body.context;

    if (!context || typeof context !== 'object') {
      return res.status(200).json({ fallback: true, reason: 'missing_context' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);

    try {
      if (mode === 'plan') {
        const prompt = buildPlanPrompt(context);
        const result = await callGeminiWithFallback(
          apiKey,
          model,
          {
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.4,
            },
          },
          controller.signal,
        );

        if (!result.ok) {
          return res.status(200).json({
            fallback: true,
            reason: result.reason,
          });
        }

        const text = extractCandidateText(result.data);
        if (!text) {
          return res.status(200).json({ fallback: true, reason: 'empty_response' });
        }

        const parsed = JSON.parse(stripJsonFences(text)) as Record<string, unknown>;
        if (!isValidPlan(parsed)) {
          return res.status(200).json({ fallback: true, reason: 'invalid_schema' });
        }

        return res.status(200).json({
          ...parsed,
          _meta: { source: 'gemini', model: result.model },
        });
      }

      // mode === 'chat'
      const rawMessages = Array.isArray(body.messages) ? body.messages.slice(-10) : [];
      const contents = rawMessages
        .filter((m) => m && typeof m.content === 'string' && m.content.trim())
        .map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content.trim() }],
        }));

      if (contents.length === 0) {
        return res.status(200).json({ fallback: true, reason: 'empty_messages' });
      }

      const result = await callGeminiWithFallback(
        apiKey,
        model,
        {
          systemInstruction: {
            parts: [{ text: buildChatSystemPrompt(context) }],
          },
          contents,
          generationConfig: {
            temperature: 0.45,
            maxOutputTokens: 700,
          },
        },
        controller.signal,
      );

      if (!result.ok) {
        return res.status(200).json({
          fallback: true,
          reason: result.reason,
        });
      }

      const reply = extractCandidateText(result.data);
      if (!reply) {
        return res.status(200).json({ fallback: true, reason: 'empty_reply' });
      }

      return res.status(200).json({
        reply,
        _meta: { source: 'gemini', model: result.model },
      });
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return res.status(200).json({ fallback: true, reason: 'proxy_exception' });
  }
}
