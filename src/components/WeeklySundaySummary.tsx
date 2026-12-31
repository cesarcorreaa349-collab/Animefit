import { useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  Dumbbell,
  Footprints,
  Layers,
  Lightbulb,
  Timer,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { UserProfile, WorkoutHistoryEntry } from '../types/animefit';
import { calculateEstimated1RM, formatDuration, getExerciseById } from '../utils/animefit';
import { Modal } from './Modal';

export interface WeeklySummarySessionItem {
  date: string;
  dayLabel: string;
  name: string;
  sets: number;
  volume: number;
  durationMs: number;
  xp: number;
}

export interface WeeklySummaryBestPr {
  exerciseName: string;
  weight: number;
  reps: number;
  est1Rm: number;
  dayLabel: string;
}

export interface WeeklySummaryMuscleGrowth {
  muscle: string;
  sets: number;
  prevSets: number;
  deltaSets: number;
}

export interface WeeklySummaryData {
  weekStartKey: string;
  sundayKey: string;
  rangeLabel: string;
  sundayLabel: string;
  isSundayToday: boolean;
  workoutsCount: number;
  totalVolume: number;
  prevWeekVolume: number;
  volumeDelta: number | null;
  totalSets: number;
  totalDurationMs: number;
  totalXp: number;
  totalSteps: number;
  topMuscles: Array<{ muscle: string; sets: number }>;
  bestPr: WeeklySummaryBestPr | null;
  topGrowthMuscle: WeeklySummaryMuscleGrowth | null;
  tip: string;
  sessions: WeeklySummarySessionItem[];
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatLocalDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDayMonth(d: Date): string {
  return d.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
  });
}

function getEntriesInRange(
  history: WorkoutHistoryEntry[],
  startMs: number,
  endMs: number
): WorkoutHistoryEntry[] {
  return (history || []).filter((h) => {
    const t = new Date(h.date).getTime();
    return Number.isFinite(t) && t >= startMs && t <= endMs;
  });
}

