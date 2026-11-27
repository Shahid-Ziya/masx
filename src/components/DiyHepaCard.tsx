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
          ? 'border-emerald-500/45 bg-emerald-500/10'
          : 'border-white/15 bg-white/[0.04]'
      }`}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 p-4 text-left"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            <Wrench className="h-4 w-4" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-white">
                ₹2,000–₹2,500 DIY H13/H14 HEPA Purifier Build
              </span>
              <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                ≈ ₹{DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">
              High-airflow exhaust fan + genuine H13 filter — cuts room PM2.5 sharply within 40–45 min.
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-slate-300" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-slate-300" />
        )}
      </button>

      {open && (
        <div className="space-y-4 border-t border-white/10 p-4 pt-3.5">
          {/* Bill of Materials */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Parts Checklist (Total ≈ ₹{DIY_HEPA_TOTAL_INR.toLocaleString('en-IN')})
            </h4>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DIY_HEPA_PARTS.map((part) => (
                <div
                  key={part.item}
                  className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-slate-950/50 p-2.5 text-xs"
                >
                  <div>
                    <div className="font-medium text-white">{part.item}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{part.note}</div>
                  </div>
                  <span className="tabular-nums shrink-0 font-bold text-emerald-300">
                    ₹{part.costInr}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Assembly Steps */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Assembly & Operation Steps
            </h4>
            <ol className="mt-2 space-y-2">
              {DIY_HEPA_STEPS.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-200"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-[11px] font-bold text-emerald-300">
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* Mandatory Caveat */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-100">
            <AlertOctagon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <span className="font-bold text-amber-300">Mandatory Safety Caveat: </span>
              {DIY_HEPA_MANDATORY_CAVEAT}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
