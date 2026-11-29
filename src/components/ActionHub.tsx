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
import { ExpandableDetail } from './ExpandableDetail';
import type {
  BudgetTier,
  CadrResult,
  FamilyActionPlan,
  FamilyProtectionCard,
} from '../lib/types';

export type ActionHubTabId = 'checklist' | 'family' | 'cadr' | 'whatsapp';

interface ActionHubProps {
  plan: FamilyActionPlan;
  checkedIds: Record<string, boolean>;
  cadr: CadrResult;
  budgetTier: BudgetTier;
  roomSqFt: number;
  ceilingHeightFt: number;
  allowedTabs?: ActionHubTabId[];
  onToggleChecklist: (id: string) => void;
}

type TabId = ActionHubTabId;

const PROTECTION_STYLES: Record<
  FamilyProtectionCard['group'],
  { border: string; bg: string; badge: string; text: string }
> = {
  Kids: {
    border: 'border-sky-200',
    bg: 'bg-sky-50/70',
    badge: 'bg-sky-100 text-sky-800 border-sky-200',
    text: 'text-sky-950',
  },
  Seniors: {
    border: 'border-amber-200',
    bg: 'bg-amber-50/70',
    badge: 'bg-amber-100 text-amber-900 border-amber-200',
    text: 'text-amber-950',
  },
  'Respiratory/Cardiac': {
    border: 'border-rose-200',
    bg: 'bg-rose-50/70',
    badge: 'bg-rose-100 text-rose-900 border-rose-200',
    text: 'text-rose-950',
  },
  Commuters: {
    border: 'border-emerald-200',
    bg: 'bg-emerald-50/70',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    text: 'text-emerald-950',
  },
};

export function ActionHub({
  plan,
  checkedIds,
  cadr,
  budgetTier,
  roomSqFt,
  ceilingHeightFt,
  allowedTabs,
  onToggleChecklist,
}: ActionHubProps) {
  const initialTab: TabId = allowedTabs && allowedTabs.length > 0 ? allowedTabs[0] : 'checklist';
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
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

  const allTabs: Array<{ id: TabId; label: string; icon: typeof CheckSquare }> = [
    { id: 'checklist', label: 'Daily Action Checklist', icon: CheckSquare },
    { id: 'family', label: 'Family Protection', icon: HeartPulse },
    { id: 'cadr', label: 'Indoor Air & CADR Lab', icon: Wind },
    { id: 'whatsapp', label: 'WhatsApp Alert', icon: MessageSquareShare },
  ];
  const tabs = allowedTabs
    ? allTabs.filter((t) => allowedTabs.includes(t.id))
    : allTabs;
  const resolvedTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0]?.id ?? 'checklist';

  return (
    <section className="elevated-card p-6" aria-label="Action Hub">
      {/* Headline Banner */}
      <div className="mb-5 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
        <p className="text-sm font-semibold leading-snug text-emerald-950">
          {plan.headline}
        </p>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Action Hub Tabs"
        className="mb-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = resolvedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition sm:justify-start ${
                active
                  ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Daily Action Checklist */}
      {resolvedTab === 'checklist' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-xs font-medium text-slate-600">
              Today's Progress:{' '}
              <span className="tabular-nums font-bold text-slate-900">
                {completedCount} / {totalTasks}
              </span>{' '}
              actions completed ({progressPct}%)
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 sm:w-56">
              <div
                className="h-full rounded-full bg-emerald-600 transition-all duration-300"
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
                  className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                    checked
                      ? 'border-emerald-200 bg-emerald-50/60 opacity-85'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleChecklist(item.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 bg-white accent-emerald-600"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        <Clock className="h-3 w-3 text-emerald-600" />
                        {item.timeBlock}
                      </span>
                      <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                        {item.impactTag}
                      </span>
                    </div>
                    <div
                      className={`mt-1.5 text-sm font-bold ${
                        checked ? 'line-through text-slate-400' : 'text-slate-900'
                      }`}
                    >
                      {item.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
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
      {resolvedTab === 'family' && (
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
                        className={`flex items-start gap-2 text-xs leading-relaxed ${style.text}`}
                      >
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-70" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          {plan.sustainableSwaps.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-700">
                <Leaf className="h-4 w-4" />
                <span>Simple Daily Swaps</span>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {plan.sustainableSwaps.map((s, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs"
                  >
                    <div className="font-bold text-slate-900">{s.swap}</div>
                    <p className="mt-1 leading-relaxed text-slate-600">{s.impact}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Indoor Air & CADR Lab */}
      {resolvedTab === 'cadr' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Air Cleaner Power Needed
              </div>
              <div
                className="mt-1 tabular-nums text-3xl font-extrabold text-slate-900"
                data-testid="cadr-required"
              >
                {cadr.requiredCadrRecommended} m³/h
              </div>
              <div className="mt-0.5 text-xs text-emerald-900">
                Sized for your {roomSqFt} sq ft room
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Estimated Cost
              </div>
              <div className="mt-1 text-xl font-extrabold text-slate-900">
                {cadr.estimatedCostLabel}
              </div>
              <div className="mt-0.5 text-xs text-slate-600 capitalize">
                Budget choice: {budgetTier.replace('-', ' ')}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <h3 className="text-sm font-bold text-slate-900">{cadr.recommendationTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {cadr.recommendationDetail}
            </p>
          </div>

          <ExpandableDetail label="Details (Room Volume, Formula & DIY Build)">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-slate-500">
                    Exact Room Volume
                  </div>
                  <div
                    className="mt-0.5 tabular-nums text-lg font-extrabold text-slate-900"
                    data-testid="cadr-volume"
                  >
                    {cadr.roomVolumeM3} m³
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {roomSqFt} sq ft × {ceilingHeightFt} ft × 0.0283168
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-[11px] font-medium text-slate-500">
                    4–5 ACH CADR Formula
                  </div>
                  <div className="mt-0.5 tabular-nums text-lg font-extrabold text-slate-900">
                    {cadr.requiredCadrMin}–{cadr.requiredCadrMax} m³/h
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Recommended: {cadr.roomVolumeM3} m³ × 4.5 ACH = {cadr.requiredCadrRecommended} m³/h
                  </div>
                </div>
              </div>

              <DiyHepaCard defaultOpen={true} />
            </div>
          </ExpandableDetail>

          {plan.indoorHacks.length > 0 && (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {plan.indoorHacks.map((hack, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{hack.title}</span>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {hack.cost}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-slate-600">{hack.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: WhatsApp Alert */}
      {resolvedTab === 'whatsapp' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setWhatsappLang('english')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  whatsappLang === 'english'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setWhatsappLang('hinglish')}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  whatsappLang === 'hinglish'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hinglish
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyWhatsapp()}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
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

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
              WhatsApp Family Group Preview ({whatsappLang === 'english' ? 'English' : 'Hinglish'})
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 sm:text-sm">
              {currentWhatsappText}
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
