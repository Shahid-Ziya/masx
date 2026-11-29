import { useState, type RefObject } from 'react';
import { AlertTriangle, HeartHandshake, PhoneCall } from 'lucide-react';
import { ActionHub } from '../components/ActionHub';
import { Customizer } from '../components/Customizer';
import type {
  CadrResult,
  FamilyActionPlan,
  HouseholdProfile,
} from '../lib/types';

interface FamilyPlanPageProps {
  profile: HouseholdProfile;
  isGenerating: boolean;
  plan: FamilyActionPlan;
  checkedIds: Record<string, boolean>;
  cadr: CadrResult;
  actionHubRef: RefObject<HTMLDivElement>;
  onChangeProfile: (next: HouseholdProfile) => void;
  onGeneratePlan: () => void;
  onToggleChecklist: (id: string) => void;
}

type SymptomId = 'eyes' | 'cough' | 'chest' | 'headache';

interface SymptomGuidance {
  id: SymptomId;
  label: string;
  urgent: boolean;
  headline: string;
  steps: string[];
}

const SYMPTOM_GUIDANCE: SymptomGuidance[] = [
  {
    id: 'eyes',
    label: 'Burning / Watery Eyes',
    urgent: false,
    headline: 'Gentle comfort steps for smog-irritated eyes',
    steps: [
      'Move indoors away from road smoke and dust right away.',
      'Rinse eyes gently with clean cool water or sterile saline eye drops — avoid rubbing.',
      'Keep windows closed and wear wrap-around sunglasses if you must step out.',
      'Check with a doctor or optometrist if redness, pain, or blurry vision continues.',
    ],
  },
  {
    id: 'cough',
    label: 'Dry Cough / Scratchy Throat',
    urgent: false,
    headline: 'Burn-safe soothing steps for throat irritation',
    steps: [
      'Move into a closed room with cleaner air and avoid incense or kitchen smoke.',
      'Sip plain warm water frequently or do a gentle lukewarm salt-water gargle (never use scalding hot water or open hot-water bowls for steam due to burn risk).',
      'Wear a snug N95 mask when travelling so dusty air does not keep irritating your throat.',
      'See a doctor if the cough lasts several days, brings up phlegm, or causes fever.',
    ],
  },
  {
    id: 'chest',
    label: 'Chest Tightness / Wheezing',
    urgent: true,
    headline: 'Stop exertion and seek prompt medical assessment',
    steps: [
      'Stop all walking, exercise, or chores immediately and sit upright in an indoor room with closed windows.',
      'If a doctor has already prescribed a rescue inhaler or asthma/cardiac medicine for you, use it as directed on your prescription.',
      'Seek prompt medical assessment from a physician or clinic right away — do not wait out wheezing or chest tightness.',
      'Call emergency services immediately if breathing gets harder, lips look bluish, or chest pain starts.',
    ],
  },
  {
    id: 'headache',
    label: 'Headache / Fatigue',
    urgent: false,
    headline: 'Calm rest steps when polluted air leaves you drained',
    steps: [
      'Step indoors away from traffic corridors and rest in a quiet, closed room.',
      'Drink clean water to stay hydrated and avoid strenuous work outdoors today.',
      'Briefly open windows only during the safest afternoon window if the room feels stuffy from cooking or gas stoves.',
      'Consult a doctor if headaches are severe, sudden, or come with dizziness or nausea.',
    ],
  },
];

export function FamilyPlanPage({
  profile,
  isGenerating,
  plan,
  checkedIds,
  cadr,
  actionHubRef,
  onChangeProfile,
  onGeneratePlan,
  onToggleChecklist,
}: FamilyPlanPageProps) {
  const [selectedSymptom, setSelectedSymptom] = useState<SymptomId>('eyes');
  const activeGuidance =
    SYMPTOM_GUIDANCE.find((s) => s.id === selectedSymptom) ?? SYMPTOM_GUIDANCE[0];

  return (
    <div className="space-y-8">
      <Customizer
        profile={profile}
        isGenerating={isGenerating}
        onChangeProfile={onChangeProfile}
        onGeneratePlan={onGeneratePlan}
      />

      <div ref={actionHubRef} className="scroll-mt-24">
        <ActionHub
          plan={plan}
          checkedIds={checkedIds}
          cadr={cadr}
          budgetTier={profile.budgetTier}
          roomSqFt={profile.roomSqFt}
          ceilingHeightFt={profile.ceilingHeightFt}
          allowedTabs={['checklist', 'family']}
          onToggleChecklist={onToggleChecklist}
        />
      </div>

      {/* "Someone Feeling Unwell?" Quick-Action Guidance Card */}
      <section
        className="elevated-card p-6"
        aria-label="Someone Feeling Unwell Quick Guidance"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600">
            <HeartHandshake className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Someone Feeling Unwell?
            </h2>
            <p className="text-xs text-slate-600">
              Tap a symptom below for calm first-response steps. Comfort tips never replace a doctor's care.
            </p>
          </div>
        </div>

        {/* Symptom Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          {SYMPTOM_GUIDANCE.map((item) => {
            const active = selectedSymptom === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedSymptom(item.id)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? item.urgent
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Guidance Box */}
        <div
          className={`mt-4 rounded-2xl border p-4 ${
            activeGuidance.urgent
              ? 'border-red-300 bg-red-50'
              : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="flex items-center gap-2">
            {activeGuidance.urgent && (
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            )}
            <h3
              className={`text-sm font-bold ${
                activeGuidance.urgent ? 'text-red-900' : 'text-slate-900'
              }`}
            >
              {activeGuidance.headline}
            </h3>
          </div>
          <ul className="mt-2.5 space-y-2">
            {activeGuidance.steps.map((step, i) => (
              <li
                key={i}
                className={`flex items-start gap-2 text-xs leading-relaxed ${
                  activeGuidance.urgent ? 'text-red-950' : 'text-slate-700'
                }`}
              >
                <span
                  className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                    activeGuidance.urgent ? 'bg-red-600' : 'bg-emerald-600'
                  }`}
                />
                <span>{step}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Static Indian Emergency Strip */}
        <div
          role="note"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-medium leading-relaxed text-amber-950"
        >
          <PhoneCall className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <p>
            Not medical advice. For severe breathlessness, bluish lips, chest pain, or worsening symptoms, seek urgent medical care immediately — call{' '}
            <strong className="font-bold">108 (Ambulance)</strong> or{' '}
            <strong className="font-bold">112 (Emergency)</strong>.
          </p>
        </div>
      </section>
    </div>
  );
}
