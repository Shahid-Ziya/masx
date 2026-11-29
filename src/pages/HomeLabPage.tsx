import { useState } from 'react';
import { ClipboardCheck, ExternalLink, Home, Megaphone } from 'lucide-react';
import { ActionHub } from '../components/ActionHub';
import type {
  BudgetTier,
  CadrResult,
  FamilyActionPlan,
  HouseholdProfile,
} from '../lib/types';

interface HomeLabPageProps {
  profile: HouseholdProfile;
  plan: FamilyActionPlan;
  checkedIds: Record<string, boolean>;
  cadr: CadrResult;
  cpcbAqi: number;
  onChangeProfile: (next: HouseholdProfile) => void;
  onToggleChecklist: (id: string) => void;
}

const HOME_AUDIT_ITEMS: Array<{ id: string; title: string; tip: string }> = [
  {
    id: 'audit-mop',
    title: 'Wet mop instead of dry sweeping (jhadu)',
    tip: 'Stops settled dust from flying back into room air.',
  },
  {
    id: 'audit-exhaust',
    title: 'Run kitchen exhaust / chimney during tadka & frying',
    tip: 'Clears cooking smoke and gas fumes before they enter bedrooms.',
  },
  {
    id: 'audit-incense',
    title: 'Skip agarbatti, dhoop & mosquito coils on Very Poor+ days',
    tip: 'One stick inside a closed room spikes PM2.5 like heavy traffic.',
  },
  {
    id: 'audit-towel',
    title: 'Seal night bedroom door gap with a rolled damp towel',
    tip: 'Blocks hallway and outside smoke from sneaking in while sleeping.',
  },
];

export function HomeLabPage({
  profile,
  plan,
  checkedIds,
  cadr,
  cpcbAqi,
  onChangeProfile,
  onToggleChecklist,
}: HomeLabPageProps) {
  const [auditDone, setAuditDone] = useState<Record<string, boolean>>({});

  const auditCompletedCount = HOME_AUDIT_ITEMS.filter((i) => auditDone[i.id]).length;

  return (
    <div className="space-y-8">
      {/* 1. Room Sizing Controls + Reused Room CADR Calculator & DIY H13 HEPA Guide */}
      <div className="space-y-4">
        <section className="elevated-card p-6" aria-label="Room Sizing Controls">
          <div className="mb-4 flex items-center gap-2">
            <Home className="h-4 w-4 text-emerald-600" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Home Lab: Room Size, CADR & DIY H13 HEPA Guide
              </h2>
              <p className="text-xs text-slate-600">
                Tune your bedroom size and purifier budget to calculate required airflow and the ₹1,965 DIY HEPA build.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="lab-room-sqft"
                className="mb-1 block text-xs font-semibold text-slate-600"
              >
                Room Size (sq ft)
              </label>
              <input
                id="lab-room-sqft"
                type="number"
                min={40}
                max={2000}
                step={10}
                value={profile.roomSqFt}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    roomSqFt: Math.max(40, Number.parseFloat(e.target.value) || 40),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="lab-ceiling-ft"
                className="mb-1 block text-xs font-semibold text-slate-600"
              >
                Ceiling Height (ft)
              </label>
              <input
                id="lab-ceiling-ft"
                type="number"
                min={6}
                max={20}
                step={0.5}
                value={profile.ceilingHeightFt}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    ceilingHeightFt: Math.max(6, Number.parseFloat(e.target.value) || 9),
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="lab-budget-tier"
                className="mb-1 block text-xs font-semibold text-slate-600"
              >
                Budget Tier
              </label>
              <select
                id="lab-budget-tier"
                value={profile.budgetTier}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    budgetTier: e.target.value as BudgetTier,
                  })
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 outline-none focus:border-emerald-500"
              >
                <option value="zero-cost">₹0 Zero-Cost</option>
                <option value="diy-hepa">₹2,500 DIY HEPA</option>
                <option value="branded">₹12k–₹23k Branded</option>
              </select>
            </div>
          </div>
        </section>

        <ActionHub
          plan={plan}
          checkedIds={checkedIds}
          cadr={cadr}
          budgetTier={profile.budgetTier}
          roomSqFt={profile.roomSqFt}
          ceilingHeightFt={profile.ceilingHeightFt}
          allowedTabs={['cadr']}
          onToggleChecklist={onToggleChecklist}
        />
      </div>

      {/* 3. Indian Home Pollution Audit Checklist */}
      <section
        className="elevated-card p-6"
        aria-label="Indian Home Pollution Audit Checklist"
      >
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-600">
              <ClipboardCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Indian Home Pollution Audit
              </h2>
              <p className="text-xs text-slate-600">
                Quick indoor habits that cut smoke inside bedrooms {cpcbAqi > 300 ? '(extra important on Very Poor+ days!)' : ''}.
              </p>
            </div>
          </div>
          <span className="self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 sm:self-auto">
            {auditCompletedCount} / {HOME_AUDIT_ITEMS.length} checked
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {HOME_AUDIT_ITEMS.map((item) => {
            const done = !!auditDone[item.id];
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${
                  done
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                }`}
              >
                <input
                  type="checkbox"
                  checked={done}
                  onChange={() =>
                    setAuditDone((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-emerald-600"
                />
                <div>
                  <div
                    className={`text-sm font-bold ${
                      done ? 'line-through text-slate-400' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">{item.tip}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* 4. Civic Action Card: CPCB Sameer App & National AQI Portal */}
      <section
        className="elevated-card border border-emerald-200 bg-emerald-50/40 p-6"
        aria-label="Report Local Smoke or Dust"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-white text-emerald-700 shadow-2xs">
              <Megaphone className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Report Local Smoke or Dust
              </h2>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                Spot open garbage burning, construction dust, or heavy smoke nearby? File a photo complaint via CPCB's official Sameer app or verify official monitoring stations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="https://play.google.com/store/apps/details?id=com.cpcb&hl=en_IN"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
            >
              <span>Report on CPCB Sameer App</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
            <a
              href="https://airquality.cpcb.gov.in/AQI_India/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              <span>CPCB National AQI Portal</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
