import type { ExerciseDef, WorkoutSetType } from '../types/animefit';
import {
  JOINT_META,
  MUSCLE_RELATED_JOINTS,
  type JointId,
} from './trainingTools';
import { classifyExerciseLoadProfile } from './trainingIntelligence';

export type JointSeverity = 'leve' | 'media';

export interface DailyPreWorkoutCheckIn {
  dateKey: string;
  energy: number | null; // 1..5
  sleepHours: number | null;
  joints: JointId[];
  jointSeverity: JointSeverity;
  updatedAt: number;
}

export interface CheckInExerciseAdjustment {
  loadPct: number; // e.g., 100 (normal), 90 (-10%), 85 (-15%)
  energyLevel: number | null;
  affectedJointLabel?: string;
  jointSeverity?: JointSeverity;
  suggestedRirLabel?: string;
  reason: string;
}

export interface AdaptiveRestPlan {
  seconds: number;
  baseSeconds: number;
  reasonLabel: string;
}

export const CHECKIN_JOINT_OPTIONS: JointId[] = [
  'hombro',
  'codo',
  'muneca',
  'lumbar',
  'cadera',
  'rodilla',
];

function getTodayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getStorageKey(username: string): string {
  return `animefit_pre_checkin_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadTodayPreWorkoutCheckIn(
  username: string,
  dateKey = getTodayKey()
): DailyPreWorkoutCheckIn | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyPreWorkoutCheckIn>;
    if (parsed.dateKey !== dateKey) return null;
    const validJoints = Array.isArray(parsed.joints)
      ? parsed.joints.filter((j): j is JointId => CHECKIN_JOINT_OPTIONS.includes(j as JointId))
      : [];
    return {
      dateKey,
      energy:
        typeof parsed.energy === 'number' && parsed.energy >= 1 && parsed.energy <= 5
          ? Math.round(parsed.energy)
          : null,
      sleepHours:
        typeof parsed.sleepHours === 'number' && parsed.sleepHours > 0 && parsed.sleepHours <= 24
          ? parsed.sleepHours
          : null,
      joints: validJoints,
      jointSeverity: parsed.jointSeverity === 'media' ? 'media' : 'leve',
      updatedAt: Number(parsed.updatedAt) || Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveTodayPreWorkoutCheckIn(
  username: string,
  checkIn: DailyPreWorkoutCheckIn
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(username), JSON.stringify(checkIn));
  } catch {
    // ignore storage errors
  }
}

export function buildCheckInSummaryLine(
  checkIn: DailyPreWorkoutCheckIn | null,
  fallbackEnergy?: number,
  fallbackSleepHours?: number
): string {
  const energy = checkIn?.energy ?? (fallbackEnergy && fallbackEnergy > 0 ? fallbackEnergy : null);
  const sleep =
    checkIn?.sleepHours ??
    (fallbackSleepHours && fallbackSleepHours > 0 ? fallbackSleepHours : null);
  const joints = checkIn?.joints || [];

  const parts: string[] = [];
  if (energy !== null) parts.push(`Energía ${energy}/5`);
  if (sleep !== null) parts.push(`${sleep}h sueño`);
  if (joints.length > 0) {
    parts.push(
      `Cuidar ${joints.map((j) => JOINT_META[j]?.label || j).join(', ')}`
    );
  } else if (checkIn) {
    parts.push('Sin molestias');
  }
  return parts.length > 0 ? parts.join(' · ') : 'Toca para calibrar carga y descanso (10s)';
}

export function evaluateCheckInAdjustmentForExercise(
  checkIn: DailyPreWorkoutCheckIn | null,
  exercise: ExerciseDef
): CheckInExerciseAdjustment | undefined {
  if (!checkIn || exercise.isCardio) return undefined;

  const relatedJoints = MUSCLE_RELATED_JOINTS[exercise.muscle] || [];
  const matchedJoint = checkIn.joints.find((j) => relatedJoints.includes(j));
  const lowEnergy = checkIn.energy !== null && checkIn.energy <= 2;

  if (matchedJoint) {
    const label = JOINT_META[matchedJoint]?.label || matchedJoint;
    const isMedia = checkIn.jointSeverity === 'media';
    const loadPct = isMedia ? 85 : 90;
    return {
      loadPct,
      energyLevel: checkIn.energy,
      affectedJointLabel: label,
      jointSeverity: checkIn.jointSeverity,
      suggestedRirLabel: isMedia ? '3–4' : '2–3',
      reason: `Molestia ${isMedia ? 'media' : 'leve'} en ${label}: sugerimos ${loadPct}% de carga y rango controlado (editable).`,
    };
  }

  if (lowEnergy) {
    return {
      loadPct: 90,
      energyLevel: checkIn.energy,
      suggestedRirLabel: '3–4',
      reason: `Energía baja hoy (${checkIn.energy}/5): sugerimos -10% de carga y evitar llegar al fallo.`,
    };
  }

  return undefined;
}

export function computeAdaptiveRestPlan(params: {
  exercise: ExerciseDef;
  manualBaseSec?: number;
  energyDeltaSec: number;
  energyLabel?: string;
  setType?: WorkoutSetType;
  setRir?: number | '' | null;
  hasJointAlert?: boolean;
}): AdaptiveRestPlan {
  const {
    exercise,
    manualBaseSec,
    energyDeltaSec,
    energyLabel,
    setType = 'effective',
    setRir,
    hasJointAlert = false,
  } = params;

  const profile = classifyExerciseLoadProfile(exercise);
  const autoBase =
    profile === 'cardio'
      ? 60
      : profile === 'lower_heavy_compound'
        ? 150
        : profile === 'upper_compound'
          ? 120
          : profile === 'bodyweight'
            ? 90
            : 75;
  const profileName =
    profile === 'cardio'
      ? 'Cardio'
      : profile === 'lower_heavy_compound'
        ? 'Compuesto pesado'
        : profile === 'upper_compound'
          ? 'Compuesto'
          : profile === 'bodyweight'
            ? 'Peso corporal'
            : 'Accesorio';

  const baseSeconds = manualBaseSec && manualBaseSec > 0 ? manualBaseSec : autoBase;

  if (setType === 'warmup') {
    return {
      seconds: Math.min(60, baseSeconds),
      baseSeconds,
      reasonLabel: 'Calentamiento · descanso breve',
    };
  }

  const parsedRir =
    setRir === '' || setRir === undefined || setRir === null ? null : Number(setRir);
  const hasValidRir = parsedRir !== null && Number.isFinite(parsedRir) && parsedRir >= 0;
  const isCompound = profile === 'lower_heavy_compound' || profile === 'upper_compound';

  let effortDelta = 0;
  let effortLabel = '';
  if (setType === 'failure' || (hasValidRir && parsedRir === 0)) {
    effortDelta = isCompound ? 45 : 30;
    effortLabel = setType === 'failure' ? `Al fallo (+${effortDelta}s)` : `RIR 0 (+${effortDelta}s)`;
  } else if (setType === 'drop' || setType === 'rest_pause') {
    effortDelta = 25;
    effortLabel = setType === 'drop' ? 'Drop set (+25s)' : 'Rest-Pause (+25s)';
  } else if (hasValidRir && parsedRir === 1) {
    effortDelta = isCompound ? 20 : 15;
    effortLabel = `RIR 1 (+${effortDelta}s)`;
  } else if (hasValidRir && parsedRir >= 3) {
    effortDelta = -15;
    effortLabel = `RIR ${parsedRir} (-15s)`;
  }

  const jointDelta = hasJointAlert ? 15 : 0;
  const totalSec = Math.max(
    45,
    Math.min(240, baseSeconds + effortDelta + energyDeltaSec + jointDelta)
  );

  const parts = [`${profileName} ${baseSeconds}s`];
  if (effortLabel) parts.push(effortLabel);
  if (energyDeltaSec !== 0 && energyLabel && energyLabel !== 'Estándar') {
    parts.push(energyLabel);
  }
  if (hasJointAlert) parts.push('Cuidado articular (+15s)');

  return {
    seconds: totalSec,
    baseSeconds,
    reasonLabel: parts.join(' · '),
  };
}
