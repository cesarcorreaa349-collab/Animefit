import type { ExerciseDef, WorkoutSetType } from '../types/animefit';
import {
  JOINT_META,
  MUSCLE_RELATED_JOINTS,
  type JointId,
} from './trainingTools';
import { classifyExerciseLoadProfile } from './trainingIntelligence';
import { getEquipmentModeLabel, type EquipmentMode } from './equipmentMode';

export type JointSeverity = 'leve' | 'media';
export type CheckInTimeOption = '30' | '45' | '60+';
export type CheckInStressOption = 'tranquilo' | 'normal' | 'saturado';
export type CheckInFuelOption = 'bien' | 'ligero' | 'ayunas';
export type CheckInIntentOption = 'marca' | 'tecnica' | 'suave';

export interface DailyPreWorkoutCheckIn {
  dateKey: string;
  energy: number | null; // 1..5
  sleepHours: number | null;
  joints: JointId[];
  jointSeverity: JointSeverity;
  timeAvailable?: CheckInTimeOption | null;
  stress?: CheckInStressOption | null;
  fuel?: CheckInFuelOption | null;
  equipmentMode?: EquipmentMode | null;
  intent?: CheckInIntentOption | null;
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

export interface PreWorkoutActionSummary {
  headline: string;
  tags: string[];
  fuelTip: string | null;
}

export interface DerivedCheckInIntent {
  intent: CheckInIntentOption;
  reason: string;
  isAuto: boolean;
}

export const CHECKIN_JOINT_OPTIONS: JointId[] = [
  'hombro',
  'codo',
  'muneca',
  'lumbar',
  'cadera',
  'rodilla',
];

export const CHECKIN_TIME_LABELS: Record<CheckInTimeOption, string> = {
  '30': '30 min',
  '45': '45 min',
  '60+': '60+ min',
};

export const CHECKIN_STRESS_LABELS: Record<CheckInStressOption, string> = {
  tranquilo: 'Tranquilo',
  normal: 'Normal',
  saturado: 'Saturado',
};

export const CHECKIN_FUEL_LABELS: Record<CheckInFuelOption, string> = {
  bien: 'Bien',
  ligero: 'Ligero',
  ayunas: 'En ayunas',
};

export const CHECKIN_INTENT_LABELS: Record<CheckInIntentOption, string> = {
  marca: 'Subir marca',
  tecnica: 'Mantener técnica',
  suave: 'Ir suave',
};

function getTodayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getStorageKey(username: string): string {
  return `animefit_pre_checkin_v1_${(username || 'guest').toLowerCase()}`;
}

function parseTimeOption(v: unknown): CheckInTimeOption | null {
  return v === '30' || v === '45' || v === '60+' ? v : null;
}

function parseStressOption(v: unknown): CheckInStressOption | null {
  return v === 'tranquilo' || v === 'normal' || v === 'saturado' ? v : null;
}

function parseFuelOption(v: unknown): CheckInFuelOption | null {
  return v === 'bien' || v === 'ligero' || v === 'ayunas' ? v : null;
}

function parseEquipmentOption(v: unknown): EquipmentMode | null {
  return v === 'normal' || v === 'casa' || v === 'gym_lleno' || v === 'viaje'
    ? v
    : null;
}

function parseIntentOption(v: unknown): CheckInIntentOption | null {
  return v === 'marca' || v === 'tecnica' || v === 'suave' ? v : null;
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
      timeAvailable: parseTimeOption(parsed.timeAvailable),
      stress: parseStressOption(parsed.stress),
      fuel: parseFuelOption(parsed.fuel),
      equipmentMode: parseEquipmentOption(parsed.equipmentMode),
      intent: parseIntentOption(parsed.intent),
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

export function deriveCheckInIntent(
  checkIn: Partial<DailyPreWorkoutCheckIn> | null
): DerivedCheckInIntent {
  const energy = checkIn?.energy ?? null;
  const sleep = checkIn?.sleepHours ?? null;
  const joints = checkIn?.joints || [];
  const severity = checkIn?.jointSeverity || 'leve';
  const time = checkIn?.timeAvailable || null;
  const stress = checkIn?.stress || null;
  const fuel = checkIn?.fuel || null;

  const softReasons: string[] = [];
  if (energy !== null && energy <= 2) softReasons.push(`energía baja (${energy}/5)`);
  if (sleep !== null && sleep < 5.5) softReasons.push(`poco sueño (${sleep}h)`);
  if (stress === 'saturado') softReasons.push('estrés alto');
  if (fuel === 'ayunas') softReasons.push('en ayunas');
  if (joints.length > 0 && severity === 'media') softReasons.push('molestia articular media');

  if (softReasons.length > 0) {
    return {
      intent: 'suave',
      reason: `Por ${softReasons.slice(0, 2).join(' y ')}.`,
      isAuto: true,
    };
  }

  const techReasons: string[] = [];
  if (energy === 3) techReasons.push('energía normal (3/5)');
  if (sleep !== null && sleep < 7) techReasons.push(`sueño justo (${sleep}h)`);
  if (joints.length > 0) techReasons.push('molestia leve');
  if (fuel === 'ligero') techReasons.push('comida ligera');
  if (time === '30') techReasons.push('sesión corta (30 min)');

  if (techReasons.length > 0) {
    return {
      intent: 'tecnica',
      reason: `Por ${techReasons.slice(0, 2).join(' y ')}.`,
      isAuto: true,
    };
  }

  const pushReasons: string[] = [];
  if (energy !== null && energy >= 4) pushReasons.push(`energía ${energy}/5`);
  if (sleep !== null && sleep >= 7) pushReasons.push(`${sleep}h de sueño`);
  if (fuel === 'bien') pushReasons.push('bien comido');
  if (stress === 'tranquilo') pushReasons.push('mente despejada');

  if (pushReasons.length > 0) {
    return {
      intent: 'marca',
      reason: `Por ${pushReasons.slice(0, 2).join(' y ')} sin molestias.`,
      isAuto: true,
    };
  }

  return {
    intent: 'tecnica',
    reason: 'Punto de partida equilibrado según tus respuestas.',
    isAuto: true,
  };
}

export function buildPreWorkoutActionSummary(
  checkIn: Partial<DailyPreWorkoutCheckIn> | null
): PreWorkoutActionSummary {
  const energy = checkIn?.energy ?? null;
  const sleep = checkIn?.sleepHours ?? null;
  const joints = checkIn?.joints || [];
  const severity = checkIn?.jointSeverity || 'leve';
  const time = checkIn?.timeAvailable || null;
  const stress = checkIn?.stress || null;
  const fuel = checkIn?.fuel || null;
  const equipment = checkIn?.equipmentMode || null;
  const intent = checkIn?.intent ?? deriveCheckInIntent(checkIn).intent;

  const isLowRecovery =
    (energy !== null && energy <= 2) ||
    (sleep !== null && sleep <= 5.5) ||
    stress === 'saturado';

  // Primary focus phrase
  let focus = 'Día normal';
  let rir = 'RIR 1–2';
  const volumeHints: string[] = [];

  if (intent === 'suave' || (isLowRecovery && intent !== 'marca')) {
    focus = 'Día suave';
    rir = 'RIR 3';
    volumeHints.push('−1 serie en básicos');
  } else if (intent === 'tecnica') {
    focus = 'Día para técnica';
    rir = 'RIR 2';
    if (isLowRecovery) volumeHints.push('−1 serie en básicos');
  } else if (intent === 'marca' && !isLowRecovery && joints.length === 0) {
    focus = 'Día para buscar marca';
    rir = 'RIR 0–1';
  } else if (intent === 'marca') {
    focus = 'Buscar marca con control';
    rir = 'RIR 1–2';
  } else if (joints.length > 0) {
    focus = 'Día de cuidado articular';
    rir = severity === 'media' ? 'RIR 3–4' : 'RIR 2–3';
  }

  if (time === '30') {
    volumeHints.push('superseries / descansos cortos');
  } else if (time === '45') {
    volumeHints.push('prioriza tus 3–4 básicos');
  }

  if (joints.length > 0) {
    const pct = severity === 'media' ? '85%' : '90%';
    volumeHints.push(`carga ${pct} en zona sensible`);
  }

  const headlineParts = [focus, ...volumeHints, rir];
  const tags: string[] = [];
  if (time) tags.push(CHECKIN_TIME_LABELS[time]);
  if (stress) tags.push(`Ánimo ${CHECKIN_STRESS_LABELS[stress].toLowerCase()}`);
  if (equipment && equipment !== 'normal') {
    tags.push(getEquipmentModeLabel(equipment));
  }
  if (fuel) tags.push(CHECKIN_FUEL_LABELS[fuel]);

  let fuelTip: string | null = null;
  if (fuel === 'ayunas') {
    fuelTip = 'En ayunas: bebe un vaso de agua con una pizca de sal y evita llegar al fallo en las primeras series.';
  } else if (fuel === 'ligero') {
    fuelTip = 'Comida ligera: mantén hidratación constante entre series para sostener la energía.';
  } else if (stress === 'saturado') {
    fuelTip = 'Día cargado: usa las primeras series para soltar tensión; no te exijas un récord hoy.';
  }

  return {
    headline: headlineParts.join(' · '),
    tags,
    fuelTip,
  };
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
  const effectiveIntent = checkIn
    ? checkIn.intent ?? deriveCheckInIntent(checkIn).intent
    : null;

  const parts: string[] = [];
  if (energy !== null) parts.push(`Energía ${energy}/5`);
  if (sleep !== null) parts.push(`${sleep}h`);
  if (checkIn?.timeAvailable) parts.push(CHECKIN_TIME_LABELS[checkIn.timeAvailable]);
  if (effectiveIntent) parts.push(CHECKIN_INTENT_LABELS[effectiveIntent]);
  if (checkIn?.equipmentMode && checkIn.equipmentMode !== 'normal') {
    parts.push(getEquipmentModeLabel(checkIn.equipmentMode));
  }
  if (joints.length > 0) {
    parts.push(
      `Cuidar ${joints.map((j) => JOINT_META[j]?.label || j).join(', ')}`
    );
  }
  return parts.length > 0 ? parts.join(' · ') : 'Toca para calibrar tu sesión (10s)';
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

  const effectiveIntent = checkIn.intent ?? deriveCheckInIntent(checkIn).intent;
  if (lowEnergy || effectiveIntent === 'suave') {
    return {
      loadPct: 90,
      energyLevel: checkIn.energy,
      suggestedRirLabel: '3–4',
      reason:
        effectiveIntent === 'suave' && !lowEnergy
          ? 'Enfoque suave hoy: sugerimos -10% de carga y técnica controlada.'
          : `Energía baja hoy (${checkIn.energy}/5): sugerimos -10% de carga y evitar llegar al fallo.`,
    };
  }

  if (checkIn.stress === 'saturado') {
    return {
      loadPct: 95,
      energyLevel: checkIn.energy,
      suggestedRirLabel: '2–3',
      reason: 'Día de estrés alto: prioriza control y deja 2–3 reps en recámara.',
    };
  }

  return undefined;
}

export function computeAdaptiveRestPlan(params: {
  exercise: ExerciseDef;
  manualBaseSec?: number;
  preferredCompoundSec?: number;
  preferredIsolationSec?: number;
  energyDeltaSec: number;
  energyLabel?: string;
  setType?: WorkoutSetType;
  setRir?: number | '' | null;
  hasJointAlert?: boolean;
}): AdaptiveRestPlan {
  const {
    exercise,
    manualBaseSec,
    preferredCompoundSec,
    preferredIsolationSec,
    energyDeltaSec,
    energyLabel,
    setType = 'effective',
    setRir,
    hasJointAlert = false,
  } = params;

  const profile = classifyExerciseLoadProfile(exercise);
  const isCompoundProfile =
    profile === 'lower_heavy_compound' || profile === 'upper_compound';
  const isIsolationProfile = profile === 'accessory';
  const autoBase =
    profile === 'cardio'
      ? 60
      : profile === 'lower_heavy_compound'
        ? preferredCompoundSec || 150
        : profile === 'upper_compound'
          ? preferredCompoundSec || 120
          : profile === 'bodyweight'
            ? 90
            : preferredIsolationSec || 75;
  const profileName =
    profile === 'cardio'
      ? 'Cardio'
      : profile === 'lower_heavy_compound'
        ? preferredCompoundSec
          ? 'Base compuestos'
          : 'Compuesto pesado'
        : profile === 'upper_compound'
          ? preferredCompoundSec
            ? 'Base compuestos'
            : 'Compuesto'
          : profile === 'bodyweight'
            ? 'Peso corporal'
            : preferredIsolationSec
              ? 'Base aislamiento'
              : 'Accesorio';
  void isCompoundProfile;
  void isIsolationProfile;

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

export type CheckInReadinessMode = 'push_pr' | 'maintain' | 'hold_back';

export interface CheckInPrReadiness {
  mode: CheckInReadinessMode;
  badgeLabel: string;
  reason: string;
  textClass: string;
  bannerClass: string;
  canRaiseLoad: boolean;
}

/**
 * Evaluates ALL pre-workout check-in answers (energy, sleep, stress, fuel, time, intent, joints)
 * plus optional active deload status to decide whether to raise load / go for a PR today.
 */
export function evaluateCheckInPrReadiness(params: {
  checkIn: DailyPreWorkoutCheckIn | null;
  energyFallback?: number | null;
  sleepFallback?: number | null;
  deloadActive?: boolean;
  exerciseJointAffected?: boolean;
  affectedJointLabel?: string;
}): CheckInPrReadiness {
  const {
    checkIn,
    energyFallback,
    sleepFallback,
    deloadActive = false,
    exerciseJointAffected = false,
    affectedJointLabel,
  } = params;

  const energy =
    checkIn?.energy ??
    (energyFallback && energyFallback > 0 ? energyFallback : null);
  const sleep =
    checkIn?.sleepHours ??
    (sleepFallback && sleepFallback > 0 ? sleepFallback : null);
  const stress = checkIn?.stress ?? null;
  const fuel = checkIn?.fuel ?? null;
  const time = checkIn?.timeAvailable ?? null;
  const intent =
    checkIn?.intent ??
    (checkIn || energy !== null || sleep !== null
      ? deriveCheckInIntent({
          ...checkIn,
          energy,
          sleepHours: sleep,
        }).intent
      : null);
  const joints = checkIn?.joints || [];
  const severity = checkIn?.jointSeverity || 'leve';

  const holdReasons: string[] = [];
  const maintainReasons: string[] = [];

  if (deloadActive) holdReasons.push('descarga guiada activa');
  if (intent === 'suave') holdReasons.push('enfoque suave hoy');
  if (energy !== null && energy <= 2) holdReasons.push(`energía baja (${energy}/5)`);
  if (sleep !== null && sleep < 5.5) holdReasons.push(`poco sueño (${sleep}h)`);
  if (stress === 'saturado') holdReasons.push('estrés alto');
  if (fuel === 'ayunas') holdReasons.push('en ayunas');
  if (exerciseJointAffected && severity === 'media') {
    holdReasons.push(`molestia media en ${affectedJointLabel || 'zona activa'}`);
  } else if (!exerciseJointAffected && joints.length > 0 && severity === 'media') {
    holdReasons.push('molestia articular media');
  }

  if (holdReasons.length > 0) {
    return {
      mode: 'hold_back',
      badgeLabel: 'Mejor no subir hoy',
      reason: `Por tu check-in (${holdReasons.slice(0, 2).join(', ')}), conviene mantener o bajar carga hoy.`,
      textClass: 'text-orange-400',
      bannerClass: 'bg-orange-500/12 border-orange-500/45 text-orange-100',
      canRaiseLoad: false,
    };
  }

  if (intent === 'tecnica') maintainReasons.push('enfoque en técnica');
  if (energy === 3) maintainReasons.push('energía normal (3/5)');
  if (sleep !== null && sleep < 6.5) maintainReasons.push(`sueño justo (${sleep}h)`);
  if (fuel === 'ligero') maintainReasons.push('comida ligera');
  if (time === '30') maintainReasons.push('sesión corta (30 min)');
  if (exerciseJointAffected && severity === 'leve') {
    maintainReasons.push(`cuidar ${affectedJointLabel || 'zona sensible'}`);
  } else if (!exerciseJointAffected && joints.length > 0 && severity === 'leve') {
    maintainReasons.push('molestia leve');
  }

  if (maintainReasons.length > 0) {
    return {
      mode: 'maintain',
      badgeLabel: 'Mantener carga hoy',
      reason: `Por tu check-in (${maintainReasons.slice(0, 2).join(', ')}), consolida peso y técnica antes de subir.`,
      textClass: 'text-sky-400',
      bannerClass: 'bg-sky-500/10 border-sky-400/40 text-sky-100',
      canRaiseLoad: false,
    };
  }

  // No hold/maintain signals — check if we have positive readiness evidence
  const strongSignals: string[] = [];
  if (energy !== null && energy >= 4) strongSignals.push(`energía ${energy}/5`);
  if (sleep !== null && sleep >= 7) strongSignals.push(`${sleep}h sueño`);
  if (intent === 'marca') strongSignals.push('meta subir marca');
  if (fuel === 'bien') strongSignals.push('bien comido');
  if (stress === 'tranquilo') strongSignals.push('tranquilo');

  if (strongSignals.length >= 1) {
    return {
      mode: 'push_pr',
      badgeLabel: 'Apto para PR / subir carga',
      reason: `Buenas señales hoy (${strongSignals.slice(0, 2).join(', ')}) sin molestias: puedes buscar récord con buena técnica.`,
      textClass: 'text-emerald-400',
      bannerClass: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-100',
      canRaiseLoad: true,
    };
  }

  return {
    mode: 'maintain',
    badgeLabel: 'Completa check-in para evaluar PR',
    reason: 'Responde energía y sueño en el check-in para recomendarte si subir carga o consolidar.',
    textClass: 'text-amber-300',
    bannerClass: 'bg-amber-500/10 border-amber-400/35 text-amber-100',
    canRaiseLoad: true,
  };
}