export function buildWeeklySummaryData(
  user: UserProfile,
  weekOffset = 0,
  now = new Date()
): WeeklySummaryData {
  const baseMonday = getMondayStart(now);
  const monday = new Date(baseMonday);
  monday.setDate(monday.getDate() + weekOffset * 7);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const prevMonday = new Date(monday);
  prevMonday.setDate(prevMonday.getDate() - 7);
  const prevSunday = new Date(monday);
  prevSunday.setMilliseconds(-1);

  const entries = getEntriesInRange(
    user.history || [],
    monday.getTime(),
    sunday.getTime()
  ).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const prevEntries = getEntriesInRange(
    user.history || [],
    prevMonday.getTime(),
    prevSunday.getTime()
  );

  let totalVolume = 0;
  let totalSets = 0;
  let totalDurationMs = 0;
  let totalXp = 0;
  const muscleCounts = new Map<string, number>();
  const prevMuscleCounts = new Map<string, number>();
  let bestFlagged: WeeklySummaryBestPr | null = null;
  let bestAny: WeeklySummaryBestPr | null = null;

  for (const pe of prevEntries) {
    for (const exItem of pe.exercises || []) {
      const doneSets = (exItem.sets || []).filter((s) => s.done).length;
      if (doneSets > 0) {
        const exDef = getExerciseById(exItem.exId, user);
        const muscle = exDef?.muscle || 'General';
        if (muscle !== 'Cardio') {
          prevMuscleCounts.set(muscle, (prevMuscleCounts.get(muscle) || 0) + doneSets);
        }
      }
    }
  }

  const sessions: WeeklySummarySessionItem[] = [];
  for (const e of entries) {
    const vol = Number.isFinite(e.volume) ? Math.max(0, Math.round(e.volume)) : 0;
    const sets = Number.isFinite(e.sets) ? Math.max(0, Math.round(e.sets)) : 0;
    const dur = Number.isFinite(e.durationMs) ? Math.max(0, e.durationMs) : 0;
    const xp = Number.isFinite(e.xp) ? Math.max(0, Math.round(e.xp)) : 0;

    totalVolume += vol;
    totalSets += sets;
    totalDurationMs += dur;
    totalXp += xp;

    const d = new Date(e.date);
    const weekday = d.toLocaleDateString('es-ES', { weekday: 'short' });
    const dayLabel = `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${d.getDate()}`;

    for (const exItem of e.exercises || []) {
      const exDef = getExerciseById(exItem.exId, user);
      const exName = exItem.exName || exDef?.name || 'Ejercicio';
      const doneSets = (exItem.sets || []).filter((s) => s.done);
      if (doneSets.length > 0) {
        const muscle = exDef?.muscle || 'General';
        muscleCounts.set(muscle, (muscleCounts.get(muscle) || 0) + doneSets.length);
      }
      if (!exDef?.isCardio) {
        for (const s of doneSets) {
          const w = Number(s.weight) || 0;
          const r = Number(s.reps) || 0;
          if (w > 0 && r > 0) {
            const est = Math.round(calculateEstimated1RM(w, r) * 10) / 10;
            const cand: WeeklySummaryBestPr = {
              exerciseName: exName,
              weight: w,
              reps: r,
              est1Rm: est,
              dayLabel,
            };
            if ((s.isPR || s.isOneRmPR) && (!bestFlagged || est > bestFlagged.est1Rm)) {
              bestFlagged = cand;
            }
            if (!bestAny || est > bestAny.est1Rm) {
              bestAny = cand;
            }
          }
        }
      }
    }

    sessions.push({
      date: e.date,
      dayLabel,
      name: e.name,
      sets,
      volume: vol,
      durationMs: dur,
      xp,
    });
  }

  const prevWeekVolume = prevEntries.reduce(
    (acc, e) =>
      acc + (Number.isFinite(e.volume) ? Math.max(0, Math.round(e.volume)) : 0),
    0
  );

  let totalSteps = 0;
  const logs = user.wellness?.logs || {};
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const key = formatLocalDateKey(d);
    const daySteps = Number(logs[key]?.steps || 0);
    if (Number.isFinite(daySteps) && daySteps > 0) {
      totalSteps += Math.round(daySteps);
    }
  }

  const topMuscles = Array.from(muscleCounts.entries())
    .map(([muscle, sets]) => ({ muscle, sets }))
    .sort((a, b) => b.sets - a.sets)
    .slice(0, 4);

  let topGrowthMuscle: WeeklySummaryMuscleGrowth | null = null;
  for (const [muscle, curSets] of muscleCounts.entries()) {
    if (muscle === 'Cardio') continue;
    const prevSets = prevMuscleCounts.get(muscle) || 0;
    const deltaSets = curSets - prevSets;
    const cand: WeeklySummaryMuscleGrowth = {
      muscle,
      sets: curSets,
      prevSets,
      deltaSets,
    };
    if (
      !topGrowthMuscle ||
      cand.deltaSets > topGrowthMuscle.deltaSets ||
      (cand.deltaSets === topGrowthMuscle.deltaSets && cand.sets > topGrowthMuscle.sets)
    ) {
      topGrowthMuscle = cand;
    }
  }

  let tip =
    'Asegura al menos 2 sesiones constantes esta semana y busca 1 repetición más en tu primer ejercicio.';
  if (sessions.length === 0) {
    tip =
      'Empieza con una sesión corta de 30 minutos para retomar impulso sin sobrecargarte.';
  } else if (prevEntries.length > 0 && totalVolume > prevWeekVolume * 1.15) {
    tip =
      'Subiste bastante el volumen. Cuida técnica, sueño e hidratación para asimilar el progreso.';
  } else if (prevEntries.length > 0 && totalVolume < prevWeekVolume * 0.8) {
    tip =
      'Esta semana bajó un poco el ritmo. Retoma progresivamente con 1 serie extra en tu grupo prioritario.';
  } else if (bestFlagged) {
    tip = `Buen récord en ${bestFlagged.exerciseName}. Consolida esa carga antes del siguiente salto.`;
  } else if (topGrowthMuscle && topGrowthMuscle.deltaSets > 0) {
    tip = `${topGrowthMuscle.muscle} lideró el crecimiento (+${topGrowthMuscle.deltaSets} series). Mantén equilibrados el resto de grupos.`;
  } else if (sessions.length >= 4) {
    tip =
      'Gran constancia. Suma +2,5% de carga o 1–2 reps donde te sientas sólido.';
  }

  return {
    weekStartKey: formatLocalDateKey(monday),
    sundayKey: formatLocalDateKey(sunday),
    rangeLabel: `${formatDayMonth(monday)} – ${formatDayMonth(sunday)}`,
    sundayLabel: `${formatDayMonth(sunday)}`,
    isSundayToday: now.getDay() === 0 && weekOffset === 0,
    workoutsCount: sessions.length,
    totalVolume,
    prevWeekVolume,
    volumeDelta: prevEntries.length > 0 ? totalVolume - prevWeekVolume : null,
    totalSets,
    totalDurationMs,
    totalXp,
    totalSteps,
    topMuscles,
    bestPr: bestFlagged || bestAny,
    topGrowthMuscle,
    tip,
    sessions,
  };
}

