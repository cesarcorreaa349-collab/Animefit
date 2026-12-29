import { useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Crown, Dumbbell } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import { getBestOneRmForExercise, getExerciseById } from '../utils/animefit';
import { kgToDisplay, type WeightUnit } from '../utils/trainingTools';

interface GymRankTier {
  id: string;
  label: string;
  badge: string;
  color: string;
  bgClass: string;
}

const GYM_RANK_TIERS: GymRankTier[] = [
  { id: 'iron', label: 'Hierro', badge: '🔩', color: '#94A3B8', bgClass: 'bg-slate-800/70 border-slate-600/60 text-slate-200' },
  { id: 'bronze', label: 'Bronce', badge: '🥉', color: '#CD7F32', bgClass: 'bg-amber-950/50 border-amber-700/60 text-amber-200' },
  { id: 'silver', label: 'Plata', badge: '🥈', color: '#CBD5E1', bgClass: 'bg-slate-700/45 border-slate-400/50 text-slate-100' },
  { id: 'gold', label: 'Oro', badge: '🥇', color: '#FACC15', bgClass: 'bg-yellow-500/20 border-yellow-400/60 text-yellow-200' },
  { id: 'platinum', label: 'Platino', badge: '💎', color: '#2DD4BF', bgClass: 'bg-teal-500/20 border-teal-400/60 text-teal-200' },
  { id: 'diamond', label: 'Diamante', badge: '🔷', color: '#38BDF8', bgClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200' },
  { id: 'master', label: 'Maestro', badge: '🔥', color: '#F97316', bgClass: 'bg-orange-500/20 border-orange-400/60 text-orange-200' },
  { id: 'legend', label: 'Leyenda', badge: '👑', color: '#EF4444', bgClass: 'bg-red-500/20 border-red-400/65 text-red-200' },
];

const VOLUME_THRESHOLDS_KG = [0, 10000, 35000, 80000, 160000, 300000, 550000, 1000000];

interface RankedLiftDef {
  id: string;
  label: string;
  exId: string;
  exNameHint: string;
  bwRatios: number[]; // thresholds for 8 tiers as multiple of bodyweight
  absKg: number[]; // fallback thresholds if user has no bodyweight configured
}

const RANKED_CORE_LIFTS: RankedLiftDef[] = [
  {
    id: 'bench',
    label: 'Press Banca',
    exId: 'f_bench_flat',
    exNameHint: 'Press de banca plano con barra',
    bwRatios: [0, 0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0],
    absKg: [0, 40, 60, 80, 100, 120, 140, 160],
  },
  {
    id: 'squat',
    label: 'Sentadilla',
    exId: 'f_back_squat',
    exNameHint: 'Sentadilla trasera con barra (Back Squat)',
    bwRatios: [0, 0.75, 1.0, 1.25, 1.5, 1.85, 2.2, 2.5],
    absKg: [0, 60, 80, 100, 125, 150, 180, 210],
  },
  {
    id: 'deadlift',
    label: 'Peso Muerto',
    exId: 'f_deadlift',
    exNameHint: 'Peso muerto convencional con barra',
    bwRatios: [0, 0.9, 1.25, 1.55, 1.9, 2.25, 2.6, 3.0],
    absKg: [0, 70, 100, 130, 160, 190, 220, 250],
  },
  {
    id: 'ohp',
    label: 'Press Militar',
    exId: 'f_ohp_bar',
    exNameHint: 'Press militar de pie con barra',
    bwRatios: [0, 0.35, 0.5, 0.65, 0.8, 0.95, 1.1, 1.25],
    absKg: [0, 25, 40, 52, 65, 78, 90, 105],
  },
  {
    id: 'row',
    label: 'Remo c/ Barra',
    exId: 'f_bar_row',
    exNameHint: 'Remo con barra (Pendlay / inclinado)',
    bwRatios: [0, 0.5, 0.7, 0.9, 1.1, 1.3, 1.5, 1.7],
    absKg: [0, 40, 55, 72, 90, 105, 125, 145],
  },
  {
    id: 'hip_thrust',
    label: 'Hip Thrust',
    exId: 'f_hip_thrust_bar',
    exNameHint: 'Hip Thrust con barra libre',
    bwRatios: [0, 0.75, 1.1, 1.45, 1.8, 2.2, 2.6, 3.0],
    absKg: [0, 60, 90, 120, 150, 185, 220, 260],
  },
];

function computeRank(value: number, thresholds: number[]) {
  let idx = 0;
  for (let i = 0; i < thresholds.length; i++) {
    if (value >= thresholds[i]) idx = i;
  }
  const current = GYM_RANK_TIERS[idx];
  const next = GYM_RANK_TIERS[idx + 1] || null;
  const curMin = thresholds[idx];
  const nextMin = next ? thresholds[idx + 1] : thresholds[idx];
  const pct = next
    ? Math.min(100, Math.max(0, Math.round(((value - curMin) / Math.max(1, nextMin - curMin)) * 100)))
    : 100;
  return { current, next, nextMin, pct, idx };
}

interface GymRanksCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
}

