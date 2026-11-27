import { generateFallbackChatReply, generateFallbackPlan } from './fallbackPlan';
import type {
  ChatMessage,
  FamilyActionPlan,
  PlanContextPayload,
} from './types';

export interface PlanResponse {
  plan: FamilyActionPlan;
  source: 'gemini' | 'offline';
  model?: string;
}

export interface ChatResponse {
  reply: string;
  source: 'gemini' | 'offline';
  model?: string;
}

function isValidPlanShape(data: unknown): data is FamilyActionPlan {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;

  if (typeof obj.headline !== 'string' || !obj.headline.trim()) return false;
  if (typeof obj.whatsappEnglish !== 'string' || !obj.whatsappEnglish.trim()) return false;
  if (typeof obj.whatsappHinglish !== 'string' || !obj.whatsappHinglish.trim()) return false;

  if (!Array.isArray(obj.dailyChecklist) || obj.dailyChecklist.length < 6 || obj.dailyChecklist.length > 8) {
    return false;
  }
  const checklistOk = obj.dailyChecklist.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).id === 'string' &&
      typeof (item as Record<string, unknown>).timeBlock === 'string' &&
      typeof (item as Record<string, unknown>).title === 'string' &&
      typeof (item as Record<string, unknown>).detail === 'string' &&
      typeof (item as Record<string, unknown>).impactTag === 'string',
  );
  if (!checklistOk) return false;

  if (!Array.isArray(obj.familyProtection) || obj.familyProtection.length === 0) return false;
  const protectionOk = obj.familyProtection.every(
    (card) =>
      card &&
      typeof card === 'object' &&
      typeof (card as Record<string, unknown>).group === 'string' &&
      Array.isArray((card as Record<string, unknown>).advice) &&
      ((card as Record<string, unknown>).advice as unknown[]).length > 0,
  );
  if (!protectionOk) return false;

  if (!Array.isArray(obj.indoorHacks) || obj.indoorHacks.length === 0) return false;
  if (!Array.isArray(obj.sustainableSwaps) || obj.sustainableSwaps.length === 0) return false;

  return true;
}

export async function fetchFamilyPlan(
  context: PlanContextPayload,
  signal?: AbortSignal,
): Promise<PlanResponse> {
  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'plan', context }),
      signal,
    });

    if (!response.ok) {
      return { plan: generateFallbackPlan(context), source: 'offline' };
    }

    const data = (await response.json()) as Record<string, unknown>;
    if (data && data.fallback === true) {
      return { plan: generateFallbackPlan(context), source: 'offline' };
    }

    if (isValidPlanShape(data)) {
      const meta = (data as unknown as { _meta?: { model?: string } })._meta;
      return {
        plan: {
          headline: data.headline,
          dailyChecklist: data.dailyChecklist,
          familyProtection: data.familyProtection,
          indoorHacks: data.indoorHacks,
          sustainableSwaps: data.sustainableSwaps,
          whatsappEnglish: data.whatsappEnglish,
          whatsappHinglish: data.whatsappHinglish,
        },
        source: 'gemini',
        model: meta?.model,
      };
    }

    return { plan: generateFallbackPlan(context), source: 'offline' };
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      throw err;
    }
    return { plan: generateFallbackPlan(context), source: 'offline' };
  }
}

export async function fetchChatReply(
  messages: ChatMessage[],
  context: PlanContextPayload,
): Promise<ChatResponse> {
  const latestUserText =
    [...messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  try {
    const response = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'chat',
        messages: messages.map((m) => ({ role: m.role, content: m.content })),
        context,
      }),
    });

    if (!response.ok) {
      return {
        reply: generateFallbackChatReply(latestUserText, context),
        source: 'offline',
      };
    }

    const data = (await response.json()) as {
      reply?: unknown;
      fallback?: boolean;
      _meta?: { model?: string };
    };

    if (!data || data.fallback === true || typeof data.reply !== 'string' || !data.reply.trim()) {
      return {
        reply: generateFallbackChatReply(latestUserText, context),
        source: 'offline',
      };
    }

    return {
      reply: data.reply.trim(),
      source: 'gemini',
      model: data._meta?.model,
    };
  } catch {
    return {
      reply: generateFallbackChatReply(latestUserText, context),
      source: 'offline',
    };
  }
}
