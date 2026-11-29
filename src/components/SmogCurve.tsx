import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CPCB_CATEGORY_META } from '../lib/aqi';
import { extractIstHour, formatCompactHour, formatHour12 } from '../lib/health';
import type { AirQualitySnapshot, HourlyPoint } from '../lib/types';

interface SmogCurveProps {
  snapshot: AirQualitySnapshot;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: HourlyPoint }>;
}

function SmogTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const pt = payload[0].payload;
  const meta = CPCB_CATEGORY_META[pt.category];
  const hourNum = extractIstHour(pt.time);

  return (
    <div className="rounded-xl border border-white/15 bg-slate-900/95 px-3.5 py-2.5 text-xs shadow-2xl backdrop-blur-xl">
      <div className="font-semibold text-white">{formatHour12(hourNum)} IST</div>
      <div className="mt-1.5 flex items-center justify-between gap-4">
        <span className="text-slate-400">PM2.5</span>
        <span className="tabular-nums font-bold text-white">{pt.pm2_5} µg/m³</span>
      </div>
      <div className="mt-1 flex items-center justify-between gap-4">
        <span className="text-slate-400">CPCB AQI</span>
        <span className="tabular-nums font-bold text-white">{pt.cpcbAqi}</span>
      </div>
      <div className="mt-1.5">
        <span
          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${meta.badgeClass}`}
        >
          {pt.category}
        </span>
      </div>
    </div>
  );
}

export function SmogCurve({ snapshot }: SmogCurveProps) {
  const { hourly24, safeWindow, cpcb } = snapshot;
  const strokeColor = CPCB_CATEGORY_META[cpcb.category].ringColor;

  return (
    <section
      className="rounded-3xl bg-slate-900 p-6 text-white shadow-lg"
      aria-label="Today's Hour-by-Hour Smoke Forecast"
    >
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold text-white">
            Today's Hour-by-Hour Smoke Forecast
          </h2>
          <p className="text-xs text-slate-300">
            Compare peak smog ({safeWindow.worstWindow.rangeLabel}) vs. cleanest ventilation hours ({safeWindow.bestWindow.rangeLabel}) · PM2.5 µg/m³ (IST).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-red-300">
            <span className="h-2.5 w-2.5 rounded-sm border border-red-400/70 bg-red-500/40" />
            <span>Worst (Smog Trap): {safeWindow.worstWindow.rangeLabel}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <span className="h-2.5 w-2.5 rounded-sm border border-emerald-400/70 bg-emerald-500/40" />
            <span>Best (Open Windows): {safeWindow.bestWindow.rangeLabel}</span>
          </span>
        </div>
      </div>

      <div className="h-64 w-full sm:h-72">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={hourly24}
            margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
          >
            <defs>
              <linearGradient id="pm25Gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={strokeColor} stopOpacity={0.48} />
                <stop offset="95%" stopColor={strokeColor} stopOpacity={0.03} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />

            <XAxis
              dataKey="time"
              tickFormatter={formatCompactHour}
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              minTickGap={24}
            />
            <YAxis
              stroke="#94a3b8"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              unit=" µg"
            />

            <ReferenceArea
              x1={safeWindow.worstWindow.startTime}
              x2={safeWindow.worstWindow.endTime}
              fill="#ef4444"
              fillOpacity={0.18}
              stroke="#ef4444"
              strokeOpacity={0.35}
            />
            <ReferenceArea
              x1={safeWindow.bestWindow.startTime}
              x2={safeWindow.bestWindow.endTime}
              fill="#10b981"
              fillOpacity={0.18}
              stroke="#10b981"
              strokeOpacity={0.4}
            />

            <Tooltip content={<SmogTooltip />} />

            <Area
              type="monotone"
              dataKey="pm2_5"
              stroke={strokeColor}
              strokeWidth={2.5}
              fill="url(#pm25Gradient)"
              activeDot={{ r: 5, fill: strokeColor, stroke: '#0f172a', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
