import type { DojoThemeId } from '../three/arenaScene3D';
import type { VictoryHoldArchetype } from '../three/victoryStunts3D';
import type { UserProfile } from '../types/animefit';
import { computeDailyStreakSummary } from './animefit';

export type VictoryPoseChoiceId =
  | 'auto'
  | 'fist_sky'
  | 'arms_crossed'
  | 'thumbs_up'
  | 'double_flex'
  | 'peace_v'
  | 'open_arms_regal'
  | 'crouch_landing'
  | 'hover_serene';

export interface PvpUnlockMetrics {
  workoutsDone: number;
  bestStreak: number;
  currentStreak: number;
  pvpWins: number;
  botStreak: number;
}

export interface VictoryPoseOption {
  id: VictoryPoseChoiceId;
  holdPose?: VictoryHoldArchetype;
  label: string;
  icon: string;
  unlockLabel: string;
  isUnlocked: (m: PvpUnlockMetrics) => boolean;
}

export interface DojoStageUnlockOption {
  id: DojoThemeId;
  label: string;
  icon: string;
  accent: string;
  unlockLabel: string;
  isUnlocked: (m: PvpUnlockMetrics) => boolean;
}

export const VICTORY_POSE_OPTIONS: VictoryPoseOption[] = [
  {
    id: 'auto',
    label: 'Firma',
    icon: '⭐',
    unlockLabel: 'Por defecto',
    isUnlocked: () => true,
  },
  {
    id: 'fist_sky',
    holdPose: 'fist_sky',
    label: 'Puño al cielo',
    icon: '✊',
    unlockLabel: 'Disponible',
    isUnlocked: () => true,
  },
  {
    id: 'arms_crossed',
    holdPose: 'arms_crossed',
    label: 'Brazos cruz.',
    icon: '🗿',
    unlockLabel: '2 entrenos',
    isUnlocked: (m) => m.workoutsDone >= 2,
  },
  {
    id: 'thumbs_up',
    holdPose: 'thumbs_up',
    label: 'Pulgar arriba',
    icon: '👍',
    unlockLabel: 'Racha 2d o 3 entr.',
    isUnlocked: (m) => m.bestStreak >= 2 || m.workoutsDone >= 3,
  },
  {
    id: 'double_flex',
    holdPose: 'double_flex',
    label: 'Doble bíceps',
    icon: '💪',
    unlockLabel: '5 entrenos',
    isUnlocked: (m) => m.workoutsDone >= 5,
  },
  {
    id: 'peace_v',
    holdPose: 'peace_v',
    label: 'Señal V',
    icon: '✌️',
    unlockLabel: '1 victoria PvP',
    isUnlocked: (m) => m.pvpWins >= 1 || m.botStreak >= 1,
  },
  {
    id: 'open_arms_regal',
    holdPose: 'open_arms_regal',
    label: 'Aura real',
    icon: '👑',
    unlockLabel: 'Racha 4d o 10 entr.',
    isUnlocked: (m) => m.bestStreak >= 4 || m.workoutsDone >= 10,
  },
  {
    id: 'hover_serene',
    holdPose: 'hover_serene',
    label: 'Levitación',
    icon: '🌌',
    unlockLabel: '3 victorias o 15 entr.',
    isUnlocked: (m) => m.pvpWins >= 3 || m.workoutsDone >= 15,
  },
];

export const DOJO_STAGE_UNLOCKS: DojoStageUnlockOption[] = [
  {
    id: 'sunset',
    label: 'Atardecer',
    icon: '🌅',
    accent: '#F97316',
    unlockLabel: 'Disponible',
    isUnlocked: () => true,
  },
  {
    id: 'tournament',
    label: 'Torneo',
    icon: '🏟️',
    accent: '#38BDF8',
    unlockLabel: 'Disponible',
    isUnlocked: () => true,
  },
  {
    id: 'moon',
    label: 'Luna',
    icon: '🌙',
    accent: '#A78BFA',
    unlockLabel: '3 entrenos o racha 2d',
    isUnlocked: (m) => m.workoutsDone >= 3 || m.bestStreak >= 2,
  },
  {
    id: 'volcanic',
    label: 'Volcán',
    icon: '🌋',
    accent: '#F43F5E',
    unlockLabel: '8 entr. o racha 4d',
    isUnlocked: (m) => m.workoutsDone >= 8 || m.bestStreak >= 4 || m.pvpWins >= 2,
  },
];

export interface SavedPvpCosmetics {
  victoryPose: VictoryPoseChoiceId;
  dojoTheme: DojoThemeId;
}

const STORAGE_PREFIX = 'animefit_pvp_cosmetics_v1_';

export function computePvpUnlockMetrics(
  user: UserProfile,
  botStreak = 0
): PvpUnlockMetrics {
  const streak = computeDailyStreakSummary(user);
  const workoutsDone = Math.max(user.workoutsDone || 0, user.history?.length || 0);
  return {
    workoutsDone,
    bestStreak: Math.max(user.dailyStreakBest || 0, streak.bestStreak || 0, streak.currentStreak || 0),
    currentStreak: Math.max(user.dailyStreakCount || 0, streak.currentStreak || 0),
    pvpWins: user.pvpWins || 0,
    botStreak: Math.max(0, botStreak),
  };
}

export function loadSavedPvpCosmetics(username: string): SavedPvpCosmetics {
  if (typeof window === 'undefined') {
    return { victoryPose: 'auto', dojoTheme: 'sunset' };
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${username}`);
    if (!raw) return { victoryPose: 'auto', dojoTheme: 'sunset' };
    const parsed = JSON.parse(raw) as Partial<SavedPvpCosmetics>;
    const validPose = VICTORY_POSE_OPTIONS.some((p) => p.id === parsed.victoryPose)
      ? (parsed.victoryPose as VictoryPoseChoiceId)
      : 'auto';
    const validTheme = DOJO_STAGE_UNLOCKS.some((d) => d.id === parsed.dojoTheme)
      ? (parsed.dojoTheme as DojoThemeId)
      : 'sunset';
    return { victoryPose: validPose, dojoTheme: validTheme };
  } catch {
    return { victoryPose: 'auto', dojoTheme: 'sunset' };
  }
}

export function savePvpCosmetics(username: string, next: SavedPvpCosmetics): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${username}`, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export function resolveVictoryHoldOverride(
  choice: VictoryPoseChoiceId
): VictoryHoldArchetype | undefined {
  if (choice === 'auto') return undefined;
  return VICTORY_POSE_OPTIONS.find((o) => o.id === choice)?.holdPose;
}
