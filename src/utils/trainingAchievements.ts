import type { UserProfile } from '../types/animefit';
import { calculateEstimated1RM, getExerciseById } from './animefit';
import { computeRelativeStrength } from './trainingTools';

export type AchievementTier = 'bronce' | 'plata' | 'oro' | 'mitico';
export type AchievementCategory =
  | 'constancia'
  | 'racha'
  | 'volumen'
  | 'fuerza'
  | 'marcas';

export interface TrainingAchievement {
  id: string;
  title: string;
  desc: string;
  category: AchievementCategory;
  tier: AchievementTier;
  current: number;
  target: number;
  unitLabel: string;
  unlocked: boolean;
  progressPct: number;
}

export interface AchievementStatsSnapshot {
  workoutsDone: number;
  bestStreak: number;
  totalVolumeKg: number;
  effectiveSetsTotal: number;
  totalPrHits: number;
  bestSquatRatio: number;
  bestBenchRatio: number;
  bestDeadliftRatio: number;
}

export function computeAchievementStats(user: UserProfile): AchievementStatsSnapshot {
  const history = user.history || [];
  let totalVolumeKg = 0;
  let effectiveSetsTotal = 0;
  let totalPrHits = 0;
  let bestSquatKg = 0;
  let bestBenchKg = 0;
  let bestDeadliftKg = 0;

  for (const entry of history) {
    totalVolumeKg += Math.max(0, Number(entry.volume) || 0);
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const nameLower = (exItem.exName || def?.name || '').toLowerCase();
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        effectiveSetsTotal += 1;
        if (s.isPR || s.isOneRmPR) totalPrHits += 1;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w > 0 && r > 0 && !def?.isCardio) {
          const est = calculateEstimated1RM(w, r);
          if (
            nameLower.includes('sentadilla') &&
            !nameLower.includes('búlgara') &&
            !nameLower.includes('bulgara')
          ) {
            bestSquatKg = Math.max(bestSquatKg, est);
          } else if (
            nameLower.includes('press banca') ||
            nameLower.includes('press de banca')
          ) {
            bestBenchKg = Math.max(bestBenchKg, est);
          } else if (nameLower.includes('peso muerto')) {
            bestDeadliftKg = Math.max(bestDeadliftKg, est);
          }
        }
      }
    }
  }

  const bw = user.profileSetup?.weightKg || 0;
  const bestSquatRatio =
    computeRelativeStrength(bestSquatKg, bw, 'sentadilla')?.ratio || 0;
  const bestBenchRatio =
    computeRelativeStrength(bestBenchKg, bw, 'press banca')?.ratio || 0;
  const bestDeadliftRatio =
    computeRelativeStrength(bestDeadliftKg, bw, 'peso muerto')?.ratio || 0;

  const workoutsDone = Math.max(Number(user.workoutsDone) || 0, history.length);
  const bestStreak = Math.max(
    Number(user.dailyStreakBest) || 0,
    Number(user.dailyStreakCount) || 0
  );
  const prKeyCount = Object.keys(user.prs || {}).length;

  return {
    workoutsDone,
    bestStreak,
    totalVolumeKg: Math.round(totalVolumeKg),
    effectiveSetsTotal,
    totalPrHits: Math.max(totalPrHits, prKeyCount),
    bestSquatRatio,
    bestBenchRatio,
    bestDeadliftRatio,
  };
}

function makeAchievement(
  def: Omit<TrainingAchievement, 'unlocked' | 'progressPct'>
): TrainingAchievement {
  const safeCurrent = Math.max(0, Number(def.current) || 0);
  const safeTarget = Math.max(0.01, Number(def.target) || 1);
  const unlocked = safeCurrent >= safeTarget;
  const progressPct = Math.min(100, Math.round((safeCurrent / safeTarget) * 100));
  return {
    ...def,
    current: safeCurrent,
    unlocked,
    progressPct,
  };
}

