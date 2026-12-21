import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Moon, Sparkles, Zap } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  computeSleepEnergyVsPerformance,
  type DailyEnergyMap,
} from '../utils/trainingTools';

interface SleepPerformanceTrendCardProps {
  user: UserProfile;
  energyMap: DailyEnergyMap;
  onSetTodayEnergy: (level: number) => void;
}

const ENERGY_OPTIONS = [
  { level: 1, label: 'Baja' },
  { level: 2, label: 'Justa' },
  { level: 3, label: 'Normal' },
  { level: 4, label: 'Alta' },
  { level: 5, label: 'Top' },
];

export function SleepPerformanceTrendCard({
  user,
  energyMap,
  onSetTodayEnergy,
}: SleepPerformanceTrendCardProps) {
  const [expanded, setExpanded] = useState(false);

  const summary = useMemo(
    () => computeSleepEnergyVsPerformance(user, energyMap, 14),
    [user, energyMap]
  );

  const todayPoint = summary.points[summary.points.length - 1];
  const todayEnergy = todayPoint?.energyLevel || 0;

  const chart = useMemo(() => {
    const W = 320;
    const H = 122;
    const left = 12;
    const right = 12;
    const top = 16;
    const bottom = 24;
    const plotW = W - left - right;
    const plotH = H - top - bottom;
    const n = summary.points.length;
    const barW = Math.max(8, Math.floor(plotW / n) - 5);
    const maxVol = Math.max(1000, ...summary.points.map((p) => p.volumeKg));

    const items = summary.points.map((p, idx) => {
      const cx = left + (idx + 0.5) * (plotW / n);
      const volH = p.volumeKg > 0 ? Math.max(5, (p.volumeKg / maxVol) * plotH) : 0;
      const sleepY =
        p.sleepHours > 0
          ? top + (1 - Math.min(10, p.sleepHours) / 10) * plotH
          : null;
      return { cx, volH, barY: top + plotH - volH, sleepY, p, idx };
    });

    const sleepLine = items
      .filter((it) => it.sleepY !== null)
      .map((it) => `${it.cx.toFixed(1)},${it.sleepY!.toFixed(1)}`)
      .join(' ');

    return { W, H, top, bottom, plotH, barW, items, sleepLine };
  }, [summary.points]);

  return (
    <section className="rounded-2xl bg-[#0A0B0F] border border-[#1B1E26] overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-[#101218]/60 transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#1A1633] border border-[#8B5CF6]/45 flex items-center justify-center text-[#C4B5FD] shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-black uppercase tracking-wider text-[#F1F5F9] truncate">
              Sueño / Energía vs Rendimiento
            </div>
            <div className="text-[10.5px] text-[#94A3B8] truncate tabular-nums">
              {todayEnergy > 0
                ? `Energía hoy: ${todayEnergy}/5`
                : 'Energía hoy: sin marcar'}{' '}
              · {summary.trainedWithSleepCount} sesiones cruzadas (14d)
            </div>
          </div>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-[#94A3B8] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[#94A3B8] shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-1 flex flex-col gap-3 border-t border-[#1B1E26]/80">
          {/* Quick daily energy selector */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-[#CBD5E1] inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#FACC15]" />
                ¿Cómo sientes tu energía hoy?
              </span>
              {todayEnergy > 0 && (
                <span className="text-[10.5px] font-black text-[#FACC15] tabular-nums">
                  {todayEnergy}/5
                </span>
              )}
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {ENERGY_OPTIONS.map((opt) => {
                const active = todayEnergy === opt.level;
                return (
                  <button
                    key={opt.level}
                    type="button"
                    onClick={() => onSetTodayEnergy(opt.level)}
                    className={`min-h-[34px] rounded-xl border text-[10.5px] font-extrabold transition-colors tabular-nums ${
                      active
                        ? 'bg-[#FACC15]/18 border-[#FACC15]/70 text-[#FEF08A]'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {opt.level} · {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 14-day Volume bars + Sleep line + PR dots */}
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#94A3B8] mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 font-bold">
                <span className="w-2 h-2 rounded-sm bg-[#E62129]" />
                Volumen sesión
              </span>
              <span className="inline-flex items-center gap-1 font-bold">
                <Moon className="w-2.5 h-2.5 text-[#A78BFA]" />
                Horas de sueño
              </span>
              <span className="inline-flex items-center gap-1 font-bold">
                <span className="w-2 h-2 rounded-full bg-[#FACC15]" />
                Día con PR
              </span>
            </div>
            <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full h-32">
              <line
                x1="12"
                y1={chart.top + chart.plotH}
                x2={chart.W - 12}
                y2={chart.top + chart.plotH}
                stroke="#1E2534"
                strokeWidth="1"
              />
              {chart.items.map((it) => (
                <g key={it.p.dateKey}>
                  {it.volH > 0 && (
                    <rect
                      x={it.cx - chart.barW / 2}
                      y={it.barY}
                      width={chart.barW}
                      height={it.volH}
                      rx="3"
                      fill={it.p.prCount > 0 ? '#E62129' : '#475569'}
                      opacity={it.p.prCount > 0 ? 0.9 : 0.6}
                    />
                  )}
                  {it.p.prCount > 0 && (
                    <circle
                      cx={it.cx}
                      cy={Math.max(8, it.barY - 5)}
                      r="3"
                      fill="#FACC15"
                    />
                  )}
                  {(it.idx === 0 || it.idx === 6 || it.idx === chart.items.length - 1) && (
                    <text
                      x={it.cx}
                      y={chart.H - 7}
                      textAnchor="middle"
                      fontSize="8.5"
                      fill="#94A3B8"
                      fontWeight="700"
                    >
                      {it.p.label}
                    </text>
                  )}
                </g>
              ))}
              {chart.sleepLine && chart.items.filter((i) => i.sleepY !== null).length > 1 && (
                <polyline
                  fill="none"
                  stroke="#A78BFA"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={chart.sleepLine}
                />
              )}
              {chart.items.map(
                (it) =>
                  it.sleepY !== null && (
                    <circle
                      key={`sl_${it.p.dateKey}`}
                      cx={it.cx}
                      cy={it.sleepY}
                      r="2.6"
                      fill="#07080B"
                      stroke="#A78BFA"
                      strokeWidth="1.6"
                    />
                  )
              )}
            </svg>
          </div>

          {/* Comparison summary */}
          <div className="grid grid-cols-2 gap-2 tabular-nums">
            <div className="rounded-xl bg-[#07080B] border border-[#22C55E]/30 p-2.5">
              <div className="text-[10px] font-bold text-[#86EFAC] uppercase">
                Días ≥ 7h sueño
              </div>
              <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
                {summary.avgVolHighSleep !== null
                  ? `${summary.avgVolHighSleep.toLocaleString('es-ES')} kg`
                  : '—'}
              </div>
              <div className="text-[10px] text-[#94A3B8]">
                PRs en sesión:{' '}
                <strong className="text-[#4ADE80]">
                  {summary.prRateHighSleep !== null ? `${summary.prRateHighSleep}%` : '—'}
                </strong>
              </div>
            </div>
            <div className="rounded-xl bg-[#07080B] border border-amber-500/30 p-2.5">
              <div className="text-[10px] font-bold text-[#FCD34D] uppercase">
                Días &lt; 6.5h sueño
              </div>
              <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
                {summary.avgVolLowSleep !== null
                  ? `${summary.avgVolLowSleep.toLocaleString('es-ES')} kg`
                  : '—'}
              </div>
              <div className="text-[10px] text-[#94A3B8]">
                PRs en sesión:{' '}
                <strong className="text-[#FCD34D]">
                  {summary.prRateLowSleep !== null ? `${summary.prRateLowSleep}%` : '—'}
                </strong>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-[#CBD5E1] leading-snug bg-[#101218] border border-[#1B1E26] rounded-xl px-3 py-2">
            {summary.insight}
          </p>
        </div>
      )}
    </section>
  );
}
