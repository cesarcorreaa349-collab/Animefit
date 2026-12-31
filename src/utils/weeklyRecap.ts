import type { ExerciseMuscle, UserProfile } from '../types/animefit';
import { calculateEstimated1RM, getExerciseById } from './animefit';
import { formatLocalDateKey } from '../components/WeeklySundaySummary';

export interface WeeklyRecapBestPr {
  exerciseName: string;
  weight: number;
  reps: number;
  est1Rm: number;
  dateLabel: string;
}

export interface WeeklyRecapMuscleGrowth {
  muscle: ExerciseMuscle;
  currentSets: number;
  prevSets: number;
  deltaSets: number;
  currentVolume: number;
  prevVolume: number;
}

export interface MondayWeeklyRecapData {
  weekKey: string;
  rangeLabel: string;
  sessionsCount: number;
  prevSessionsCount: number;
  totalVolume: number;
  prevTotalVolume: number;
  totalSets: number;
  bestPr: WeeklyRecapBestPr | null;
  topGrowthMuscle: WeeklyRecapMuscleGrowth | null;
  tip: string;
}

function getMondayStart(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diffToMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getSeenStorageKey(username: string, weekKey: string): string {
  return `animefit_monday_recap_seen_v1_${(username || 'guest').toLowerCase()}_${weekKey}`;
}

export function hasSeenMondayRecap(username: string, weekKey: string): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(getSeenStorageKey(username, weekKey)) === '1';
  } catch {
    return true;
  }
}

export function markMondayRecapSeen(username: string, weekKey: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getSeenStorageKey(username, weekKey), '1');
  } catch {
    // ignore storage errors
  }
}

