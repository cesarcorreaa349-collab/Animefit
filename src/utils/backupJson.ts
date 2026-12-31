import type { ActiveWorkout, UserProfile } from '../types/animefit';
import {
  loadEquipmentLoadouts,
  type LoadoutSlotId,
  type SavedEquipmentLoadout,
} from './appEnhancements';
import { getBilboStorageKey, sanitizeBilboState, type BilboState } from './bilboMethod';
import {
  getDailyMissionsStorageKey,
  type DailyMissionsState,
} from './dailyMissions';
import { loadFeaturedBadgeId } from './trainingAchievements';
import {
  loadCustomExerciseGoals,
  loadOneRmGoals,
  type CustomExerciseGoal,
} from './exerciseGoals';
import {
  loadVisualPreferences,
  type VisualPreferences,
} from './visualPreferences';
import {
  loadBarWeightsByExercise,
  loadFavoriteRoutineIds,
  loadMachineSetupsByExercise,
} from './gymPreferences';
import { safeWarn } from './safeLog';

export interface AnimeFitUserBackupPayload {
  format: 'animefit_backup_v1';
  exportedAt: string;
  username: string;
  user: UserProfile;
  activeWorkout?: ActiveWorkout | null;
  bilbo?: BilboState | null;
  dailyMissions?: DailyMissionsState | null;
  visualPrefs?: VisualPreferences | null;
  equipmentLoadouts?: Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>> | null;
  featuredBadgeId?: string | null;
  oneRmGoals?: Record<string, number> | null;
  customExerciseGoals?: CustomExerciseGoal[] | null;
  barWeightsByEx?: Record<string, number> | null;
  machineSetupsByEx?: Record<string, string> | null;
  favoriteRoutineIds?: string[] | null;
  rivalsList?: string[] | null;
  weeklyGoal?: { targetSessions: number; targetVolumeKg: number; claimedWeekKey: string } | null;
  roomSkillSlot?: string | null;
  botDailyReward?: { lastWinDate: string; streak: number } | null;
}

