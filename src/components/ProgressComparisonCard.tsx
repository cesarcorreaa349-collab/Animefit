import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeProgressPeriodComparison,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';
import { triggerHapticTap } from '../utils/haptics';

interface ProgressComparisonCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

const PERIOD_OPTIONS: Array<{ days: 7 | 30 | 90; label: string; title: string; subtitle: string }> = [
  {
    days: 7,
    label: 'Semana',
    title: 'Esta semana vs. la anterior',
    subtitle: 'Últimos 7 días frente a los 7 anteriores',
  },
  {
    days: 30,
    label: 'Mes',
    title: 'Este mes vs. el anterior',
    subtitle: 'Últimos 30 días frente a los 30 anteriores',
  },
  {
    days: 90,
    label: '3 meses',
    title: 'Últimos 90 días vs. anteriores',
    subtitle: 'Trimestre actual frente al anterior',
  },
];

function formatDeltaBadge(current: number, previous: number, suffix = '') {
  const diff = Math.round((current - previous) * 10) / 10;
  if (previous <= 0 && current <= 0) {
    return { text: '—', cls: 'text-[#94A3B8]', Icon: ArrowRight };
  }
  if (previous <= 0 && current > 0) {
    return { text: `+${current}${suffix}`, cls: 'text-emerald-400', Icon: ArrowUpRight };
  }
  if (diff > 0) {
    const pct = Math.round((diff / previous) * 100);
    return {
      text: `+${pct}%`,
      cls: 'text-emerald-400',
      Icon: ArrowUpRight,
    };
  }
  if (diff < 0) {
    const pct = Math.round((Math.abs(diff) / previous) * 100);
    return {
      text: `-${pct}%`,
      cls: 'text-rose-400',
      Icon: ArrowDownRight,
    };
  }
  return { text: 'Igual', cls: 'text-[#94A3B8]', Icon: ArrowRight };
}

export function ProgressComparisonCard({
  user,
  weightUnit,
}: ProgressComparisonCardProps) {
  const [periodDays, setPeriodDays] = useState<7 | 30 | 90>(7);
  const comp = useMemo(
    () => computeProgressPeriodComparison(user, periodDays),
    [user, periodDays]
  );

  const activeMeta =
    PERIOD_OPTIONS.find((p) => p.days === periodDays) || PERIOD_OPTIONS[0];
  const curVolDisplay = Math.round(kgToDisplay(comp.current.volumeKg, weightUnit));
  const prevVolDisplay = Math.round(kgToDisplay(comp.previous.volumeKg, weightUnit));

  const metrics = [
    {
      label: 'Volumen',
      current: `${curVolDisplay.toLocaleString('es-ES')} ${weightUnit}`,
      prev: `${prevVolDisplay.toLocaleString('es-ES')} ${weightUnit}`,
      delta: formatDeltaBadge(comp.current.volumeKg, comp.previous.volumeKg),
    },
    {
      label: 'Sesiones',
      current: `${comp.current.sessions}`,
      prev: `${comp.previous.sessions}`,
      delta: formatDeltaBadge(comp.current.sessions, comp.previous.sessions),
    },
    {
      label: 'Récords (PR)',
      current: `${comp.current.prsHit}`,
      prev: `${comp.previous.prsHit}`,
      delta: formatDeltaBadge(comp.current.prsHit, comp.previous.prsHit),
    },
    {
      label: 'Series efec.',
      current: `${comp.current.effectiveSets}`,
      prev: `${comp.previous.effectiveSets}`,
      delta: formatDeltaBadge(comp.current.effectiveSets, comp.previous.effectiveSets),
    },
  ];

  return (
    <section className="af-card rounded-2xl px-4 py-3.5 flex flex-col gap-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-[#F8FAFC] leading-tight af-primary-text">
            {activeMeta.title}
          </h3>
          <p className="text-xs text-[#94A3B8] mt-0.5 af-muted-text">
            {activeMeta.subtitle}
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-[#07090F] border border-white/[0.08] af-subsurface shrink-0">
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.days}
              type="button"
              onClick={() => {
                triggerHapticTap();
                setPeriodDays(opt.days);
              }}
              className={`min-h-[30px] px-2.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                periodDays === opt.days
                  ? 'bg-[#171D2B] text-[#F8FAFC] af-active-seg'
                  : 'text-[#94A3B8] hover:text-[#E2E8F0] af-muted-text'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Single flat metrics grid separated by subtle hairline dividers */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-3 gap-x-4 pt-2 border-t border-white/[0.06] tabular-nums af-divider">
        {metrics.map((m) => {
          const Icon = m.delta.Icon;
          return (
            <div key={m.label} className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[11px] font-medium text-[#94A3B8] truncate af-muted-text">
                {m.label}
              </span>
              <span className="text-lg font-bold text-[#F8FAFC] leading-tight truncate af-primary-text">
                {m.current}
              </span>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-[#64748B] truncate af-muted-text">
                  Ant. {m.prev}
                </span>
                <span className={`font-semibold inline-flex items-center gap-0.5 shrink-0 ${m.delta.cls}`}>
                  <Icon className="w-3 h-3" />
                  {m.delta.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {comp.basicLifts.length > 0 && (
        <div className="pt-3 border-t border-white/[0.06] space-y-2 tabular-nums af-divider">
          <div className="text-xs font-semibold text-[#CBD5E1] af-primary-text">
            1RM estimado en básicos
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-1.5">
            {comp.basicLifts.map((lift) => {
              const curDisp = kgToDisplay(lift.currentOneRmKg, weightUnit);
              const prevDisp = kgToDisplay(lift.prevOneRmKg, weightUnit);
              const deltaDisp = kgToDisplay(Math.abs(lift.deltaKg), weightUnit);
              const bothPresent = lift.currentOneRmKg > 0 && lift.prevOneRmKg > 0;
              return (
                <div
                  key={lift.exId}
                  className="flex items-center justify-between gap-2 text-xs py-0.5"
                >
                  <span className="text-[#94A3B8] truncate af-muted-text">
                    {lift.label}
                  </span>
                  <span className="font-semibold text-[#F8FAFC] whitespace-nowrap shrink-0 af-primary-text">
                    {lift.currentOneRmKg > 0 ? `${curDisp} ${weightUnit}` : '—'}
                    {bothPresent && (
                      <span
                        className={`ml-1.5 text-[11px] ${
                          lift.deltaKg > 0.2
                            ? 'text-emerald-400'
                            : lift.deltaKg < -0.2
                              ? 'text-rose-400'
                              : 'text-[#94A3B8]'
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
                      <span className="ml-1.5 text-[11px] text-[#64748B] af-muted-text">
                        (ant. {prevDisp})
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
        <p className="text-xs text-[#94A3B8] af-muted-text">
          Aún no hay sesiones en el período anterior de {periodDays} días; cuando sumes entrenamientos verás la comparativa completa.
        </p>
      )}
    </section>
  );
}
