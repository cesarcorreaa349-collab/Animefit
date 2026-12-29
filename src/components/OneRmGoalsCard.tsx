import { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Target, Trophy, X } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  calculateEstimated1RM,
  getBestOneRmForExercise,
  getRecentExerciseSessionsHistory,
} from '../utils/animefit';
import {
  displayToKg,
  kgToDisplay,
  type WeightUnit,
} from '../utils/trainingTools';

interface GoalLiftDef {
  id: string;
  label: string;
  exId: string;
  exNameHint: string;
  defaultTargetKg: number;
}

const GOAL_LIFTS: GoalLiftDef[] = [
  {
    id: 'bench',
    label: 'Press Banca',
    exId: 'f_bench_flat',
    exNameHint: 'Press de banca plano con barra',
    defaultTargetKg: 100,
  },
  {
    id: 'squat',
    label: 'Sentadilla',
    exId: 'f_back_squat',
    exNameHint: 'Sentadilla trasera con barra (Back Squat)',
    defaultTargetKg: 140,
  },
  {
    id: 'deadlift',
    label: 'Peso Muerto',
    exId: 'f_deadlift',
    exNameHint: 'Peso muerto convencional con barra',
    defaultTargetKg: 180,
  },
  {
    id: 'ohp',
    label: 'Press Militar',
    exId: 'f_ohp_bar',
    exNameHint: 'Press militar de pie con barra',
    defaultTargetKg: 65,
  },
  {
    id: 'row',
    label: 'Remo c/ Barra',
    exId: 'f_bar_row',
    exNameHint: 'Remo con barra (Pendlay / inclinado)',
    defaultTargetKg: 100,
  },
  {
    id: 'hip_thrust',
    label: 'Hip Thrust',
    exId: 'f_hip_thrust_bar',
    exNameHint: 'Hip Thrust con barra libre',
    defaultTargetKg: 160,
  },
];

function getGoalsStorageKey(username: string): string {
  return `animefit_1rm_goals_v1_${(username || 'guest').toLowerCase()}`;
}

function loadGoals(username: string): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(getGoalsStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed)) {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0 && n <= 1000) {
        clean[key] = Math.round(n * 10) / 10;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveGoals(username: string, goals: Record<string, number>): void {
  try {
    window.localStorage.setItem(getGoalsStorageKey(username), JSON.stringify(goals));
  } catch {
    // ignore storage errors
  }
}

const MONTH_SHORT_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function estimateEtaLabel(
  user: UserProfile,
  lift: GoalLiftDef,
  current1RmKg: number,
  targetKg: number
): string {
  if (targetKg <= 0) return 'Define una meta';
  if (current1RmKg >= targetKg) return '¡Objetivo superado!';

  const sessions = getRecentExerciseSessionsHistory(user, lift.exId, lift.exNameHint, 24);
  const points: Array<{ ts: number; est: number }> = [];
  for (const s of sessions) {
    const ts = Date.parse(s.date);
    if (!Number.isFinite(ts)) continue;
    let best = 0;
    for (const setRow of s.sets) {
      const est = calculateEstimated1RM(
        Number(setRow.weight) || 0,
        Number(setRow.reps) || 0
      );
      if (est > best) best = est;
    }
    if (best > 0) points.push({ ts, est: best });
  }

  if (points.length < 2) {
    return 'Necesita ≥2 sesiones para estimar';
  }

  points.sort((a, b) => a.ts - b.ts);
  const recent = points.slice(-12);
  const first = recent[0];
  const last = recent[recent.length - 1];
  const daysSpan = (last.ts - first.ts) / (24 * 3600 * 1000);
  if (daysSpan < 7) {
    return 'Registra más semanas para estimar';
  }

  // Linear regression slope (kg per week) across recent sessions
  const xs = recent.map((p) => (p.ts - first.ts) / (7 * 24 * 3600 * 1000));
  const ys = recent.map((p) => p.est);
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) * (xs[i] - meanX);
  }
  const slopeKgPerWeek = den > 0 ? num / den : 0;
  if (slopeKgPerWeek < 0.15) {
    return 'Ritmo estable · empuja progresión';
  }

  const clampedRate = Math.min(4.5, slopeKgPerWeek);
  const remainingKg = targetKg - current1RmKg;
  const weeksLeft = Math.max(1, Math.ceil(remainingKg / clampedRate));
  if (weeksLeft > 104) {
    return `A ~+${clampedRate.toFixed(1)} kg/sem (>2 años)`;
  }
  const etaDate = new Date(Date.now() + weeksLeft * 7 * 24 * 3600 * 1000);
  const etaMonth = `${MONTH_SHORT_ES[etaDate.getMonth()]} ${etaDate.getFullYear()}`;
  return `Est. ~${weeksLeft} sem (${etaMonth})`;
}

