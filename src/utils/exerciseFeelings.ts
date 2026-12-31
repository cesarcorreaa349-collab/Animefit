export type ExerciseFeelingKey = 'ligera' | 'justa' | 'pesada' | 'pr';

export interface ExerciseFeelingMeta {
  key: ExerciseFeelingKey;
  label: string;
  shortLabel: string;
  activeClass: string;
  idleTextClass: string;
  badgeTextClass: string;
}

export const EXERCISE_FEELING_ORDER: ExerciseFeelingKey[] = [
  'ligera',
  'justa',
  'pesada',
  'pr',
];

export const EXERCISE_FEELING_META: Record<ExerciseFeelingKey, ExerciseFeelingMeta> = {
  ligera: {
    key: 'ligera',
    label: 'Ligera',
    shortLabel: 'Ligera',
    activeClass: 'bg-sky-500/20 border-sky-400/70 text-sky-200',
    idleTextClass: 'text-sky-400',
    badgeTextClass: 'text-sky-400',
  },
  justa: {
    key: 'justa',
    label: 'Justa',
    shortLabel: 'Justa',
    activeClass: 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200',
    idleTextClass: 'text-emerald-400',
    badgeTextClass: 'text-emerald-400',
  },
  pesada: {
    key: 'pesada',
    label: 'Pesada',
    shortLabel: 'Pesada',
    activeClass: 'bg-orange-500/20 border-orange-400/70 text-orange-200',
    idleTextClass: 'text-orange-400',
    badgeTextClass: 'text-orange-400',
  },
  pr: {
    key: 'pr',
    label: 'PR roto',
    shortLabel: 'PR',
    activeClass: 'bg-amber-400/25 border-amber-300/80 text-amber-100',
    idleTextClass: 'text-amber-400',
    badgeTextClass: 'text-amber-400',
  },
};

export interface ExerciseFeelingRecord {
  feeling: ExerciseFeelingKey;
  dateIso: string;
}

export interface ExerciseFeelingsStore {
  lastByExId: Record<string, ExerciseFeelingRecord>;
  sessionByKey: Record<string, ExerciseFeelingKey>;
}

function getStorageKey(username: string): string {
  return `animefit_ex_feelings_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadExerciseFeelings(username: string): ExerciseFeelingsStore {
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) return { lastByExId: {}, sessionByKey: {} };
    const parsed = JSON.parse(raw);
    return {
      lastByExId:
        parsed && typeof parsed.lastByExId === 'object' && parsed.lastByExId
          ? (parsed.lastByExId as Record<string, ExerciseFeelingRecord>)
          : {},
      sessionByKey:
        parsed && typeof parsed.sessionByKey === 'object' && parsed.sessionByKey
          ? (parsed.sessionByKey as Record<string, ExerciseFeelingKey>)
          : {},
    };
  } catch {
    return { lastByExId: {}, sessionByKey: {} };
  }
}

export function saveExerciseFeelings(
  username: string,
  store: ExerciseFeelingsStore
): void {
  try {
    // Keep sessionByKey bounded to avoid unbounded growth
    const sessionKeys = Object.keys(store.sessionByKey);
    const trimmedSession: Record<string, ExerciseFeelingKey> = {};
    const keepFrom = Math.max(0, sessionKeys.length - 120);
    for (let i = keepFrom; i < sessionKeys.length; i++) {
      const k = sessionKeys[i];
      trimmedSession[k] = store.sessionByKey[k];
    }
    window.localStorage.setItem(
      getStorageKey(username),
      JSON.stringify({
        lastByExId: store.lastByExId,
        sessionByKey: trimmedSession,
      })
    );
  } catch {
    // ignore storage errors
  }
}