interface WeeklySundaySummaryBodyProps {
  summary: WeeklySummaryData;
}

function WeeklySundaySummaryBody({ summary }: WeeklySundaySummaryBodyProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Compact highlights row (unified PR + muscle growth + tip) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="rounded-xl af-subsurface p-3 flex items-start gap-2.5">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold af-muted-text uppercase tracking-wider">
              Mejor récord
            </div>
            {summary.bestPr ? (
              <div className="text-xs font-extrabold af-primary-text truncate mt-0.5">
                {summary.bestPr.exerciseName} ·{' '}
                <span className="text-amber-400 tabular-nums">
                  {summary.bestPr.weight}×{summary.bestPr.reps}
                </span>
              </div>
            ) : (
              <div className="text-xs af-muted-text mt-0.5">
                Sin marcas registradas aún
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl af-subsurface p-3 flex items-start gap-2.5">
          <TrendingUp className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[10.5px] font-bold af-muted-text uppercase tracking-wider">
              Músculo líder
            </div>
            {summary.topGrowthMuscle ? (
              <div className="text-xs font-extrabold af-primary-text truncate mt-0.5 tabular-nums">
                {summary.topGrowthMuscle.muscle} · {summary.topGrowthMuscle.sets} series
                {summary.topGrowthMuscle.deltaSets > 0
                  ? ` (+${summary.topGrowthMuscle.deltaSets})`
                  : ''}
              </div>
            ) : (
              <div className="text-xs af-muted-text mt-0.5">
                Completa una sesión para calcular
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl af-subsurface px-3 py-2 flex items-start gap-2">
        <Lightbulb className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
        <p className="text-xs af-primary-text leading-snug">{summary.tip}</p>
      </div>

      {/* Numeric totals */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 tabular-nums">
        <div className="rounded-xl af-subsurface p-2.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold af-muted-text">
            <Dumbbell className="w-3.5 h-3.5 text-rose-400" />
            Sesiones
          </div>
          <div className="text-base font-black af-primary-text mt-0.5">
            {summary.workoutsCount}
          </div>
        </div>

        <div className="rounded-xl af-subsurface p-2.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold af-muted-text">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            Volumen
          </div>
          <div className="text-base font-black af-primary-text mt-0.5">
            {summary.totalVolume.toLocaleString('es-ES')} kg
          </div>
          {summary.volumeDelta !== null && (
            <div
              className={`text-[10px] font-bold ${
                summary.volumeDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {summary.volumeDelta >= 0 ? '+' : ''}
              {summary.volumeDelta.toLocaleString('es-ES')} kg vs prev.
            </div>
          )}
        </div>

        <div className="rounded-xl af-subsurface p-2.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold af-muted-text">
            <Layers className="w-3.5 h-3.5 text-rose-400" />
            Series / Tiempo
          </div>
          <div className="text-base font-black af-primary-text mt-0.5">
            {summary.totalSets}
          </div>
          <div className="text-[10px] af-muted-text inline-flex items-center gap-1">
            <Timer className="w-3 h-3" />
            {summary.totalDurationMs > 0 ? formatDuration(summary.totalDurationMs) : '0m'}
          </div>
        </div>

        <div className="rounded-xl af-subsurface p-2.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold af-muted-text">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            XP & Pasos
          </div>
          <div className="text-base font-black text-amber-400 mt-0.5">
            +{summary.totalXp} XP
          </div>
          <div className="text-[10px] af-muted-text inline-flex items-center gap-1">
            <Footprints className="w-3 h-3 text-rose-400" />
            {summary.totalSteps.toLocaleString('es-ES')}
          </div>
        </div>
      </div>

      {summary.topMuscles.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs af-muted-text tabular-nums">
          <span className="font-semibold af-primary-text">Músculos:</span>
          {summary.topMuscles.map((m, idx) => (
            <span key={m.muscle} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <span className="opacity-40" aria-hidden="true">
                  ·
                </span>
              )}
              <span>
                {m.muscle}{' '}
                <strong className="af-primary-text">({m.sets})</strong>
              </span>
            </span>
          ))}
        </div>
      )}

      {summary.sessions.length === 0 ? (
        <div className="rounded-xl af-subsurface px-4 py-4 text-center">
          <p className="text-xs font-semibold af-muted-text">
            Sin entrenamientos registrados entre {summary.rangeLabel}.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-[220px] overflow-y-auto pr-1">
          {summary.sessions.map((s, idx) => (
            <div
              key={`${s.date}_${idx}`}
              className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl af-subsurface"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold af-primary-text truncate">
                  {s.name}
                </div>
                <div className="text-[10.5px] af-muted-text tabular-nums">
                  {s.dayLabel} · {s.sets} series ·{' '}
                  {s.volume.toLocaleString('es-ES')} kg ·{' '}
                  {formatDuration(s.durationMs)}
                </div>
              </div>
              <span className="text-[11px] font-bold text-amber-400 whitespace-nowrap shrink-0 tabular-nums">
                +{s.xp} XP
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

interface WeeklySundaySummaryCardProps {
  user: UserProfile;
}

export function WeeklySundaySummaryCard({ user }: WeeklySundaySummaryCardProps) {
  const [selectedOffset, setSelectedOffset] = useState<0 | -1>(0);
  const currentWeek = useMemo(() => buildWeeklySummaryData(user, 0), [user]);
  const lastWeek = useMemo(() => buildWeeklySummaryData(user, -1), [user]);
  const activeSummary = selectedOffset === 0 ? currentWeek : lastWeek;

  return (
    <section className="af-card rounded-2xl p-4 flex flex-col gap-3.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-8 h-8 rounded-lg af-subsurface flex items-center justify-center text-amber-400 shrink-0">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold af-primary-text truncate">
              Resumen semanal
            </h3>
            <p className="text-[11px] af-muted-text tabular-nums">
              {activeSummary.rangeLabel}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-0.5 rounded-xl af-subsurface self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setSelectedOffset(0)}
            className={`min-h-[30px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
              selectedOffset === 0 ? 'af-active-seg' : 'af-muted-text'
            }`}
          >
            Esta semana
          </button>
          <button
            type="button"
            onClick={() => setSelectedOffset(-1)}
            className={`min-h-[30px] px-3 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors ${
              selectedOffset === -1 ? 'af-active-seg' : 'af-muted-text'
            }`}
          >
            Semana pasada
          </button>
        </div>
      </div>

      <WeeklySundaySummaryBody summary={activeSummary} />
    </section>
  );
}

interface WeeklySundaySummaryModalProps {
  open: boolean;
  user: UserProfile;
  onClose: () => void;
}

export function WeeklySundaySummaryModal({
  open,
  user,
  onClose,
}: WeeklySundaySummaryModalProps) {
  const defaultOffset: 0 | -1 = new Date().getDay() === 1 ? -1 : 0;
  const [selectedOffset, setSelectedOffset] = useState<0 | -1>(defaultOffset);
  const currentWeek = useMemo(() => buildWeeklySummaryData(user, 0), [user]);
  const lastWeek = useMemo(() => buildWeeklySummaryData(user, -1), [user]);
  const summary = selectedOffset === 0 ? currentWeek : lastWeek;

  return (
    <Modal
      open={open}
      title="Resumen semanal"
      onClose={onClose}
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 -mt-1">
        <p className="text-xs af-muted-text tabular-nums">
          Balance completo ({summary.rangeLabel}).
        </p>
        <div className="inline-flex items-center gap-1 p-0.5 rounded-xl af-subsurface shrink-0">
          <button
            type="button"
            onClick={() => setSelectedOffset(0)}
            className={`min-h-[28px] px-2.5 rounded-lg text-[10.5px] font-bold ${
              selectedOffset === 0 ? 'af-active-seg' : 'af-muted-text'
            }`}
          >
            Esta semana
          </button>
          <button
            type="button"
            onClick={() => setSelectedOffset(-1)}
            className={`min-h-[28px] px-2.5 rounded-lg text-[10.5px] font-bold ${
              selectedOffset === -1 ? 'af-active-seg' : 'af-muted-text'
            }`}
          >
            Semana pasada
          </button>
        </div>
      </div>

      <WeeklySundaySummaryBody summary={summary} />

      <button
        type="button"
        onClick={onClose}
        className="af-crimson-btn min-h-[42px] w-full rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
      >
        <Check className="w-4 h-4" />
        Cerrar resumen
      </button>
    </Modal>
  );
}
