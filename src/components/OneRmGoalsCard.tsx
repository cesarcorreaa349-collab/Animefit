import { useEffect, useMemo, useState } from 'react';
import { Check, Pencil, Plus, Search, Target, Trash2, Trophy, X } from 'lucide-react';
import type { UserProfile } from '../types/animefit';
import {
  calculateEstimated1RM,
  getAllExercisesForUser,
  getBestOneRmForExercise,
  getRecentExerciseSessionsHistory,
} from '../utils/animefit';
import {
  loadCustomExerciseGoals,
  loadOneRmGoals,
  saveCustomExerciseGoals,
  saveOneRmGoals,
  type CustomExerciseGoal,
  type CustomExerciseGoalMetric,
} from '../utils/exerciseGoals';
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

function getBestRepsForExercise(
  user: UserProfile,
  exId: string,
  exNameHint: string
): number {
  const sessions = getRecentExerciseSessionsHistory(user, exId, exNameHint, 50);
  let best = 0;
  for (const s of sessions) {
    for (const setRow of s.sets) {
      const r = Number(setRow.reps) || 0;
      if (r > best) best = r;
    }
  }
  return best;
}

function estimateLinearEta(
  points: Array<{ ts: number; val: number }>,
  currentVal: number,
  targetVal: number,
  metric: CustomExerciseGoalMetric
): string {
  if (targetVal <= 0) return 'Define una meta';
  if (currentVal >= targetVal) return '¡Objetivo superado!';
  if (points.length < 2) return 'Necesita ≥2 sesiones para estimar';

  const sorted = [...points].sort((a, b) => a.ts - b.ts).slice(-12);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  const daysSpan = (last.ts - first.ts) / (24 * 3600 * 1000);
  if (daysSpan < 7) return 'Registra más semanas para estimar';

  const xs = sorted.map((p) => (p.ts - first.ts) / (7 * 24 * 3600 * 1000));
  const ys = sorted.map((p) => p.val);
  const n = xs.length;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i] - meanX) * (ys[i] - meanY);
    den += (xs[i] - meanX) * (xs[i] - meanX);
  }
  const slopePerWeek = den > 0 ? num / den : 0;
  const minSlope = metric === 'reps' ? 0.1 : 0.15;
  if (slopePerWeek < minSlope) {
    return 'Ritmo estable · empuja progresión';
  }

  const maxRate = metric === 'reps' ? 2.5 : 4.5;
  const clampedRate = Math.min(maxRate, slopePerWeek);
  const remaining = targetVal - currentVal;
  const weeksLeft = Math.max(1, Math.ceil(remaining / clampedRate));
  if (weeksLeft > 104) {
    return metric === 'reps'
      ? `A ~+${clampedRate.toFixed(1)} reps/sem (>2 años)`
      : `A ~+${clampedRate.toFixed(1)} kg/sem (>2 años)`;
  }
  const etaDate = new Date(Date.now() + weeksLeft * 7 * 24 * 3600 * 1000);
  const etaMonth = `${MONTH_SHORT_ES[etaDate.getMonth()]} ${etaDate.getFullYear()}`;
  return `Est. ~${weeksLeft} sem (${etaMonth})`;
}

function estimateEtaLabel(
  user: UserProfile,
  exId: string,
  exNameHint: string,
  currentVal: number,
  targetVal: number,
  metric: CustomExerciseGoalMetric
): string {
  if (targetVal <= 0) return 'Define una meta';
  if (currentVal >= targetVal) return '¡Objetivo superado!';

  const sessions = getRecentExerciseSessionsHistory(user, exId, exNameHint, 24);
  const points: Array<{ ts: number; val: number }> = [];
  for (const s of sessions) {
    const ts = Date.parse(s.date);
    if (!Number.isFinite(ts)) continue;
    let best = 0;
    for (const setRow of s.sets) {
      const val =
        metric === 'reps'
          ? Number(setRow.reps) || 0
          : calculateEstimated1RM(
              Number(setRow.weight) || 0,
              Number(setRow.reps) || 0
            );
      if (val > best) best = val;
    }
    if (best > 0) points.push({ ts, val: best });
  }
  return estimateLinearEta(points, currentVal, targetVal, metric);
}

