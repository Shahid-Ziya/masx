import { useState } from 'react';
import {
  CheckSquare,
  HeartPulse,
  Wind,
  MessageSquareShare,
  Copy,
  Check,
  Sparkles,
  Clock,
  Leaf,
} from 'lucide-react';
import { toast } from 'sonner';
import { DiyHepaCard } from './DiyHepaCard';
import type {
  BudgetTier,
  CadrResult,
  FamilyActionPlan,
  FamilyProtectionCard,
} from '../lib/types';

interface ActionHubProps {
  plan: FamilyActionPlan;
  checkedIds: Record<string, boolean>;
  cadr: CadrResult;
  budgetTier: BudgetTier;
  roomSqFt: number;
  ceilingHeightFt: number;
  onToggleChecklist: (id: string) => void;
}

type TabId = 'checklist' | 'family' | 'cadr' | 'whatsapp';

const PROTECTION_STYLES: Record<
  FamilyProtectionCard['group'],
  { border: string; bg: string; badge: string }
> = {
  Kids: {
    border: 'border-sky-500/35',
    bg: 'bg-sky-500/10',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/30',
  },
  Seniors: {
    border: 'border-amber-500/35',
    bg: 'bg-amber-500/10',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/30',
  },
  'Respiratory/Cardiac': {
    border: 'border-rose-500/35',
    bg: 'bg-rose-500/10',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/30',
  },
  Commuters: {
    border: 'border-emerald-500/35',
    bg: 'bg-emerald-500/10',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30',
  },
};

export function ActionHub({
  plan,
  checkedIds,
  cadr,
  budgetTier,
  roomSqFt,
  ceilingHeightFt,
  onToggleChecklist,
}: ActionHubProps) {
  const [activeTab, setActiveTab] = useState<TabId>('checklist');
  const [whatsappLang, setWhatsappLang] = useState<'english' | 'hinglish'>('english');
  const [copied, setCopied] = useState(false);

  const totalTasks = plan.dailyChecklist.length;
  const completedCount = plan.dailyChecklist.filter((item) => checkedIds[item.id]).length;
  const progressPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0;

  const currentWhatsappText =
    whatsappLang === 'english' ? plan.whatsappEnglish : plan.whatsappHinglish;

  const handleCopyWhatsapp = async () => {
    try {
      await navigator.clipboard.writeText(currentWhatsappText);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = currentWhatsappText;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    toast.success(
      `Copied ${whatsappLang === 'english' ? 'English' : 'Hinglish'} WhatsApp alert to clipboard!`,
    );
    setTimeout(() => setCopied(false), 2000);
  };

  const tabs: Array<{ id: TabId; label: string; icon: typeof CheckSquare }> = [
    { id: 'checklist', label: 'Daily Action Checklist', icon: CheckSquare },
    { id: 'family', label: 'Family Protection', icon: HeartPulse },
    { id: 'cadr', label: 'Indoor Air & CADR Lab', icon: Wind },
    { id: 'whatsapp', label: 'WhatsApp Alert', icon: MessageSquareShare },
  ];

  return (
    <section className="glass-card p-5" aria-label="Action Hub">
      {/* Headline Banner */}
      <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3.5">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
        <p className="text-sm font-medium leading-snug text-emerald-100">
          {plan.headline}
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Action Hub Tabs"
        className="mb-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition sm:justify-start ${
                active
                  ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.18)]'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Daily Action Checklist */}
      {activeTab === 'checklist' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs font-medium text-slate-300">
              Today's Shield Progress:{' '}
              <span className="tabular-nums font-bold text-white">
                {completedCount} / {totalTasks}
              </span>{' '}
              actions completed ({progressPct}%)
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/10 sm:w-56">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {plan.dailyChecklist.map((item) => {
              const checked = !!checkedIds[item.id];
              return (
                <label
                  key={item.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition ${
                    checked
                      ? 'border-emerald-500/35 bg-emerald-500/10 opacity-85'
                      : 'border-white/10 bg-white/[0.03] hover:border-white/20'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-white/20 bg-slate-900 accent-emerald-500"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-semibold text-slate-300">
                        <Clock className="h-3 w-3 text-emerald-400" />
                        {item.timeBlock}
                      </span>
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                        {item.impactTag}
                      </span>
                    </div>
                    <div
                      className={`mt-1.5 text-sm font-semibold ${
                        checked ? 'line-through text-slate-400' : 'text-white'
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Family Protection */}
      {activeTab === 'family' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {plan.familyProtection.map((card) => {
              const style =
                PROTECTION_STYLES[card.group] ?? PROTECTION_STYLES.Commuters;
              return (
                <div
                  key={card.group}
                  className={`rounded-2xl border p-4 ${style.border} ${style.bg}`}
                >
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold ${style.badge}`}
                  >
                    {card.group}
                  </span>
                  <ul className="mt-3 space-y-2">
                    {card.advice.map((line, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 text-xs leading-relaxed text-slate-100"
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-80" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {/* Sustainable Swaps */}
          {plan.sustainableSwaps.length > 0 && (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300">
                <Leaf className="h-4 w-4" />
                <span>Sustainable Low-Emission Swaps</span>
              </div>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {plan.sustainableSwaps.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-slate-950/40 p-3 text-xs"
                  >
                    <div className="font-semibold text-white">{s.swap}</div>
                    <p className="mt-1 text-slate-400 leading-relaxed">{s.impact}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Indoor Air & CADR Lab */}
      {activeTab === 'cadr' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="text-xs text-slate-400">Room Air Volume</div>
              <div
                className="mt-1 tabular-nums text-2xl font-extrabold text-white"
                data-testid="cadr-volume"
              >
                {cadr.roomVolumeM3} m³
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400">
                {roomSqFt} sq ft × {ceilingHeightFt} ft ceiling
              </div>
            </div>

            <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
              <div className="text-xs text-emerald-200">Required CADR (4.5 ACH)</div>
              <div
                className="mt-1 tabular-nums text-2xl font-extrabold text-white"
                data-testid="cadr-required"
              >
                {cadr.requiredCadrRecommended} m³/h
              </div>
              <div className="mt-0.5 text-[11px] text-emerald-200/80 tabular-nums">
                Range (4–5 ACH): {cadr.requiredCadrMin}–{cadr.requiredCadrMax} m³/h
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="text-xs text-slate-400">Estimated Budget</div>
              <div className="mt-1 text-lg font-bold text-white">
                {cadr.estimatedCostLabel}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-400 capitalize">
                Tier: {budgetTier.replace('-', ' ')}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
            <h3 className="text-sm font-bold text-white">{cadr.recommendationTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              {cadr.recommendationDetail}
            </p>
          </div>

          <DiyHepaCard defaultOpen={budgetTier === 'diy-hepa'} />

          {plan.indoorHacks.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {plan.indoorHacks.map((hack, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{hack.title}</span>
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                      {hack.cost}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-400">{hack.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: WhatsApp Alert */}
      {activeTab === 'whatsapp' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-white/10 bg-white/5 p-1">
              <button
                type="button"
                onClick={() => setWhatsappLang('english')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  whatsappLang === 'english'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setWhatsappLang('hinglish')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  whatsappLang === 'hinglish'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Hinglish
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyWhatsapp()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy WhatsApp Alert</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded-2xl border border-emerald-500/25 bg-[#0b1f1a] p-4 shadow-inner">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              WhatsApp Family Group Preview ({whatsappLang === 'english' ? 'English' : 'Hinglish'})
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-100 sm:text-sm">
              {currentWhatsappText}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