interface OneRmGoalsCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
  onToast?: (msg: string) => void;
}

export function OneRmGoalsCard({ user, weightUnit, onToast }: OneRmGoalsCardProps) {
  const [goalsKg, setGoalsKg] = useState<Record<string, number>>(() =>
    loadGoals(user.username)
  );
  const [editingLiftId, setEditingLiftId] = useState<string | null>(null);
  const [draftTargetDisplay, setDraftTargetDisplay] = useState('');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setGoalsKg(loadGoals(user.username));
    setEditingLiftId(null);
  }, [user.username]);

  const rows = useMemo(() => {
    return GOAL_LIFTS.map((lift) => {
      const current1RmKg = getBestOneRmForExercise(
        user,
        lift.exId,
        false,
        lift.exNameHint
      );
      const savedTarget = goalsKg[lift.id];
      const hasCustomGoal = typeof savedTarget === 'number' && savedTarget > 0;
      const targetKg = hasCustomGoal ? savedTarget : 0;
      const pct =
        targetKg > 0 && current1RmKg > 0
          ? Math.min(100, Math.round((current1RmKg / targetKg) * 100))
          : 0;
      const remainingKg = targetKg > 0 ? Math.max(0, targetKg - current1RmKg) : 0;
      const achieved = targetKg > 0 && current1RmKg >= targetKg;
      const eta =
        targetKg > 0
          ? estimateEtaLabel(user, lift, current1RmKg, targetKg)
          : '';
      return {
        lift,
        current1RmKg,
        targetKg,
        hasCustomGoal,
        pct,
        remainingKg,
        achieved,
        eta,
      };
    });
  }, [user, goalsKg]);

  const activeGoalsCount = rows.filter((r) => r.hasCustomGoal).length;
  const achievedCount = rows.filter((r) => r.achieved).length;
  const visibleRows = expanded
    ? rows
    : rows.filter((r, i) => r.hasCustomGoal || i < 3);

  const openEditor = (lift: GoalLiftDef, current1RmKg: number, targetKg: number) => {
    const suggestedKg =
      targetKg > 0
        ? targetKg
        : current1RmKg > 0
        ? Math.ceil((current1RmKg + 10) / 5) * 5
        : lift.defaultTargetKg;
    setEditingLiftId(lift.id);
    setDraftTargetDisplay(String(kgToDisplay(suggestedKg, weightUnit)));
  };

  const commitGoal = (liftId: string, label: string, overrideKg?: number) => {
    const nextKg =
      overrideKg !== undefined
        ? Math.round(overrideKg * 10) / 10
        : Math.round(displayToKg(Number(draftTargetDisplay.replace(',', '.')), weightUnit) * 10) / 10;
    if (!Number.isFinite(nextKg) || nextKg <= 0 || nextKg > 1000) {
      onToast?.('Ingresa un peso objetivo válido.');
      return;
    }
    const next = { ...goalsKg, [liftId]: nextKg };
    setGoalsKg(next);
    saveGoals(user.username, next);
    setEditingLiftId(null);
    onToast?.(`Meta guardada para ${label}: ${kgToDisplay(nextKg, weightUnit)} ${weightUnit}.`);
  };

  const removeGoal = (liftId: string) => {
    const next = { ...goalsKg };
    delete next[liftId];
    setGoalsKg(next);
    saveGoals(user.username, next);
    setEditingLiftId(null);
  };

  return (
    <section className="rounded-2xl bg-[linear-gradient(180deg,rgba(18,14,24,0.95)_0%,rgba(9,10,16,0.98)_100%)] border border-amber-500/35 px-3.5 py-3 flex flex-col gap-2.5 shadow-[inset_0_1px_0_rgba(250,204,21,0.08)]">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider text-amber-100 truncate">
              Metas de 1RM
            </h3>
            <p className="text-[10px] text-slate-400 tabular-nums truncate">
              {activeGoalsCount > 0
                ? `${activeGoalsCount} activa${activeGoalsCount === 1 ? '' : 's'} · ${achievedCount} lograda${achievedCount === 1 ? '' : 's'}`
                : 'Fija un hito en tus básicos (ej. 100 kg en banca)'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="min-h-[28px] px-2.5 rounded-lg bg-[#10131C] border border-[#242B3D] text-[10px] font-black text-amber-200 shrink-0"
        >
          {expanded ? 'Ver menos' : 'Todos (6)'}
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {visibleRows.map(({ lift, current1RmKg, targetKg, hasCustomGoal, pct, remainingKg, achieved, eta }) => {
          const isEditing = editingLiftId === lift.id;
          const curDisp = current1RmKg > 0 ? kgToDisplay(current1RmKg, weightUnit) : 0;
          const tgtDisp = targetKg > 0 ? kgToDisplay(targetKg, weightUnit) : 0;
          const remDisp = remainingKg > 0 ? kgToDisplay(remainingKg, weightUnit) : 0;

          return (
            <div
              key={lift.id}
              className={`rounded-xl border px-3 py-2 flex flex-col gap-1.5 transition-colors ${
                achieved
                  ? 'bg-emerald-950/30 border-emerald-400/45'
                  : 'bg-[#080A11] border-[#1E2433]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  {achieved && <Trophy className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                  <span className="text-[11.5px] font-black text-slate-100 truncate">
                    {lift.label}
                  </span>
                  <span className="text-[10px] text-slate-400 tabular-nums shrink-0">
                    {curDisp > 0 ? `Actual ${curDisp} ${weightUnit}` : 'Sin 1RM'}
                  </span>
                </div>
                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => openEditor(lift, current1RmKg, targetKg)}
                    className="min-h-[26px] px-2 rounded-md bg-[#121622] border border-[#273044] text-[10px] font-extrabold text-amber-200 inline-flex items-center gap-1 shrink-0 hover:border-amber-400/60"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{hasCustomGoal ? `${tgtDisp} ${weightUnit}` : 'Fijar meta'}</span>
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="1"
                      value={draftTargetDisplay}
                      onChange={(e) => setDraftTargetDisplay(e.target.value)}
                      placeholder={`Ej. ${kgToDisplay(lift.defaultTargetKg, weightUnit)}`}
                      className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-[#04060A] border border-amber-400/50 text-xs font-black text-white tabular-nums outline-none"
                    />
                    <span className="text-[10.5px] font-bold text-slate-400">{weightUnit}</span>
                    <button
                      type="button"
                      onClick={() => commitGoal(lift.id, lift.label)}
                      className="h-8 px-2.5 rounded-lg bg-amber-500 text-[#050608] font-black text-[11px] inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingLiftId(null)}
                      className="h-8 px-2 rounded-lg bg-[#151A26] border border-[#262E42] text-slate-300"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center flex-wrap gap-1">
                    {(current1RmKg > 0 ? [5, 10, 20] : []).map((deltaKg) => {
                      const presetKg = Math.ceil((current1RmKg + deltaKg) / 2.5) * 2.5;
                      return (
                        <button
                          key={deltaKg}
                          type="button"
                          onClick={() => commitGoal(lift.id, lift.label, presetKg)}
                          className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[10px] font-black text-amber-200 tabular-nums"
                        >
                          +{kgToDisplay(deltaKg, weightUnit)} ({kgToDisplay(presetKg, weightUnit)})
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => commitGoal(lift.id, lift.label, lift.defaultTargetKg)}
                      className="px-2 py-0.5 rounded bg-[#141925] border border-[#273044] text-[10px] font-bold text-slate-200 tabular-nums"
                    >
                      Hito {kgToDisplay(lift.defaultTargetKg, weightUnit)}
                    </button>
                    {hasCustomGoal && (
                      <button
                        type="button"
                        onClick={() => removeGoal(lift.id)}
                        className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-[10px] font-bold text-rose-200 ml-auto"
                      >
                        Quitar
                      </button>
                    )}
                  </div>
                </div>
              ) : hasCustomGoal ? (
                <>
                  <div className="h-2 rounded-full bg-[#04060A] border border-[#1B2230] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        achieved
                          ? 'bg-gradient-to-r from-emerald-500 to-lime-400'
                          : 'bg-gradient-to-r from-[#E62129] via-[#F59E0B] to-[#FACC15]'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums">
                    <span className={achieved ? 'font-black text-emerald-300' : 'font-bold text-slate-300'}>
                      {achieved
                        ? `100% · ¡Meta de ${tgtDisp} ${weightUnit} lograda!`
                        : `${pct}% · Faltan ${remDisp} ${weightUnit}`}
                    </span>
                    <span className="text-slate-400 truncate">{eta}</span>
                  </div>
                </>
              ) : (
                <p className="text-[10px] text-slate-500">
                  Sin meta aún · sugerencia: {kgToDisplay(lift.defaultTargetKg, weightUnit)} {weightUnit}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
