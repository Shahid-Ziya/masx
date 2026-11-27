import { Sparkles, Users, Home, Wallet, Car, Flame, Loader2 } from 'lucide-react';
import type {
  AiEngineStatus,
  BudgetTier,
  CommuteMode,
  CookingFuel,
  HouseholdProfile,
  MemberGroup,
} from '../lib/types';

interface CustomizerProps {
  profile: HouseholdProfile;
  aiStatus: AiEngineStatus;
  onChangeProfile: (next: HouseholdProfile) => void;
  onGeneratePlan: () => void;
}

const MEMBER_OPTIONS: MemberGroup[] = [
  'Kids',
  'Seniors',
  'Asthma',
  'Cardiac',
  'Commuter',
];

const COMMUTE_OPTIONS: Array<{ value: CommuteMode; label: string }> = [
  { value: 'petrol-2w', label: 'Petrol 2-Wheeler' },
  { value: 'petrol-car', label: 'Petrol Car' },
  { value: 'diesel-car', label: 'Diesel Car' },
  { value: 'metro', label: 'Metro' },
  { value: 'carpool', label: 'Carpool' },
  { value: 'wfh', label: 'WFH' },
];

const FUEL_OPTIONS: Array<{ value: CookingFuel; label: string }> = [
  { value: 'lpg', label: 'LPG Cylinder' },
  { value: 'png', label: 'Piped PNG' },
  { value: 'induction', label: 'Induction' },
  { value: 'biomass', label: 'Biomass / Solid' },
];

const BUDGET_OPTIONS: Array<{ value: BudgetTier; label: string; sub: string }> = [
  { value: 'zero-cost', label: '₹0 Zero-Cost', sub: 'Sealing & timing' },
  { value: 'diy-hepa', label: '₹2,500 DIY HEPA', sub: 'Exhaust fan + H13' },
  { value: 'branded', label: '₹12k–₹23k Branded', sub: 'Certified purifier' },
];

export function Customizer({
  profile,
  aiStatus,
  onChangeProfile,
  onGeneratePlan,
}: CustomizerProps) {
  const toggleMember = (m: MemberGroup) => {
    const exists = profile.members.includes(m);
    const nextMembers = exists
      ? profile.members.filter((item) => item !== m)
      : [...profile.members, m];
    onChangeProfile({
      ...profile,
      members: nextMembers.length > 0 ? nextMembers : [m],
    });
  };

  return (
    <section className="glass-card p-5" aria-label="Household and Home Customizer">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-white">
            Household & Home Customizer
          </h2>
          <p className="text-xs text-slate-400">
            Tailor your family protection checklist, room CADR sizing, and WhatsApp alert.
          </p>
        </div>

        <button
          type="button"
          onClick={onGeneratePlan}
          disabled={aiStatus === 'loading'}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.35)] transition hover:bg-emerald-400 disabled:opacity-70"
        >
          {aiStatus === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Building Family Plan...</span>
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Generate My Family Plan</span>
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Household Size + Members */}
        <div className="space-y-4">
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Users className="h-3.5 w-3.5 text-emerald-400" />
              Household Size
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[1, 2, 3, 4, 5, 6].map((size) => {
                const active = profile.householdSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => onChangeProfile({ ...profile, householdSize: size })}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {size === 6 ? '6+' : size}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-300">
              Family Members & Sensitivities (Multi-select)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {MEMBER_OPTIONS.map((m) => {
                const active = profile.members.includes(m);
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => toggleMember(m)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-400/70 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Car className="h-3.5 w-3.5 text-emerald-400" />
              Primary Commute Mode
            </label>
            <div className="flex flex-wrap gap-1.5">
              {COMMUTE_OPTIONS.map((opt) => {
                const active = profile.commuteMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeProfile({ ...profile, commuteMode: opt.value })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-wider text-slate-300">
                One-Way Commute Distance
              </span>
              <span className="tabular-nums font-bold text-emerald-300">
                {profile.commuteKm} km ({profile.commuteKm * 2} km/day)
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              step={1}
              value={profile.commuteKm}
              onChange={(e) =>
                onChangeProfile({
                  ...profile,
                  commuteKm: Number.parseInt(e.target.value, 10) || 0,
                })
              }
              aria-label="One-way commute distance in kilometers"
              className="w-full accent-emerald-500"
            />
          </div>
        </div>

        {/* Cooking Fuel + Room Dimensions + Budget Tier */}
        <div className="space-y-4">
          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Flame className="h-3.5 w-3.5 text-emerald-400" />
              Cooking Fuel
            </label>
            <div className="flex flex-wrap gap-1.5">
              {FUEL_OPTIONS.map((opt) => {
                const active = profile.cookingFuel === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeProfile({ ...profile, cookingFuel: opt.value })}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="room-sqft-input"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                <Home className="h-3.5 w-3.5 text-emerald-400" />
                Room Size (sq ft)
              </label>
              <input
                id="room-sqft-input"
                type="number"
                min={50}
                max={2000}
                step={10}
                value={profile.roomSqFt}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    roomSqFt: Math.max(40, Number.parseFloat(e.target.value) || 40),
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-white outline-none transition focus:border-emerald-500/50"
              />
            </div>

            <div>
              <label
                htmlFor="ceiling-ft-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-300"
              >
                Ceiling Height (ft)
              </label>
              <input
                id="ceiling-ft-input"
                type="number"
                min={7}
                max={20}
                step={0.5}
                value={profile.ceilingHeightFt}
                onChange={(e) =>
                  onChangeProfile({
                    ...profile,
                    ceilingHeightFt: Math.max(6, Number.parseFloat(e.target.value) || 9),
                  })
                }
                className="w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-white outline-none transition focus:border-emerald-500/50"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Wallet className="h-3.5 w-3.5 text-emerald-400" />
              Purification Budget Tier
            </label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {BUDGET_OPTIONS.map((opt) => {
                const active = profile.budgetTier === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeProfile({ ...profile, budgetTier: opt.value })}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      active
                        ? 'border-emerald-400 bg-emerald-500/20 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    <div className="text-xs font-bold">{opt.label}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{opt.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
