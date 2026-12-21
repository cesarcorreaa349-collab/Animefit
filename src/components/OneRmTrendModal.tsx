import { useMemo, useState } from 'react';
import { Award, History, TrendingUp } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  buildExercisePrTimeline,
  buildOneRmTrendSeries,
  computeRelativeStrength,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';
import { Modal } from './Modal';

interface OneRmTrendModalProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile;
  exId: string | null;
  exName: string;
  unit: WeightUnit;
}

export function OneRmTrendModal({
  open,
  onClose,
  user,
  exId,
  exName,
  unit,
}: OneRmTrendModalProps) {
  const [viewMode, setViewMode] = useState<'chart' | 'timeline'>('chart');

  const points = useMemo(() => {
    if (!open || !exId) return [];
    return buildOneRmTrendSeries(user, exId, exName, 90);
  }, [open, exId, exName, user]);

  const timeline = useMemo(() => {
    if (!open || !exId) return [];
    return buildExercisePrTimeline(user, exId, exName);
  }, [open, exId, exName, user]);

  const bestAllTimeOneRmKg = useMemo(() => {
    let maxRm = 0;
    for (const p of points) maxRm = Math.max(maxRm, p.oneRmKg);
    for (const m of timeline) maxRm = Math.max(maxRm, m.oneRmKg);
    return maxRm;
  }, [points, timeline]);

  const relStrength = useMemo(
    () =>
      computeRelativeStrength(
        bestAllTimeOneRmKg,
        user.profileSetup?.weightKg,
        exName
      ),
    [bestAllTimeOneRmKg, user.profileSetup?.weightKg, exName]
  );

  const chart = useMemo(() => {
    if (points.length === 0) return null;
    const values = points.map((p) => kgToDisplay(p.oneRmKg, unit));
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const span = Math.max(1, maxV - minV);
    const padMin = Math.max(0, minV - span * 0.15);
    const padMax = maxV + span * 0.15;
    const denom = Math.max(1, padMax - padMin);

    const W = 300;
    const H = 130;
    const left = 12;
    const right = 12;
    const top = 14;
    const bottom = 24;

    const coords = points.map((p, idx) => {
      const val = kgToDisplay(p.oneRmKg, unit);
      const x =
        points.length === 1
          ? W / 2
          : left + (idx / (points.length - 1)) * (W - left - right);
      const y = top + (1 - (val - padMin) / denom) * (H - top - bottom);
      return { x, y, val, point: p };
    });

    const polyline = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ');
    const first = values[0];
    const last = values[values.length - 1];
    const delta = Math.round((last - first) * 10) / 10;

    return { W, H, coords, polyline, minV, maxV, last, delta };
  }, [points, unit]);

  return (
    <Modal
      open={open}
      title={`Progreso · ${exName || 'Ejercicio'}`}
      onClose={onClose}
    >
      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-1.5 bg-[#07080B] border border-[#1B1E26] p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('chart')}
            className={`min-h-[34px] rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
              viewMode === 'chart'
                ? 'bg-[#E62129] text-[#F1F5F9]'
                : 'text-[#8A92A2] hover:text-[#F1F5F9]'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            Curva 90 días
          </button>
          <button
            type="button"
            onClick={() => setViewMode('timeline')}
            className={`min-h-[34px] rounded-lg text-[11px] font-black inline-flex items-center justify-center gap-1.5 transition-colors ${
              viewMode === 'timeline'
                ? 'bg-[#E62129] text-[#F1F5F9]'
                : 'text-[#8A92A2] hover:text-[#F1F5F9]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Timeline PRs
          </button>
        </div>

        {relStrength && (
          <div className="rounded-xl bg-[#101218] border border-[#38BDF8]/35 px-3 py-2 flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="text-[#CBD5E1] font-bold">
              Fuerza relativa ({user.profileSetup?.weightKg} kg BW)
            </span>
            <span className="font-black text-[#7DD3FC]">
              {relStrength.label}
              {relStrength.tierLabel ? ` · ${relStrength.tierLabel}` : ''}
            </span>
          </div>
        )}

        {viewMode === 'chart' ? (
          !chart || points.length === 0 ? (
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-5 text-center text-xs text-[#8A92A2]">
              Aún no hay sesiones registradas en los últimos 90 días para graficar el 1RM estimado de este ejercicio.
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2 tabular-nums">
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5 text-center">
                  <div className="text-[10px] font-bold text-[#8A92A2] uppercase">Actual</div>
                  <div className="text-sm font-black text-[#F1F5F9] mt-0.5">
                    {chart.last} {unit}
                  </div>
                </div>
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5 text-center">
                  <div className="text-[10px] font-bold text-[#8A92A2] uppercase">Mejor (90d)</div>
                  <div className="text-sm font-black text-[#FACC15] mt-0.5">
                    {chart.maxV} {unit}
                  </div>
                </div>
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5 text-center">
                  <div className="text-[10px] font-bold text-[#8A92A2] uppercase">Cambio</div>
                  <div
                    className={`text-sm font-black mt-0.5 ${
                      chart.delta > 0
                        ? 'text-[#4ADE80]'
                        : chart.delta < 0
                        ? 'text-[#FCA5A5]'
                        : 'text-[#CBD5E1]'
                    }`}
                  >
                    {chart.delta > 0 ? `+${chart.delta}` : chart.delta} {unit}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3">
                <svg viewBox={`0 0 ${chart.W} ${chart.H}`} className="w-full h-36">
                  <defs>
                    <linearGradient id="oneRmLineGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#E62129" />
                      <stop offset="100%" stopColor="#FACC15" />
                    </linearGradient>
                  </defs>
                  <line x1="12" y1={chart.H - 24} x2={chart.W - 12} y2={chart.H - 24} stroke="#1E2534" strokeWidth="1" />
                  {chart.coords.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="url(#oneRmLineGrad)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={chart.polyline}
                    />
                  )}
                  {chart.coords.map((c, idx) => (
                    <g key={c.point.dateIso + idx}>
                      <circle cx={c.x} cy={c.y} r="3.6" fill="#07080B" stroke="#FACC15" strokeWidth="1.8" />
                      {(idx === 0 || idx === chart.coords.length - 1 || chart.coords.length <= 5) && (
                        <text
                          x={c.x}
                          y={chart.H - 8}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill="#94A3B8"
                          fontWeight="700"
                        >
                          {c.point.label}
                        </text>
                      )}
                    </g>
                  ))}
                </svg>
              </div>

              <div className="flex flex-col gap-1 max-h-40 overflow-y-auto pr-1">
                {points
                  .slice()
                  .reverse()
                  .slice(0, 6)
                  .map((p, idx) => (
                    <div
                      key={`${p.dateIso}_${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#07080B] border border-[#1B1E26] px-2.5 py-1.5 text-[11px] tabular-nums"
                    >
                      <span className="text-[#94A3B8] font-bold">{p.label}</span>
                      <span className="text-[#CBD5E1] font-semibold">
                        {kgToDisplay(p.weightKg, unit)} {unit} × {p.reps} reps
                      </span>
                      <span className="font-black text-[#FACC15] inline-flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        {kgToDisplay(p.oneRmKg, unit)} {unit}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )
        ) : timeline.length === 0 ? (
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-5 text-center text-xs text-[#8A92A2]">
            Aún no hay hitos registrados en el historial para este ejercicio.
          </div>
        ) : (
          <div className="relative flex flex-col gap-2 pl-4 max-h-72 overflow-y-auto pr-1 before:content-[''] before:absolute before:left-[6px] before:top-2 before:bottom-2 before:w-[2px] before:bg-[#1E2534]">
            {timeline.map((m, idx) => {
              const dotClass =
                m.kind === 'one_rm_pr'
                  ? 'bg-[#FACC15] border-[#FEF08A]'
                  : m.kind === 'volume_pr'
                  ? 'bg-[#38BDF8] border-[#7DD3FC]'
                  : 'bg-[#64748B] border-[#94A3B8]';
              return (
                <div
                  key={`${m.dateIso}_${m.kind}_${idx}`}
                  className="relative rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2 flex flex-col gap-0.5 tabular-nums"
                >
                  <span
                    className={`w-2.5 h-2.5 rounded-full border absolute -left-[15px] top-3 ${dotClass}`}
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-black text-[#F1F5F9] inline-flex items-center gap-1">
                      {m.kind === 'one_rm_pr' && (
                        <Award className="w-3 h-3 text-[#FACC15]" />
                      )}
                      {m.title}
                    </span>
                    <span className="text-[10px] font-bold text-[#94A3B8]">
                      {m.dateLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#CBD5E1]">
                      {kgToDisplay(m.weightKg, unit)} {unit} × {m.reps} reps
                    </span>
                    <span className="font-black text-[#FACC15]">
                      {m.kind === 'volume_pr'
                        ? `${Math.round(kgToDisplay(m.volumeKg, unit))} ${unit} vol`
                        : `${kgToDisplay(m.oneRmKg, unit)} ${unit} 1RM`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