export function GymRanksCard({ user, weightUnit }: GymRanksCardProps) {
  const [expanded, setExpanded] = useState(false);

  const bwKg = Math.max(0, Number(user.profileSetup?.weightKg || 0));
  const hasBw = bwKg >= 35 && bwKg <= 250;

  const volumeSummary = useMemo(() => {
    let totalVolKg = 0;
    let totalSessions = 0;
    for (const entry of user.history || []) {
      totalVolKg += Math.max(0, Number(entry.volume) || 0);
      totalSessions += 1;
    }
    totalVolKg = Math.round(totalVolKg);
    const rank = computeRank(totalVolKg, VOLUME_THRESHOLDS_KG);
    return { totalVolKg, totalSessions, ...rank };
  }, [user.history]);

  const coreLiftRanks = useMemo(() => {
    return RANKED_CORE_LIFTS.map((lift) => {
      const best1RmKg = getBestOneRmForExercise(user, lift.exId, false, lift.exNameHint);
      const thresholds = hasBw
        ? lift.bwRatios.map((r) => Math.round(r * bwKg * 10) / 10)
        : lift.absKg;
      const rank = computeRank(best1RmKg, thresholds);
      const ratio = hasBw && best1RmKg > 0 ? best1RmKg / bwKg : 0;
      return {
        lift,
        best1RmKg,
        ratio,
        ...rank,
      };
    });
  }, [user, hasBw, bwKg]);

  const extraLiftRanks = useMemo(() => {
    const coreIds = new Set(RANKED_CORE_LIFTS.map((l) => l.exId));
    const entries: Array<{ exId: string; name: string; weightKg: number }> = [];
    for (const [exId, val] of Object.entries(user.prs || {})) {
      if (coreIds.has(exId)) continue;
      const exDef = getExerciseById(exId, user);
      if (!exDef || exDef.isCardio || exDef.isBodyweight) continue;
      const w = Number(val) || 0;
      if (w <= 0) continue;
      entries.push({ exId, name: exDef.name, weightKg: w });
    }
    return entries
      .sort((a, b) => b.weightKg - a.weightKg)
      .slice(0, 4)
      .map((item) => {
        const thresholds = hasBw
          ? [0, 0.3, 0.5, 0.7, 0.9, 1.15, 1.4, 1.65].map((r) => Math.round(r * bwKg * 10) / 10)
          : [0, 20, 35, 50, 65, 85, 105, 130];
        return { ...item, ...computeRank(item.weightKg, thresholds) };
      });
  }, [user, hasBw, bwKg]);

  const visibleCore = expanded ? coreLiftRanks : coreLiftRanks.slice(0, 3);
  const volDisp = kgToDisplay(volumeSummary.totalVolKg, weightUnit);
  const nextVolDisp = kgToDisplay(volumeSummary.nextMin, weightUnit);
  const remVolDisp = Math.max(0, nextVolDisp - volDisp);

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(22,16,14,0.96)_0%,rgba(9,10,16,0.98)_100%)] border border-yellow-500/40 px-3.5 py-3 flex flex-col gap-3 shadow-[inset_0_1px_0_rgba(250,204,21,0.1)]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-yellow-500/20 border border-yellow-400/55 text-yellow-200 flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-yellow-100 truncate">
              Rangos de Gimnasio
            </h3>
            <p className="text-[10px] text-slate-400 tabular-nums truncate">
              {hasBw
                ? `Por volumen total y fuerza relativa (${kgToDisplay(bwKg, weightUnit)} ${weightUnit} corp.)`
                : 'Por volumen total y mejor 1RM (kg/lb)'}
            </p>
          </div>
        </div>
        <span
          className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-black whitespace-nowrap shrink-0 ${volumeSummary.current.bgClass}`}
        >
          {volumeSummary.current.badge} {volumeSummary.current.label}
        </span>
      </div>

      {/* Global Volume Rank Bar */}
      <div className="rounded-xl bg-[#07090F] border border-[#1E2434] px-3 py-2.5 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
          <span className="font-black text-slate-100 inline-flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-yellow-300" />
            Volumen Total: {volDisp.toLocaleString()} {weightUnit}
          </span>
          <span className="text-[10px] text-slate-400">
            {volumeSummary.totalSessions} sesiones
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-[#030508] border border-[#1C2232] overflow-hidden">
          <div
            className="h-full transition-all duration-500"
            style={{
              width: `${volumeSummary.pct}%`,
              background: `linear-gradient(90deg, ${volumeSummary.current.color}, ${volumeSummary.next?.color || '#FACC15'})`,
            }}
          />
        </div>
        <div className="flex items-center justify-between text-[10px] tabular-nums">
          <span className="font-bold text-slate-300">
            {volumeSummary.next
              ? `${volumeSummary.pct}% hacia ${volumeSummary.next.badge} ${volumeSummary.next.label}`
              : '👑 ¡Rango máximo por volumen alcanzado!'}
          </span>
          {volumeSummary.next && (
            <span className="text-slate-400">
              Faltan {remVolDisp.toLocaleString()} {weightUnit}
            </span>
          )}
        </div>
      </div>

      {/* Core Lifts Ranks */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-0.5">
          <span className="inline-flex items-center gap-1">
            <Dumbbell className="w-3 h-3 text-rose-400" />
            Rangos por Ejercicio
          </span>
          <span>1RM / Peso</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {visibleCore.map(({ lift, best1RmKg, ratio, current, next, nextMin, pct }) => (
            <div
              key={lift.id}
              className="rounded-xl bg-[#07090F] border border-[#1B2230] px-2.5 py-2 flex flex-col gap-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-black text-slate-100 truncate">
                  {lift.label}
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border text-[9.5px] font-black whitespace-nowrap shrink-0 ${current.bgClass}`}
                >
                  {current.badge} {current.label}
                </span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                <span>
                  {best1RmKg > 0
                    ? `${kgToDisplay(best1RmKg, weightUnit)} ${weightUnit}${ratio > 0 ? ` (${ratio.toFixed(2)}×)` : ''}`
                    : 'Sin registro'}
                </span>
                {next ? (
                  <span>
                    Sig: {kgToDisplay(nextMin, weightUnit)} {weightUnit}
                  </span>
                ) : (
                  <span className="text-red-300 font-bold">MÁX</span>
                )}
              </div>
              <div className="h-1.5 rounded-full bg-[#030508] overflow-hidden">
                <div
                  className="h-full transition-all duration-300"
                  style={{ width: `${pct}%`, backgroundColor: current.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {expanded && extraLiftRanks.length > 0 && (
        <div className="flex flex-col gap-1.5 pt-1 border-t border-[#1A2030]">
          <span className="text-[9.5px] font-black uppercase tracking-wider text-slate-400 px-0.5">
            Otros PRs destacados
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {extraLiftRanks.map((ex) => (
              <div
                key={ex.exId}
                className="rounded-lg bg-[#07090F] border border-[#1B2230] px-2.5 py-1.5 flex items-center justify-between gap-2 text-[10.5px]"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-200 truncate">{ex.name}</div>
                  <div className="text-[9.5px] text-slate-400 tabular-nums">
                    PR {kgToDisplay(ex.weightKg, weightUnit)} {weightUnit}
                  </div>
                </div>
                <span className={`px-1.5 py-0.5 rounded border text-[9px] font-black shrink-0 ${ex.current.bgClass}`}>
                  {ex.current.badge} {ex.current.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="min-h-[30px] w-full rounded-lg bg-[#0E121C] border border-[#1E2536] text-[10.5px] font-black text-yellow-200 hover:border-yellow-400/50 inline-flex items-center justify-center gap-1 transition-colors"
      >
        {expanded ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Ver menos</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" />
            <span>Ver los 6 básicos y otros PRs</span>
          </>
        )}
      </button>
    </section>
  );
}