function formatDayMonthShort(d: Date): string {
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

export function buildMondayWeeklyRecap(
  user: UserProfile,
  now = new Date()
): MondayWeeklyRecapData {
  const currentMonday = getMondayStart(now);
  const weekKey = formatLocalDateKey(currentMonday);

  // If today is Monday, review the completed week (last Mon–Sun) vs the week before.
  // On other days, still offer a helpful rolling last-7-days snapshot when opened manually.
  const isMonday = now.getDay() === 1;
  let startMs: number;
  let endMs: number;
  let prevStartMs: number;
  let prevEndMs: number;
  let rangeLabel: string;

  if (isMonday) {
    const lastMon = new Date(currentMonday);
    lastMon.setDate(lastMon.getDate() - 7);
    lastMon.setHours(0, 0, 0, 0);
    const lastSun = new Date(currentMonday);
    lastSun.setMilliseconds(-1);
    const prevMon = new Date(lastMon);
    prevMon.setDate(prevMon.getDate() - 7);
    const prevSun = new Date(lastMon);
    prevSun.setMilliseconds(-1);
    startMs = lastMon.getTime();
    endMs = lastSun.getTime();
    prevStartMs = prevMon.getTime();
    prevEndMs = prevSun.getTime();
    rangeLabel = `${formatDayMonthShort(lastMon)} – ${formatDayMonthShort(lastSun)}`;
  } else {
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    const start = new Date(end);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    const prevEnd = new Date(start);
    prevEnd.setMilliseconds(-1);
    const prevStart = new Date(start);
    prevStart.setDate(prevStart.getDate() - 7);
    prevStart.setHours(0, 0, 0, 0);
    startMs = start.getTime();
    endMs = end.getTime();
    prevStartMs = prevStart.getTime();
    prevEndMs = prevEnd.getTime();
    rangeLabel = `${formatDayMonthShort(start)} – ${formatDayMonthShort(end)}`;
  }

  const history = user.history || [];
  const currentEntries = history.filter((h) => {
    const t = new Date(h.date).getTime();
    return Number.isFinite(t) && t >= startMs && t <= endMs;
  });
  const prevEntries = history.filter((h) => {
    const t = new Date(h.date).getTime();
    return Number.isFinite(t) && t >= prevStartMs && t <= prevEndMs;
  });

  const totalVolume = currentEntries.reduce(
    (acc, h) => acc + (Number.isFinite(h.volume) ? Math.max(0, Math.round(h.volume)) : 0),
    0
  );
  const prevTotalVolume = prevEntries.reduce(
    (acc, h) => acc + (Number.isFinite(h.volume) ? Math.max(0, Math.round(h.volume)) : 0),
    0
  );
  const totalSets = currentEntries.reduce(
    (acc, h) => acc + (Number.isFinite(h.sets) ? Math.max(0, Math.round(h.sets)) : 0),
    0
  );

  // Best PR in period (prefer flagged PR sets, else highest estimated 1RM set)
  let bestFlagged: WeeklyRecapBestPr | null = null;
  let bestAny: WeeklyRecapBestPr | null = null;
  const muscleCurr = new Map<ExerciseMuscle, { sets: number; volume: number }>();
  const musclePrev = new Map<ExerciseMuscle, { sets: number; volume: number }>();

  for (const entry of currentEntries) {
    const d = new Date(entry.date);
    const dateLabel = d.toLocaleDateString('es-ES', {
      weekday: 'short',
      day: 'numeric',
    });
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const exName = exItem.exName || def?.name || 'Ejercicio';
      const muscle = def?.muscle;
      for (const s of exItem.sets || []) {
        if (!s.done) continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (muscle && muscle !== 'Cardio') {
          const prev = muscleCurr.get(muscle) || { sets: 0, volume: 0 };
          muscleCurr.set(muscle, {
            sets: prev.sets + 1,
            volume: prev.volume + (w > 0 && r > 0 ? w * r : 0),
          });
        }
        if (w > 0 && r > 0 && !def?.isCardio) {
          const est = Math.round(calculateEstimated1RM(w, r) * 10) / 10;
          const candidate: WeeklyRecapBestPr = {
            exerciseName: exName,
            weight: w,
            reps: r,
            est1Rm: est,
            dateLabel,
          };
          if ((s.isPR || s.isOneRmPR) && (!bestFlagged || est > bestFlagged.est1Rm)) {
            bestFlagged = candidate;
          }
          if (!bestAny || est > bestAny.est1Rm) {
            bestAny = candidate;
          }
        }
      }
    }
  }

  for (const entry of prevEntries) {
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const muscle = def?.muscle;
      if (!muscle || muscle === 'Cardio') continue;
      for (const s of exItem.sets || []) {
        if (!s.done) continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        const prev = musclePrev.get(muscle) || { sets: 0, volume: 0 };
        musclePrev.set(muscle, {
          sets: prev.sets + 1,
          volume: prev.volume + (w > 0 && r > 0 ? w * r : 0),
        });
      }
    }
  }

  let topGrowthMuscle: WeeklyRecapMuscleGrowth | null = null;
  for (const [muscle, cur] of muscleCurr.entries()) {
    const prev = musclePrev.get(muscle) || { sets: 0, volume: 0 };
    const deltaSets = cur.sets - prev.sets;
    const candidate: WeeklyRecapMuscleGrowth = {
      muscle,
      currentSets: cur.sets,
      prevSets: prev.sets,
      deltaSets,
      currentVolume: Math.round(cur.volume),
      prevVolume: Math.round(prev.volume),
    };
    if (
      !topGrowthMuscle ||
      candidate.deltaSets > topGrowthMuscle.deltaSets ||
      (candidate.deltaSets === topGrowthMuscle.deltaSets &&
        candidate.currentSets > topGrowthMuscle.currentSets)
    ) {
      topGrowthMuscle = candidate;
    }
  }

  // Actionable, simple tip for next week
  let tip =
    'Asegura al menos 2 sesiones constantes esta semana y apunta a 1 repetición más en tu primer ejercicio.';
  if (currentEntries.length === 0) {
    tip =
      'Empieza con una sesión corta de 30 minutos para retomar impulso sin sobrecargarte.';
  } else if (prevEntries.length > 0 && totalVolume > prevTotalVolume * 1.15) {
    tip =
      'Subiste bastante el volumen. Mantén la técnica limpia y prioriza sueño e hidratación para asimilar el progreso.';
  } else if (prevEntries.length > 0 && totalVolume < prevTotalVolume * 0.8) {
    tip =
      'Esta semana bajaste un poco el ritmo. Sube de forma progresiva con 1 serie extra en tu grupo prioritario.';
  } else if (bestFlagged) {
    tip = `Buen récord en ${bestFlagged.exerciseName}. Consolida esa carga con buena forma antes de dar el siguiente salto.`;
  } else if (topGrowthMuscle && topGrowthMuscle.deltaSets > 0) {
    tip = `${topGrowthMuscle.muscle} lideró el crecimiento (+${topGrowthMuscle.deltaSets} series). Equilibra el resto de grupos en la nueva semana.`;
  } else if (currentEntries.length >= 4) {
    tip =
      'Excelente constancia. Añade +2,5% de peso o 1–2 reps en tus ejercicios básicos donde te sientas cómodo.';
  }

  return {
    weekKey,
    rangeLabel,
    sessionsCount: currentEntries.length,
    prevSessionsCount: prevEntries.length,
    totalVolume,
    prevTotalVolume,
    totalSets,
    bestPr: bestFlagged || bestAny,
    topGrowthMuscle,
    tip,
  };
}
