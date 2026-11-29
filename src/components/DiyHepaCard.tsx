import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, AlertOctagon, Wrench } from 'lucide-react';
import {
  DIY_HEPA_MANDATORY_CAVEAT,
  DIY_HEPA_PARTS,
  DIY_HEPA_STEPS,
  DIY_HEPA_TOTAL_INR,
} from '../lib/cadr';

interface DiyHepaCardProps {
  defaultOpen?: boolean;
}

export function DiyHepaCard({ defaultOpen = false }: DiyHepaCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    if (defaultOpen) {
      setOpen(true);
    }
  }, [defaultOpen]);

  return (
    <div
      className={`rounded-2xl border transition ${
        defaultOpen
          ? 'border-emerald-300 bg-emerald-50/70'
          : 'border-slate-200 bg-slate-50'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-200 bg-emerald-100 text-emerald-700">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-slate-900">
                ₹2,000–₹2,500 DIY H13/H14 HEPA Purifier Build
              </span>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                ≈ ₹{DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              High-airflow exhaust fan + genuine H13 filter — cuts room PM2.5 sharply within 40–45 min.
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-slate-500" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-slate-500" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-slate-200 p-4 pt-3.5">
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Parts Checklist (Total ≈ ₹{DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')})
            </h4>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DIY_HEPA_PARTS.map((part) => (
                <div
                  key={part.item}
                  className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{part.item}</div>
                    <div className="mt-0.5 text-[11px] text-slate-500">{part.note}</div>
                  </div>
                  <span className="tabular-nums shrink-0 font-bold text-emerald-700">
                    ₹{part.costInr}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              Assembly & Operation Steps
            </h4>
            <ol className="mt-2 space-y-2">
              {DIY_HEPA_STEPS.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-bold text-emerald-800">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-bold text-amber-900">Mandatory Safety Caveat: </span>
              {DIY_HEPA_MANDATORY_CAVEAT}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
