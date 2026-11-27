import { useCallback, useEffect, useRef, useState } from 'react';
import { generateFallbackPlan } from '../lib/fallbackPlan';
import { fetchFamilyPlan } from '../lib/geminiClient';
import type {
  AiEngineStatus,
  FamilyActionPlan,
  PlanContextPayload,
} from '../lib/types';

export function useGeminiPlan(context: PlanContextPayload, autoKey: string) {
  const [plan, setPlan] = useState<FamilyActionPlan>(() => generateFallbackPlan(context));
  const [aiStatus, setAiStatus] = useState<AiEngineStatus>('loading');
  const [activeModel, setActiveModel] = useState<string | undefined>(undefined);
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const abortRef = useRef<AbortController | null>(null);
  const latestContextRef = useRef<PlanContextPayload>(context);
  latestContextRef.current = context;

  const generatePlan = useCallback(async (overrideContext?: PlanContextPayload) => {
    const targetContext = overrideContext ?? latestContextRef.current;

    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    setAiStatus('loading');
    try {
      const result = await fetchFamilyPlan(targetContext, controller.signal);
      if (controller.signal.aborted) return;
      setPlan(result.plan);
      setAiStatus(result.source === 'gemini' ? 'live' : 'offline');
      setActiveModel(result.model);
      setCheckedIds({});
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setPlan(generateFallbackPlan(targetContext));
      setAiStatus('offline');
    }
  }, []);

  const toggleChecklistItem = useCallback((id: string) => {
    setCheckedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  // Auto-generate plan on initial Delhi load and whenever city/snapshot settles.
  useEffect(() => {
    const timer = setTimeout(() => {
      void generatePlan(latestContextRef.current);
    }, 350);

    return () => {
      clearTimeout(timer);
    };
  }, [autoKey, generatePlan]);

  return {
    plan,
    aiStatus,
    activeModel,
    checkedIds,
    toggleChecklistItem,
    generatePlan,
  };
}