export function evaluateTrainingAchievements(user: UserProfile): TrainingAchievement[] {
  const st = computeAchievementStats(user);
  const tons = Math.round((st.totalVolumeKg / 1000) * 10) / 10;

  return [
    // Constancia
    makeAchievement({
      id: 'w_1',
      title: 'Primer Paso',
      desc: 'Completa tu primera sesión registrada.',
      category: 'constancia',
      tier: 'bronce',
      current: st.workoutsDone,
      target: 1,
      unitLabel: 'sesión',
    }),
    makeAchievement({
      id: 'w_10',
      title: 'Disciplina de Hierro',
      desc: 'Completa 10 entrenamientos.',
      category: 'constancia',
      tier: 'bronce',
      current: st.workoutsDone,
      target: 10,
      unitLabel: 'ses.',
    }),
    makeAchievement({
      id: 'w_25',
      title: 'Constante',
      desc: 'Alcanza 25 entrenamientos completados.',
      category: 'constancia',
      tier: 'plata',
      current: st.workoutsDone,
      target: 25,
      unitLabel: 'ses.',
    }),
    makeAchievement({
      id: 'w_50',
      title: 'Veterano del Gym',
      desc: 'Suma 50 sesiones completadas.',
      category: 'constancia',
      tier: 'oro',
      current: st.workoutsDone,
      target: 50,
      unitLabel: 'ses.',
    }),
    makeAchievement({
      id: 'w_100',
      title: 'Centurión',
      desc: 'Llega a 100 entrenamientos registrados.',
      category: 'constancia',
      tier: 'mitico',
      current: st.workoutsDone,
      target: 100,
      unitLabel: 'ses.',
    }),

    // Racha
    makeAchievement({
      id: 'st_7',
      title: 'Racha de Fuego',
      desc: 'Mantén una racha de 7 días.',
      category: 'racha',
      tier: 'bronce',
      current: st.bestStreak,
      target: 7,
      unitLabel: 'días',
    }),
    makeAchievement({
      id: 'st_14',
      title: 'Imparable',
      desc: 'Sostén una racha de 14 días.',
      category: 'racha',
      tier: 'plata',
      current: st.bestStreak,
      target: 14,
      unitLabel: 'días',
    }),
    makeAchievement({
      id: 'st_30',
      title: 'Hábito de Acero',
      desc: 'Construye una racha de 30 días.',
      category: 'racha',
      tier: 'oro',
      current: st.bestStreak,
      target: 30,
      unitLabel: 'días',
    }),

    // Volumen acumulado (toneladas)
    makeAchievement({
      id: 'vol_10t',
      title: '10 Toneladas',
      desc: 'Levanta 10.000 kg acumulados en total.',
      category: 'volumen',
      tier: 'bronce',
      current: tons,
      target: 10,
      unitLabel: 't',
    }),
    makeAchievement({
      id: 'vol_50t',
      title: '50 Toneladas',
      desc: 'Acumula 50.000 kg movidos.',
      category: 'volumen',
      tier: 'plata',
      current: tons,
      target: 50,
      unitLabel: 't',
    }),
    makeAchievement({
      id: 'vol_100t',
      title: 'Titán de 100t',
      desc: 'Supera las 100 toneladas levantadas.',
      category: 'volumen',
      tier: 'oro',
      current: tons,
      target: 100,
      unitLabel: 't',
    }),
    makeAchievement({
      id: 'vol_250t',
      title: 'Leyenda de Carga',
      desc: 'Alcanza 250 toneladas acumuladas.',
      category: 'volumen',
      tier: 'mitico',
      current: tons,
      target: 250,
      unitLabel: 't',
    }),

    // Marcas & Series
    makeAchievement({
      id: 'pr_5',
      title: 'Rompe Marcas',
      desc: 'Consigue 5 récords personales (PR o 1RM).',
      category: 'marcas',
      tier: 'bronce',
      current: st.totalPrHits,
      target: 5,
      unitLabel: 'PRs',
    }),
    makeAchievement({
      id: 'pr_20',
      title: 'Cazador de PRs',
      desc: 'Registra 20 marcas personales.',
      category: 'marcas',
      tier: 'oro',
      current: st.totalPrHits,
      target: 20,
      unitLabel: 'PRs',
    }),
    makeAchievement({
      id: 'sets_500',
      title: '500 Series Efectivas',
      desc: 'Completa 500 series (sin calentamiento).',
      category: 'marcas',
      tier: 'plata',
      current: st.effectiveSetsTotal,
      target: 500,
      unitLabel: 'series',
    }),

    // Fuerza relativa (x BW)
    makeAchievement({
      id: 'sq_1bw',
      title: 'Sentadilla 1.0x BW',
      desc: 'Alcanza 1.0x tu peso corporal en 1RM estimado.',
      category: 'fuerza',
      tier: 'plata',
      current: st.bestSquatRatio,
      target: 1.0,
      unitLabel: 'x BW',
    }),
    makeAchievement({
      id: 'bp_1bw',
      title: 'Banca 1.0x BW',
      desc: 'Iguala tu peso corporal en 1RM estimado de banca.',
      category: 'fuerza',
      tier: 'oro',
      current: st.bestBenchRatio,
      target: 1.0,
      unitLabel: 'x BW',
    }),
    makeAchievement({
      id: 'dl_15bw',
      title: 'Peso Muerto 1.5x BW',
      desc: 'Supera 1.5x tu peso corporal en 1RM estimado.',
      category: 'fuerza',
      tier: 'oro',
      current: st.bestDeadliftRatio,
      target: 1.5,
      unitLabel: 'x BW',
    }),
  ];
}

// === Isolated Featured Badge Storage ===
function getFeaturedBadgeKey(username: string): string {
  return `animefit_badges_featured_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadFeaturedBadgeId(username: string): string | null {
  try {
    return window.localStorage.getItem(getFeaturedBadgeKey(username)) || null;
  } catch {
    return null;
  }
}

export function saveFeaturedBadgeId(username: string, badgeId: string | null): void {
  try {
    const key = getFeaturedBadgeKey(username);
    if (!badgeId) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, badgeId);
  } catch {
    // ignore storage errors
  }
}

// === Background Rest Alert Preference & Trigger ===
const REST_BG_ALERT_KEY = 'animefit_rest_bg_alert_v1';

export function loadRestBgAlertEnabled(): boolean {
  try {
    return window.localStorage.getItem(REST_BG_ALERT_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveRestBgAlertEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(REST_BG_ALERT_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}

export async function triggerBackgroundRestNotification(
  workoutName?: string
): Promise<void> {
  // Haptic vibration fallback (works on Android Chrome)
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([180, 90, 180]);
    }
  } catch {
    // ignore vibration errors
  }

  // Native notification (if permission granted)
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const title = '⏰ ¡Descanso terminado!';
  const body = workoutName
    ? `Vuelve a "${workoutName}" para la siguiente serie.`
    : 'Listo para tu siguiente serie en ANIMEFIT.';

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          tag: 'animefit-rest-done',
          renotify: true,
        } as NotificationOptions);
        return;
      }
    }
  } catch {
    // fallback to window Notification
  }

  try {
    new Notification(title, { body, tag: 'animefit-rest-done' });
  } catch {
    // ignore notification errors in restricted contexts
  }
}
