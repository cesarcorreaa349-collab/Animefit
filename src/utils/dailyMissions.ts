import { toLocalDateKey } from './animefit';

export interface DailyMissionEntry {
  id: 'dm_workout' | 'dm_salas_waves' | 'dm_boss_or_pr';
  icon: string;
  title: string;
  desc: string;
  progress: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardSecondary: number;
  rewardCoins: number;
  rewardXp: number;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMissionEntry[];
}

export function getDailyMissionsStorageKey(username: string): string {
  const safeUser = (username || 'default').trim().toLowerCase();
  return `animefit_daily_missions_v1_${safeUser}`;
}

export function buildDefaultDailyMissions(
  dateKey = toLocalDateKey(new Date()) || ''
): DailyMissionsState {
  return {
    dateKey,
    missions: [
      {
        id: 'dm_workout',
        icon: '🏋️',
        title: 'Completa 1 entrenamiento hoy',
        desc: 'Termina cualquier rutina o sesión libre.',
        progress: 0,
        target: 1,
        completed: false,
        claimed: false,
        rewardSecondary: 12,
        rewardCoins: 35,
        rewardXp: 25,
      },
      {
        id: 'dm_salas_waves',
        icon: '🌀',
        title: 'Supera 5 salas en Modo Salas',
        desc: 'Despeja oleadas acumuladas durante el día.',
        progress: 0,
        target: 5,
        completed: false,
        claimed: false,
        rewardSecondary: 14,
        rewardCoins: 45,
        rewardXp: 20,
      },
      {
        id: 'dm_boss_or_pr',
        icon: '👑',
        title: 'Vence 1 jefe o supera 1 PR',
        desc: 'Derrota un jefe de Salas o rompe una marca personal.',
        progress: 0,
        target: 1,
        completed: false,
        claimed: false,
        rewardSecondary: 18,
        rewardCoins: 50,
        rewardXp: 35,
      },
    ],
  };
}

export function loadDailyMissionsState(
  username: string,
  now: Date = new Date()
): DailyMissionsState {
  const todayKey = toLocalDateKey(now) || '';
  const fresh = buildDefaultDailyMissions(todayKey);
  if (typeof window === 'undefined' || !username) return fresh;

  try {
    const raw = window.localStorage.getItem(getDailyMissionsStorageKey(username));
    if (!raw) {
      saveDailyMissionsState(username, fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<DailyMissionsState> | null;
    if (!parsed || parsed.dateKey !== todayKey || !Array.isArray(parsed.missions)) {
      saveDailyMissionsState(username, fresh);
      return fresh;
    }

    const byId = new Map<string, Partial<DailyMissionEntry>>();
    for (const m of parsed.missions) {
      if (m && typeof m.id === 'string') byId.set(m.id, m);
    }

    const normalized: DailyMissionsState = {
      dateKey: todayKey,
      missions: fresh.missions.map((tpl) => {
        const stored = byId.get(tpl.id);
        if (!stored) return tpl;
        const progress = Math.max(
          0,
          Math.min(tpl.target, Math.floor(Number(stored.progress || 0)))
        );
        const completed = Boolean(stored.completed) || progress >= tpl.target;
        const claimed = Boolean(stored.claimed) && completed;
        return {
          ...tpl,
          progress,
          completed,
          claimed,
        };
      }),
    };
    return normalized;
  } catch {
    return fresh;
  }
}

export function saveDailyMissionsState(
  username: string,
  state: DailyMissionsState
): void {
  if (typeof window === 'undefined' || !username) return;
  try {
    window.localStorage.setItem(
      getDailyMissionsStorageKey(username),
      JSON.stringify(state)
    );
  } catch {
    // ignore storage quota errors
  }
}

export function progressDailyMissions(
  username: string,
  delta: {
    workouts?: number;
    salasWaves?: number;
    bossesOrPrs?: number;
  },
  now: Date = new Date()
): {
  state: DailyMissionsState;
  newlyCompleted: DailyMissionEntry[];
  totalRewardSecondary: number;
  totalRewardCoins: number;
  totalRewardXp: number;
} {
  const current = loadDailyMissionsState(username, now);
  const newlyCompleted: DailyMissionEntry[] = [];
  let totalRewardSecondary = 0;
  let totalRewardCoins = 0;
  let totalRewardXp = 0;

  const nextMissions = current.missions.map((m) => {
    let inc = 0;
    if (m.id === 'dm_workout' && delta.workouts) inc = Math.max(0, Math.floor(delta.workouts));
    if (m.id === 'dm_salas_waves' && delta.salasWaves) {
      inc = Math.max(0, Math.floor(delta.salasWaves));
    }
    if (m.id === 'dm_boss_or_pr' && delta.bossesOrPrs) {
      inc = Math.max(0, Math.floor(delta.bossesOrPrs));
    }
    if (inc <= 0 || m.claimed) return m;

    const nextProgress = Math.min(m.target, m.progress + inc);
    const nowCompleted = nextProgress >= m.target;
    const updated: DailyMissionEntry = {
      ...m,
      progress: nextProgress,
      completed: nowCompleted,
      claimed: nowCompleted ? true : m.claimed,
    };
    if (nowCompleted && !m.claimed) {
      newlyCompleted.push(updated);
      totalRewardSecondary += updated.rewardSecondary;
      totalRewardCoins += updated.rewardCoins;
      totalRewardXp += updated.rewardXp;
    }
    return updated;
  });

  const nextState: DailyMissionsState = {
    dateKey: current.dateKey,
    missions: nextMissions,
  };
  saveDailyMissionsState(username, nextState);

  return {
    state: nextState,
    newlyCompleted,
    totalRewardSecondary,
    totalRewardCoins,
    totalRewardXp,
  };
}