export function buildUserBackupJson(
  user: UserProfile,
  activeWorkout: ActiveWorkout | null
): string {
  let bilbo: BilboState | null = null;
  let dailyMissions: DailyMissionsState | null = null;
  let visualPrefs: VisualPreferences | null = null;
  let equipmentLoadouts: Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>> | null =
    null;
  let featuredBadgeId: string | null = null;
  let oneRmGoals: Record<string, number> | null = null;
  let customExerciseGoals: CustomExerciseGoal[] | null = null;
  let barWeightsByEx: Record<string, number> | null = null;
  let machineSetupsByEx: Record<string, string> | null = null;
  let favoriteRoutineIds: string[] | null = null;
  let rivalsList: string[] | null = null;
  let weeklyGoal: { targetSessions: number; targetVolumeKg: number; claimedWeekKey: string } | null = null;
  let roomSkillSlot: string | null = null;
  let botDailyReward: { lastWinDate: string; streak: number } | null = null;

  if (typeof window !== 'undefined') {
    try {
      const rawBilbo = window.localStorage.getItem(getBilboStorageKey(user.username));
      if (rawBilbo) bilbo = sanitizeBilboState(JSON.parse(rawBilbo));
    } catch (err) {
      safeWarn('backup.bilbo', err);
      bilbo = null;
    }
    try {
      const rawDm = window.localStorage.getItem(getDailyMissionsStorageKey(user.username));
      if (rawDm) dailyMissions = JSON.parse(rawDm) as DailyMissionsState;
    } catch (err) {
      safeWarn('backup.dailyMissions', err);
      dailyMissions = null;
    }
    try {
      visualPrefs = loadVisualPreferences();
    } catch (err) {
      safeWarn('backup.visualPrefs', err);
      visualPrefs = null;
    }
    try {
      equipmentLoadouts = loadEquipmentLoadouts(user.username);
    } catch (err) {
      safeWarn('backup.equipmentLoadouts', err);
      equipmentLoadouts = null;
    }
    try {
      featuredBadgeId = loadFeaturedBadgeId(user.username);
    } catch (err) {
      safeWarn('backup.featuredBadgeId', err);
      featuredBadgeId = null;
    }
    try {
      oneRmGoals = loadOneRmGoals(user.username);
    } catch (err) {
      safeWarn('backup.oneRmGoals', err);
      oneRmGoals = null;
    }
    try {
      customExerciseGoals = loadCustomExerciseGoals(user.username);
    } catch (err) {
      safeWarn('backup.customExerciseGoals', err);
      customExerciseGoals = null;
    }
    try {
      barWeightsByEx = loadBarWeightsByExercise(user.username);
    } catch (err) {
      safeWarn('backup.barWeightsByEx', err);
      barWeightsByEx = null;
    }
    try {
      machineSetupsByEx = loadMachineSetupsByExercise(user.username);
    } catch (err) {
      safeWarn('backup.machineSetupsByEx', err);
      machineSetupsByEx = null;
    }
    try {
      favoriteRoutineIds = loadFavoriteRoutineIds(user.username);
    } catch (err) {
      safeWarn('backup.favoriteRoutineIds', err);
      favoriteRoutineIds = null;
    }
    try {
      const rawRivals = window.localStorage.getItem(`animefit_rivals_v1_${user.username}`);
      if (rawRivals) {
        const parsedRivals = JSON.parse(rawRivals);
        if (Array.isArray(parsedRivals)) {
          rivalsList = parsedRivals.filter((x): x is string => typeof x === 'string');
        }
      }
    } catch (err) {
      safeWarn('backup.rivalsList', err);
      rivalsList = null;
    }
    try {
      const rawWeekly = window.localStorage.getItem(`animefit_weekly_goal_v1_${user.username}`);
      if (rawWeekly) {
        const p = JSON.parse(rawWeekly);
        if (p && typeof p === 'object') {
          weeklyGoal = {
            targetSessions: Math.max(1, Math.min(14, Number(p.targetSessions) || 4)),
            targetVolumeKg: Math.max(1000, Math.min(200000, Number(p.targetVolumeKg) || 10000)),
            claimedWeekKey: typeof p.claimedWeekKey === 'string' ? p.claimedWeekKey : '',
          };
        }
      }
    } catch (err) {
      safeWarn('backup.weeklyGoal', err);
      weeklyGoal = null;
    }
    try {
      const rawSkill = window.localStorage.getItem(`animefit_room_skill_${user.username}`);
      if (rawSkill && typeof rawSkill === 'string') roomSkillSlot = rawSkill;
    } catch (err) {
      safeWarn('backup.roomSkillSlot', err);
      roomSkillSlot = null;
    }
    try {
      const rawBot = window.localStorage.getItem(`animefit_bot_daily_reward_v1_${user.username}`);
      if (rawBot) {
        const p = JSON.parse(rawBot);
        if (p && typeof p === 'object') {
          botDailyReward = {
            lastWinDate: typeof p.lastWinDate === 'string' ? p.lastWinDate : '',
            streak: Math.max(0, Number(p.streak || 0)),
          };
        }
      }
    } catch (err) {
      safeWarn('backup.botDailyReward', err);
      botDailyReward = null;
    }
  }

  const payload: AnimeFitUserBackupPayload = {
    format: 'animefit_backup_v1',
    exportedAt: new Date().toISOString(),
    username: user.username,
    user,
    activeWorkout,
    bilbo,
    dailyMissions,
    visualPrefs,
    equipmentLoadouts,
    featuredBadgeId,
    oneRmGoals,
    customExerciseGoals,
    barWeightsByEx,
    machineSetupsByEx,
    favoriteRoutineIds,
    rivalsList,
    weeklyGoal,
    roomSkillSlot,
    botDailyReward,
  };
  return JSON.stringify(payload, null, 2);
}