interface OneRmGoalsCardProps {
  user: UserProfile;
  weightUnit: WeightUnit;
  onToast?: (msg: string) => void;
}

export function OneRmGoalsCard({ user, weightUnit, onToast }: OneRmGoalsCardProps) {
  const [goalsKg, setGoalsKg] = useState<Record<string, number>>(() =>
    loadOneRmGoals(user.username)
  );
  const [customGoals, setCustomGoals] = useState<CustomExerciseGoal[]>(() =>
    loadCustomExerciseGoals(user.username)
  );
  const [editingLiftId, setEditingLiftId] = useState<string | null>(null);
  const [draftTargetDisplay, setDraftTargetDisplay] = useState('');
  const [expanded, setExpanded] = useState(false);

  // Add custom goal form state
  const [addingCustom, setAddingCustom] = useState(false);
  const [exSearch, setExSearch] = useState('');
  const [selectedExId, setSelectedExId] = useState<string>('');
  const [customMetric, setCustomMetric] = useState<CustomExerciseGoalMetric>('1rm');
  const [customTargetInput, setCustomTargetInput] = useState('');

  useEffect(() => {
    setGoalsKg(loadOneRmGoals(user.username));
    setCustomGoals(loadCustomExerciseGoals(user.username));
    setEditingLiftId(null);
    setAddingCustom(false);
  }, [user.username]);

  const allExercises = useMemo(() => getAllExercisesForUser(user), [user]);

  const filteredExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    const list = allExercises.filter((ex) => !ex.isCardio);
    if (!q) return list.slice(0, 12);
    return list
      .filter(
        (ex) =>
          ex.name.toLowerCase().includes(q) || ex.muscle.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [allExercises, exSearch]);

  const selectedExDef = useMemo(
    () => allExercises.find((e) => e.id === selectedExId) || null,
    [allExercises, selectedExId]
  );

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
          ? estimateEtaLabel(
              user,
              lift.exId,
              lift.exNameHint,
              current1RmKg,
              targetKg,
              '1rm'
            )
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

  const customRows = useMemo(() => {
    return customGoals.map((goal) => {
      const currentVal =
        goal.metric === 'reps'
          ? getBestRepsForExercise(user, goal.exId, goal.exName)
          : getBestOneRmForExercise(user, goal.exId, false, goal.exName);
      const pct =
        goal.target > 0 && currentVal > 0
          ? Math.min(100, Math.round((currentVal / goal.target) * 100))
          : 0;
      const remaining = Math.max(0, Math.round((goal.target - currentVal) * 10) / 10);
      const achieved = goal.target > 0 && currentVal >= goal.target;
      const eta = estimateEtaLabel(
        user,
        goal.exId,
        goal.exName,
        currentVal,
        goal.target,
        goal.metric
      );
      return { goal, currentVal, pct, remaining, achieved, eta };
    });
  }, [user, customGoals]);

  const activeGoalsCount =
    rows.filter((r) => r.hasCustomGoal).length + customRows.length;
  const achievedCount =
    rows.filter((r) => r.achieved).length +
    customRows.filter((r) => r.achieved).length;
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
        : Math.round(
            displayToKg(Number(draftTargetDisplay.replace(',', '.')), weightUnit) *
              10
          ) / 10;
    if (!Number.isFinite(nextKg) || nextKg <= 0 || nextKg > 1000) {
      onToast?.('Ingresa un peso objetivo válido.');
      return;
    }
    const next = { ...goalsKg, [liftId]: nextKg };
    setGoalsKg(next);
    saveOneRmGoals(user.username, next);
    setEditingLiftId(null);
    onToast?.(
      `Meta guardada para ${label}: ${kgToDisplay(nextKg, weightUnit)} ${weightUnit}.`
    );
  };

  const removeGoal = (liftId: string) => {
    const next = { ...goalsKg };
    delete next[liftId];
    setGoalsKg(next);
    saveOneRmGoals(user.username, next);
    setEditingLiftId(null);
  };

  const handleSaveCustomGoal = () => {
    if (!selectedExDef) {
      onToast?.('Elige un ejercicio de la lista.');
      return;
    }
    const rawNum = Number(customTargetInput.replace(',', '.'));
    if (!Number.isFinite(rawNum) || rawNum <= 0) {
      onToast?.('Ingresa un objetivo válido.');
      return;
    }
    const target =
      customMetric === 'reps'
        ? Math.min(500, Math.max(1, Math.round(rawNum)))
        : Math.min(1000, Math.round(displayToKg(rawNum, weightUnit) * 10) / 10);

    const id = `${selectedExDef.id}_${customMetric}`;
    const nextGoal: CustomExerciseGoal = {
      id,
      exId: selectedExDef.id,
      exName: selectedExDef.name,
      metric: customMetric,
      target,
      createdAt: new Date().toISOString(),
    };
    const nextList = [
      nextGoal,
      ...customGoals.filter((g) => g.id !== id),
    ];
    setCustomGoals(nextList);
    saveCustomExerciseGoals(user.username, nextList);
    setAddingCustom(false);
    setExSearch('');
    setSelectedExId('');
    setCustomTargetInput('');
    onToast?.(
      customMetric === 'reps'
        ? `Meta guardada: ${selectedExDef.name} · ${target} reps.`
        : `Meta guardada: ${selectedExDef.name} · ${kgToDisplay(target, weightUnit)} ${weightUnit}.`
    );
  };

  const removeCustomGoal = (id: string) => {
    const nextList = customGoals.filter((g) => g.id !== id);
    setCustomGoals(nextList);
    saveCustomExerciseGoals(user.username, nextList);
  };

  return (
    <section className="rounded-2xl af-card px-3.5 py-3 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-amber-500/15 border border-amber-400/40 text-amber-400 flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-[11.5px] font-black uppercase tracking-wider af-primary-text truncate">
              Metas personales
            </h3>
            <p className="text-[10px] af-muted-text tabular-nums truncate">
              {activeGoalsCount > 0
                ? `${activeGoalsCount} activa${activeGoalsCount === 1 ? '' : 's'} · ${achievedCount} lograda${achievedCount === 1 ? '' : 's'}`
                : 'Fija un objetivo (ej. 100 kg en banca o 12 dominadas)'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setAddingCustom((v) => !v)}
            className="min-h-[28px] px-2.5 rounded-lg af-control-surface text-[10px] font-bold inline-flex items-center gap-1 hover:border-amber-400/50"
          >
            <Plus className="w-3 h-3" />
            <span>Meta</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="min-h-[28px] px-2.5 rounded-lg af-control-surface text-[10px] font-bold"
          >
            {expanded ? 'Menos' : 'Básicos (6)'}
          </button>
        </div>
      </div>

      {addingCustom && (
        <div className="rounded-xl af-subsurface p-3 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold af-primary-text">
              Nueva meta en cualquier ejercicio
            </span>
            <button
              type="button"
              onClick={() => setAddingCustom(false)}
              className="af-muted-text hover:text-white"
              aria-label="Cerrar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 af-muted-text absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={exSearch}
              onChange={(e) => setExSearch(e.target.value)}
              placeholder="Buscar ejercicio (ej. Dominadas, Press inclinado...)"
              className="w-full h-8 pl-8 pr-2.5 rounded-lg af-input-surface text-xs outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 max-h-28 overflow-y-auto pr-0.5">
            {filteredExercises.map((ex) => {
              const active = selectedExId === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    setSelectedExId(ex.id);
                    if (ex.isBodyweight) setCustomMetric('reps');
                    else setCustomMetric('1rm');
                  }}
                  className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold border transition-colors ${
                    active ? 'af-active-seg font-bold' : 'af-control-surface af-muted-text'
                  }`}
                >
                  {ex.name}
                </button>
              );
            })}
          </div>

          {selectedExDef && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <div className="inline-flex rounded-lg af-card p-0.5">
                <button
                  type="button"
                  onClick={() => setCustomMetric('1rm')}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                    customMetric === '1rm' ? 'af-active-seg' : 'af-muted-text'
                  }`}
                >
                  1RM ({weightUnit})
                </button>
                <button
                  type="button"
                  onClick={() => setCustomMetric('reps')}
                  className={`px-2 py-1 rounded-md text-[10px] font-bold ${
                    customMetric === 'reps' ? 'af-active-seg' : 'af-muted-text'
                  }`}
                >
                  Reps
                </button>
              </div>
              <input
                type="number"
                inputMode="decimal"
                min="1"
                step={customMetric === 'reps' ? '1' : '0.5'}
                value={customTargetInput}
                onChange={(e) => setCustomTargetInput(e.target.value)}
                placeholder={customMetric === 'reps' ? 'Ej. 12' : 'Ej. 100'}
                className="flex-1 min-w-[90px] h-8 px-2.5 rounded-lg af-input-surface text-xs font-bold tabular-nums outline-none"
              />
              <button
                type="button"
                onClick={handleSaveCustomGoal}
                className="af-crimson-btn h-8 px-3 rounded-lg text-white text-[11px] font-bold inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Guardar
              </button>
            </div>
          )}
        </div>
      )}

      {customRows.length > 0 && (
        <div className="flex flex-col gap-2">
          {customRows.map(({ goal, currentVal, pct, remaining, achieved, eta }) => {
            const unitLabel = goal.metric === 'reps' ? 'reps' : weightUnit;
            const curDisp =
              goal.metric === 'reps'
                ? currentVal
                : currentVal > 0
                  ? kgToDisplay(currentVal, weightUnit)
                  : 0;
            const tgtDisp =
              goal.metric === 'reps'
                ? goal.target
                : kgToDisplay(goal.target, weightUnit);
            const remDisp =
              goal.metric === 'reps'
                ? Math.max(0, Math.round(remaining))
                : remaining > 0
                  ? kgToDisplay(remaining, weightUnit)
                  : 0;
            return (
              <div
                key={goal.id}
                className={`rounded-xl border px-3 py-2 flex flex-col gap-1.5 ${
                  achieved
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : 'af-subsurface border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {achieved && (
                      <Trophy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="text-[11.5px] font-extrabold af-primary-text truncate">
                      {goal.exName}
                    </span>
                    <span className="text-[10px] af-muted-text tabular-nums shrink-0">
                      {curDisp > 0 ? `${curDisp} / ${tgtDisp} ${unitLabel}` : `Meta ${tgtDisp} ${unitLabel}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeCustomGoal(goal.id)}
                    aria-label="Eliminar meta"
                    className="p-1 rounded-md af-muted-text hover:text-rose-400 shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <div className="h-1.5 rounded-full af-track overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      achieved ? 'bg-emerald-400' : 'bg-[#E62129]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums">
                  <span
                    className={
                      achieved
                        ? 'font-bold text-emerald-400'
                        : 'font-semibold af-primary-text'
                    }
                  >
                    {achieved
                      ? `100% · ¡Meta lograda!`
                      : `${pct}% · Faltan ${remDisp} ${unitLabel}`}
                  </span>
                  <span className="af-muted-text truncate">{eta}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {visibleRows.map(
          ({
            lift,
            current1RmKg,
            targetKg,
            hasCustomGoal,
            pct,
            remainingKg,
            achieved,
            eta,
          }) => {
            const isEditing = editingLiftId === lift.id;
            const curDisp =
              current1RmKg > 0 ? kgToDisplay(current1RmKg, weightUnit) : 0;
            const tgtDisp = targetKg > 0 ? kgToDisplay(targetKg, weightUnit) : 0;
            const remDisp =
              remainingKg > 0 ? kgToDisplay(remainingKg, weightUnit) : 0;

            return (
              <div
                key={lift.id}
                className={`rounded-xl border px-3 py-2 flex flex-col gap-1.5 transition-colors ${
                  achieved
                    ? 'bg-emerald-950/25 border-emerald-500/40'
                    : 'af-subsurface border-transparent'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {achieved && (
                      <Trophy className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    )}
                    <span className="text-[11.5px] font-extrabold af-primary-text truncate">
                      {lift.label}
                    </span>
                    <span className="text-[10px] af-muted-text tabular-nums shrink-0">
                      {curDisp > 0
                        ? `Actual ${curDisp} ${weightUnit}`
                        : 'Sin 1RM'}
                    </span>
                  </div>
                  {!isEditing && (
                    <button
                      type="button"
                      onClick={() => openEditor(lift, current1RmKg, targetKg)}
                      className="min-h-[26px] px-2 rounded-md af-control-surface text-[10px] font-bold inline-flex items-center gap-1 shrink-0 hover:border-amber-400/50"
                    >
                      <Pencil className="w-3 h-3" />
                      <span>
                        {hasCustomGoal
                          ? `${tgtDisp} ${weightUnit}`
                          : 'Fijar meta'}
                      </span>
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
                        placeholder={`Ej. ${kgToDisplay(
                          lift.defaultTargetKg,
                          weightUnit
                        )}`}
                        className="flex-1 min-w-0 h-8 px-2.5 rounded-lg af-input-surface text-xs font-bold tabular-nums outline-none"
                      />
                      <span className="text-[10.5px] font-bold af-muted-text">
                        {weightUnit}
                      </span>
                      <button
                        type="button"
                        onClick={() => commitGoal(lift.id, lift.label)}
                        className="af-crimson-btn h-8 px-2.5 rounded-lg text-white font-bold text-[11px] inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingLiftId(null)}
                        className="h-8 px-2 rounded-lg af-control-surface"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center flex-wrap gap-1">
                      {(current1RmKg > 0 ? [5, 10, 20] : []).map((deltaKg) => {
                        const presetKg =
                          Math.ceil((current1RmKg + deltaKg) / 2.5) * 2.5;
                        return (
                          <button
                            key={deltaKg}
                            type="button"
                            onClick={() =>
                              commitGoal(lift.id, lift.label, presetKg)
                            }
                            className="px-2 py-0.5 rounded af-control-surface text-[10px] font-bold tabular-nums"
                          >
                            +{kgToDisplay(deltaKg, weightUnit)} (
                            {kgToDisplay(presetKg, weightUnit)})
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          commitGoal(lift.id, lift.label, lift.defaultTargetKg)
                        }
                        className="px-2 py-0.5 rounded af-control-surface text-[10px] font-bold tabular-nums"
                      >
                        Hito {kgToDisplay(lift.defaultTargetKg, weightUnit)}
                      </button>
                      {hasCustomGoal && (
                        <button
                          type="button"
                          onClick={() => removeGoal(lift.id)}
                          className="px-2 py-0.5 rounded bg-rose-500/15 border border-rose-400/40 text-[10px] font-bold text-rose-400 ml-auto"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>
                ) : hasCustomGoal ? (
                  <>
                    <div className="h-1.5 rounded-full af-track overflow-hidden">
                      <div
                        className={`h-full transition-all duration-300 ${
                          achieved ? 'bg-emerald-400' : 'bg-[#E62129]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] tabular-nums">
                      <span
                        className={
                          achieved
                            ? 'font-bold text-emerald-400'
                            : 'font-semibold af-primary-text'
                        }
                      >
                        {achieved
                          ? `100% · ¡Meta de ${tgtDisp} ${weightUnit} lograda!`
                          : `${pct}% · Faltan ${remDisp} ${weightUnit}`}
                      </span>
                      <span className="af-muted-text truncate">{eta}</span>
                    </div>
                  </>
                ) : (
                  <p className="text-[10px] af-muted-text">
                    Sin meta aún · sugerencia:{' '}
                    {kgToDisplay(lift.defaultTargetKg, weightUnit)} {weightUnit}
                  </p>
                )}
              </div>
            );
          }
        )}
      </div>
    </section>
  );
}
