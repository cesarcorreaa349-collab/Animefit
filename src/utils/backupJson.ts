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

  if (typeof window !== 'undefined') {
    try {
      const rawBilbo = window.localStorage.getItem(getBilboStorageKey(user.username));
      if (rawBilbo) bilbo = sanitizeBilboState(JSON.parse(rawBilbo));
    } catch {
      bilbo = null;
    }
    try {
      const rawDm = window.localStorage.getItem(getDailyMissionsStorageKey(user.username));
      if (rawDm) dailyMissions = JSON.parse(rawDm) as DailyMissionsState;
    } catch {
      dailyMissions = null;
    }
    try {
      visualPrefs = loadVisualPreferences();
    } catch {
      visualPrefs = null;
    }
    try {
      equipmentLoadouts = loadEquipmentLoadouts(user.username);
    } catch {
      equipmentLoadouts = null;
    }
    try {
      featuredBadgeId = loadFeaturedBadgeId(user.username);
    } catch {
      featuredBadgeId = null;
    }
    try {
      oneRmGoals = loadOneRmGoals(user.username);
    } catch {
      oneRmGoals = null;
    }
    try {
      customExerciseGoals = loadCustomExerciseGoals(user.username);
    } catch {
      customExerciseGoals = null;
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

  return { ok: true, payload: obj as AnimeFitUserBackupPayload };
}