export function validateUserBackupJson(
  rawText: string
):
  | { ok: true; payload: AnimeFitUserBackupPayload }
  | { ok: false; error: string } {
  if (!rawText || typeof rawText !== 'string' || rawText.trim().length === 0) {
    return { ok: false, error: 'El archivo o texto JSON está vacío.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'JSON inválido o malformado. No se modificó ningún dato.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {
      ok: false,
      error: 'Estructura de respaldo inválida. No se modificó ningún dato.',
    };
  }

  const obj = parsed as Partial<AnimeFitUserBackupPayload>;
  if (obj.format !== 'animefit_backup_v1') {
    return {
      ok: false,
      error: 'Formato de respaldo no reconocido (se esperaba animefit_backup_v1).',
    };
  }

  const u = obj.user as Partial<UserProfile> | undefined;
  if (
    !u ||
    typeof u !== 'object' ||
    typeof u.username !== 'string' ||
    u.username.trim().length < 2 ||
    typeof u.charId !== 'string' ||
    !u.charId.trim() ||
    typeof u.xp !== 'number' ||
    !Number.isFinite(u.xp) ||
    u.xp < 0 ||
    !Array.isArray(u.routines) ||
    !Array.isArray(u.history)
  ) {
    return {
      ok: false,
      error: 'Faltan campos esenciales del perfil en el respaldo. Tus datos actuales siguen intactos.',
    };
  }

  if (u.prs !== undefined && (typeof u.prs !== 'object' || Array.isArray(u.prs) || u.prs === null)) {
    return { ok: false, error: 'Datos de récords (prs) corruptos en el respaldo.' };
  }

  if (
    obj.activeWorkout !== undefined &&
    obj.activeWorkout !== null &&
    (typeof obj.activeWorkout !== 'object' ||
      !Array.isArray((obj.activeWorkout as ActiveWorkout).exercises))
  ) {
    return {
      ok: false,
      error: 'Entrenamiento activo corrupto en el respaldo. No se aplicaron cambios.',
    };
  }

  if (
    obj.barWeightsByEx !== undefined &&
    obj.barWeightsByEx !== null &&
    (typeof obj.barWeightsByEx !== 'object' || Array.isArray(obj.barWeightsByEx))
  ) {
    obj.barWeightsByEx = null;
  }
  if (
    obj.machineSetupsByEx !== undefined &&
    obj.machineSetupsByEx !== null &&
    (typeof obj.machineSetupsByEx !== 'object' || Array.isArray(obj.machineSetupsByEx))
  ) {
    obj.machineSetupsByEx = null;
  }
  if (
    obj.favoriteRoutineIds !== undefined &&
    obj.favoriteRoutineIds !== null &&
    !Array.isArray(obj.favoriteRoutineIds)
  ) {
    obj.favoriteRoutineIds = null;
  }
  if (
    obj.rivalsList !== undefined &&
    obj.rivalsList !== null &&
    !Array.isArray(obj.rivalsList)
  ) {
    obj.rivalsList = null;
  }
  if (
    obj.weeklyGoal !== undefined &&
    obj.weeklyGoal !== null &&
    (typeof obj.weeklyGoal !== 'object' || Array.isArray(obj.weeklyGoal))
  ) {
    obj.weeklyGoal = null;
  }
  if (
    obj.roomSkillSlot !== undefined &&
    obj.roomSkillSlot !== null &&
    typeof obj.roomSkillSlot !== 'string'
  ) {
    obj.roomSkillSlot = null;
  }
  if (
    obj.botDailyReward !== undefined &&
    obj.botDailyReward !== null &&
    (typeof obj.botDailyReward !== 'object' || Array.isArray(obj.botDailyReward))
  ) {
    obj.botDailyReward = null;
  }

  return { ok: true, payload: obj as AnimeFitUserBackupPayload };
}
