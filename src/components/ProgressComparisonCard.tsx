import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, History } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeProgressPeriodComparison,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';

interface ProgressComparisonCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

function formatDeltaBadge(current: number, previous: number, suffix = '') {
  const diff = Math.round((current - previous) * 10) / 10;
  if (previous <= 0 && current <= 0) {
    return { text: '—', cls: 'text-slate-400', Icon: ArrowRight };
  }
  if (previous <= 0 && current > 0) {
    return { text: `+${current}${suffix}`, cls: 'text-emerald-300', Icon: ArrowUpRight };
  }
  if (diff > 0) {
    const pct = Math.round((diff / previous) * 100);
    return {
      text: `+${pct}%`,
      cls: 'text-emerald-300',
      Icon: ArrowUpRight,
    };
  }
  if (diff < 0) {
    const pct = Math.round((Math.abs(diff) / previous) * 100);
    return {
      text: `-${pct}%`,
      cls: 'text-rose-300',
      Icon: ArrowDownRight,
    };
  }
  return { text: 'Igual', cls: 'text-slate-300', Icon: ArrowRight };
}

export function ProgressComparisonCard({
  user,
  weightUnit,
}: ProgressComparisonCardProps) {
  const [periodDays, setPeriodDays] = useState<30 | 90>(30);
  const comp = useMemo(
    () => computeProgressPeriodComparison(user, periodDays),
    [user, periodDays]
  );

  const curVolDisplay = Math.round(kgToDisplay(comp.current.volumeKg, weightUnit));
  const prevVolDisplay = Math.round(kgToDisplay(comp.previous.volumeKg, weightUnit));

  const tiles = [
    {
      label: 'Sesiones',
      current: `${comp.current.sessions}`,
      prev: `${comp.previous.sessions}`,
      delta: formatDeltaBadge(comp.current.sessions, comp.previous.sessions),
    },
    {
      label: `Volumen (${weightUnit})`,
      current: curVolDisplay.toLocaleString('es-AR'),
      prev: prevVolDisplay.toLocaleString('es-AR'),
      delta: formatDeltaBadge(comp.current.volumeKg, comp.previous.volumeKg),
    },
    {
      label: 'Series efec.',
      current: `${comp.current.effectiveSets}`,
      prev: `${comp.previous.effectiveSets}`,
      delta: formatDeltaBadge(comp.current.effectiveSets, comp.previous.effectiveSets),
    },
    {
      label: 'PRs / 1RM',
      current: `${comp.current.prsHit}`,
      prev: `${comp.previous.prsHit}`,
      delta: formatDeltaBadge(comp.current.prsHit, comp.previous.prsHit),
    },
  ];

  return (
    <div className="rounded-2xl bg-[linear-gradient(180deg,rgba(20,18,36,0.94)_0%,rgba(10,11,20,0.97)_100%)] border border-violet-500/35 px-3.5 py-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(196,181,253,0.08)]">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-violet-500/20 border border-violet-400/50 text-violet-200 flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[11.5px] font-black uppercase tracking-wider text-violet-200 truncate">
              Vs. tu yo de hace {periodDays} días
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              Últimos {periodDays}d vs. {periodDays}d anteriores
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-[#070912] border border-[#1E2534] p-0.5 rounded-lg shrink-0">
          {([30, 90] as const).map((days) => (
            <button
              key={days}
              type="button"
              onClick={() => setPeriodDays(days)}
              className={`min-h-[26px] px-2.5 rounded-md text-[10.5px] font-black tabular-nums transition-colors ${
                periodDays === days
                  ? 'bg-violet-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {days}D
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
        {tiles.map((t) => {
          const Icon = t.delta.Icon;
          return (
            <div
              key={t.label}
              className="rounded-xl bg-[#070912] border border-[#1E2434] px-2.5 py-2 flex flex-col gap-0.5"
            >
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 truncate">
                {t.label}
              </span>
              <span className="text-base font-black text-white leading-tight">
                {t.current}
              </span>
              <div className="flex items-center justify-between gap-1 text-[10px]">
                <span className="text-slate-500 truncate">Ant: {t.prev}</span>
                <span className={`font-black inline-flex items-center gap-0.5 shrink-0 ${t.delta.cls}`}>
                  <Icon className="w-3 h-3" />
                  {t.delta.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {comp.basicLifts.length > 0 && (
        <div className="rounded-xl bg-[#070912] border border-[#1E2434] p-2.5 flex flex-col gap-1.5 tabular-nums">
          <div className="text-[10px] font-black uppercase tracking-wider text-violet-200">
            Fuerza estimada (1RM) en básicos
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {comp.basicLifts.map((lift) => {
              const curDisp = kgToDisplay(lift.currentOneRmKg, weightUnit);
              const prevDisp = kgToDisplay(lift.prevOneRmKg, weightUnit);
              const deltaDisp = kgToDisplay(Math.abs(lift.deltaKg), weightUnit);
              const bothPresent = lift.currentOneRmKg > 0 && lift.prevOneRmKg > 0;
              return (
                <div
                  key={lift.exId}
                  className="flex items-center justify-between gap-2 text-[11px] px-2 py-1 rounded-lg bg-[#0B0E1A] border border-[#171E2E]"
                >
                  <span className="font-bold text-slate-200 truncate">{lift.label}</span>
                  <span className="font-black text-white whitespace-nowrap shrink-0">
                    {lift.currentOneRmKg > 0 ? `${curDisp} ${weightUnit}` : '—'}
                    {bothPresent && (
                      <span
                        className={`ml-1.5 text-[10px] ${
                          lift.deltaKg > 0.2
                            ? 'text-emerald-300'
                            : lift.deltaKg < -0.2
                            ? 'text-rose-300'
                            : 'text-slate-400'
                        }`}
                      >
                        {lift.deltaKg > 0.2
                          ? `+${deltaDisp}`
                          : lift.deltaKg < -0.2
                          ? `-${deltaDisp}`
                          : '='}
                      </span>
                    )}
                    {!bothPresent && lift.prevOneRmKg > 0 && (
                      <span className="ml-1.5 text-[10px] text-slate-500">
                        (Ant: {prevDisp})
                      </span>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!comp.hasPreviousData && (
        <p className="text-[10.5px] text-slate-400">
          Todavía no hay sesiones en el periodo anterior de {periodDays} días. A medida que sumes entrenos, verás la comparativa completa de progreso.
        </p>
      )}
    </div>
  );
}
