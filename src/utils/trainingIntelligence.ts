import type {
  DailyWellnessLog,
  ExerciseDef,
  UserProfile,
} from '../types/animefit';
import type { PreviousExerciseHistory } from './animefit';

export type SleepRirSignalLevel = 'green' | 'amber' | 'red' | 'unlogged';

export interface SleepRirReadiness {
  level: SleepRirSignalLevel;
  hoursLogged: number;
  sleepGoal: number;
  recommendedMinHours: number;
  recommendedMaxHours: number;
  recommendedRangeLabel: string;
  badge: string;
  targetRirLabel: string;
  suggestedRirMin: number;
  suggestedRirMax: number;
  avoidRirOne: boolean;
  advice: string;
  color: string;
}

function getLocalDateStr(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function evaluateSleepRirReadiness(
  user: UserProfile,
  logOverride?: Pick<DailyWellnessLog, 'sleepHours' | 'sleepGoal' | 'sleepQuality'>
): SleepRirReadiness {
  const age = Number(user.profileSetup?.age || 0);
  const recommendedMinHours = age > 0 && age < 18 ? 8 : 7;
  const recommendedMaxHours = age > 0 && age < 18 ? 10 : 9;
  const recommendedRangeLabel = `${recommendedMinHours}–${recommendedMaxHours} h`;

  const todayKey = getLocalDateStr();
  const todayStored = user.wellness?.logs?.[todayKey];
  const sleepGoal = Math.max(
    4,
    Math.min(
      14,
      Number(logOverride?.sleepGoal ?? todayStored?.sleepGoal ?? user.wellness?.sleepGoal ?? 8) || 8
    )
  );
  const hoursLogged = Math.max(
    0,
    Math.min(24, Number(logOverride?.sleepHours ?? todayStored?.sleepHours ?? 0) || 0)
  );
  const quality = logOverride?.sleepQuality ?? todayStored?.sleepQuality;

  if (hoursLogged <= 0) {
    return {
      level: 'unlogged',
      hoursLogged: 0,
      sleepGoal,
      recommendedMinHours,
      recommendedMaxHours,
      recommendedRangeLabel,
      badge: 'Sin registro hoy',
      targetRirLabel: '2–3',
      suggestedRirMin: 2,
      suggestedRirMax: 3,
      avoidRirOne: false,
      advice: `Recomendado: ${recommendedRangeLabel} por noche. Registra tus horas manualmente para calibrar tu RIR objetivo.`,
      color: '#94A3B8',
    };
  }

  if (hoursLogged < 6 || (quality === 'mala' && hoursLogged < recommendedMinHours)) {
    return {
      level: 'red',
      hoursLogged,
      sleepGoal,
      recommendedMinHours,
      recommendedMaxHours,
      recommendedRangeLabel,
      badge: 'Poco descanso',
      targetRirLabel: '3–4 (prudente)',
      suggestedRirMin: 3,
      suggestedRirMax: 4,
      avoidRirOne: true,
      advice: `Dormiste ${hoursLogged} h (recomendado ${recommendedRangeLabel}). Evita ir al límite (RIR 0–1): entrena con RIR 3–4 y consolida técnica.`,
      color: '#EF4444',
    };
  }

  if (hoursLogged < recommendedMinHours || quality === 'regular' || quality === 'mala') {
    return {
      level: 'amber',
      hoursLogged,
      sleepGoal,
      recommendedMinHours,
      recommendedMaxHours,
      recommendedRangeLabel,
      badge: 'Descanso justo',
      targetRirLabel: '2–3',
      suggestedRirMin: 2,
      suggestedRirMax: 3,
      avoidRirOne: true,
      advice: `Descanso justo (${hoursLogged} h vs ${recommendedRangeLabel}). Apunta a RIR 2–3 y evita forzar RIR 0–1 en series pesadas.`,
      color: '#F59E0B',
    };
  }

  return {
    level: 'green',
    hoursLogged,
    sleepGoal,
    recommendedMinHours,
    recommendedMaxHours,
    recommendedRangeLabel,
    badge: 'Descanso óptimo',
    targetRirLabel: '1–2',
    suggestedRirMin: 1,
    suggestedRirMax: 2,
    avoidRirOne: false,
    advice: `Buen descanso (${hoursLogged} h · recomendado ${recommendedRangeLabel}). Tienes margen para trabajar en RIR 1–2 si la técnica acompaña.`,
    color: '#22C55E',
  };
}

export type ExerciseLoadProfile =
  | 'cardio'
  | 'bodyweight'
  | 'lower_heavy_compound'
  | 'upper_compound'
  | 'accessory';

export function classifyExerciseLoadProfile(ex: ExerciseDef): ExerciseLoadProfile {
  if (ex.isCardio) return 'cardio';
  if (ex.isBodyweight) return 'bodyweight';

  const n = ex.name.toLowerCase();
  const id = ex.id.toLowerCase();
  const isDumbbell =
    ex.subTag.toLowerCase().includes('manc') ||
    ex.subTag.toLowerCase().includes('kettlebell') ||
    n.includes('mancuerna') ||
    n.includes('kettlebell');

  const isIsolationName =
    n.includes('extensión') ||
    n.includes('extension') ||
    n.includes('femoral') ||
    n.includes('curl') ||
    n.includes('abductor') ||
    n.includes('aductor') ||
    n.includes('gemelo') ||
    n.includes('patada') ||
    n.includes('kickback') ||
    n.includes('vuelos') ||
    n.includes('elevaciones') ||
    n.includes('pájaro') ||
    n.includes('pajaro') ||
    n.includes('face pull') ||
    n.includes('peck deck') ||
    n.includes('contractora') ||
    n.includes('cruce') ||
    n.includes('apertura') ||
    n.includes('francés') ||
    n.includes('frances') ||
    n.includes('copa') ||
    n.includes('encogimiento') ||
    n.includes('crunch') ||
    n.includes('rotación') ||
    n.includes('plancha') ||
    n.includes('subidas');

  if (
    ex.muscle === 'Bíceps' ||
    ex.muscle === 'Tríceps' ||
    ex.muscle === 'Abdomen' ||
    isIsolationName
  ) {
    // Press cerrado de barra/Smith sigue siendo multiarticular de empuje
    if (n.includes('press cerrado') && !isDumbbell) {
      return 'upper_compound';
    }
    return 'accessory';
  }

  if (
    ex.muscle === 'Piernas' ||
    ex.muscle === 'Glúteos' ||
    id.includes('deadlift') ||
    n.includes('peso muerto') ||
    n.includes('buenos días') ||
    n.includes('rack pull')
  ) {
    // Búlgara / zancadas con mancuerna son compuestos de menor salto por mano
    if (isDumbbell && (n.includes('búlgara') || n.includes('zancada') || n.includes('goblet'))) {
      return 'upper_compound';
    }
    return 'lower_heavy_compound';
  }

  return 'upper_compound';
}

function parseRepRange(
  targetReps: string | undefined,
  profile: ExerciseLoadProfile
): { min: number; max: number; inferred: boolean } {
  const clean = (targetReps || '').trim();
  const rangeMatch = /^(\d+)\s*[-–/]\s*(\d+)$/.exec(clean);
  if (rangeMatch) {
    const a = Math.max(1, Number(rangeMatch[1]));
    const b = Math.max(a, Number(rangeMatch[2]));
    return { min: a, max: b, inferred: false };
  }
  const singleMatch = /(\d+)/.exec(clean);
  if (singleMatch) {
    const val = Math.max(1, Number(singleMatch[1]));
    return { min: val, max: val + 2, inferred: false };
  }
  if (profile === 'lower_heavy_compound') return { min: 6, max: 10, inferred: true };
  if (profile === 'upper_compound') return { min: 8, max: 12, inferred: true };
  if (profile === 'bodyweight') return { min: 8, max: 15, inferred: true };
  return { min: 10, max: 15, inferred: true };
}

export interface ProgressiveOverloadSuggestion {
  status: 'increase_weight' | 'add_reps' | 'consolidate' | 'no_data' | 'missing_weight';
  profile: ExerciseLoadProfile;
  badge: string;
  headline: string;
  detail: string;
  suggestedWeight: number | null;
  weightDelta: number;
  suggestedRepsHint: string | null;
  missingRirWarning: boolean;
  lastSummary: string | null;
  lastRecordedWeight: number | null;
  accentColor: string;
}

export function getLastRecordedWeightFromHistory(
  prevHist: PreviousExerciseHistory | null
): number | null {
  if (!prevHist || prevHist.sets.length === 0) return null;
  for (let i = prevHist.sets.length - 1; i >= 0; i -= 1) {
    const raw = prevHist.sets[i].weight;
    if (raw !== '' && raw !== undefined && Number.isFinite(Number(raw))) {
      return Number(raw);
    }
  }
  return prevHist.bestWeight > 0 ? prevHist.bestWeight : null;
}

export function computeProgressiveOverloadSuggestion(params: {
  exercise: ExerciseDef;
  prevHist: PreviousExerciseHistory | null;
  targetReps?: string;
  sleepReadiness: SleepRirReadiness;
  checkInAdjustment?: {
    loadPct: number;
    affectedJointLabel?: string;
    suggestedRirLabel?: string;
    reason: string;
  };
}): ProgressiveOverloadSuggestion {
  const { exercise, prevHist, targetReps, sleepReadiness, checkInAdjustment } = params;
  const profile = classifyExerciseLoadProfile(exercise);
  const repRange = parseRepRange(targetReps, profile);

  if (!prevHist || prevHist.sets.length === 0) {
    return {
      status: 'no_data',
      profile,
      badge: 'Sin historial previo',
      headline: 'Faltan datos previos para sugerir carga',
      detail:
        'Registra hoy tu peso, repeticiones y RIR (0–5) para calcular tu próxima progresión. Sugerencia orientativa y editable.',
      suggestedWeight: null,
      weightDelta: 0,
      suggestedRepsHint: null,
      missingRirWarning: false,
      lastSummary: null,
      lastRecordedWeight: null,
      accentColor: '#94A3B8',
    };
  }

  const sets = prevHist.sets;
  const validWeights = sets
    .map((s) => (s.weight === '' ? NaN : Number(s.weight)))
    .filter((w) => Number.isFinite(w) && w >= 0);
  const positiveWeights = validWeights.filter((w) => w > 0);
  const lastRecordedWeight = getLastRecordedWeightFromHistory(prevHist);
  const workingWeight =
    positiveWeights.length > 0 ? Math.max(...positiveWeights) : 0;

  const repsList = sets
    .map((s) => (s.reps === '' ? NaN : Number(s.reps)))
    .filter((r) => Number.isFinite(r) && r > 0);
  const avgReps =
    repsList.length > 0
      ? Math.round(
          (repsList.reduce((acc, v) => acc + v, 0) / repsList.length) * 10
        ) / 10
      : 0;

  const rirList = sets
    .map((s) =>
      s.rir === undefined || s.rir === '' ? NaN : Number(s.rir)
    )
    .filter((r) => Number.isFinite(r) && r >= 0 && r <= 5);
  const hasRir = rirList.length > 0;
  const avgRir = hasRir
    ? Math.round((rirList.reduce((a, b) => a + b, 0) / rirList.length) * 10) /
      10
    : null;

  const lastSummary = `${
    workingWeight > 0
      ? `${workingWeight}${exercise.isCardio ? ' min' : ' kg'}`
      : exercise.isBodyweight
      ? 'Peso corporal'
      : 'Sin peso'
  }${avgReps > 0 ? ` · ~${avgReps} reps` : ''}${
    avgRir !== null ? ` · RIR ${avgRir}` : ' · sin RIR'
  }`;

  if (profile === 'cardio') {
    const baseMin = workingWeight > 0 ? workingWeight : 15;
    const canPush =
      sleepReadiness.level !== 'red' && (avgRir === null || avgRir >= 2);
    const nextMin = canPush ? baseMin + 2 : baseMin;
    return {
      status: canPush ? 'increase_weight' : 'consolidate',
      profile,
      badge: canPush ? 'Progresión cardio' : 'Consolidar ritmo',
      headline: canPush
        ? `Sugerido: ${nextMin} min (+2 min)`
        : `Mantener ${baseMin} min hoy`,
      detail: canPush
        ? 'Buen margen previo: suma +2 min o un punto suave de resistencia (orientativo y editable).'
        : 'Descanso o esfuerzo previo ajustado: consolida la duración actual (orientativo y editable).',
      suggestedWeight: nextMin,
      weightDelta: nextMin - baseMin,
      suggestedRepsHint: null,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight,
      accentColor: canPush ? '#F43F5E' : '#F59E0B',
    };
  }

  if (exercise.isBodyweight && workingWeight === 0) {
    const lowRir = avgRir !== null && avgRir <= 1;
    if (lowRir || sleepReadiness.level === 'red') {
      const targetR = Math.max(1, Math.round(avgReps) || repRange.min);
      return {
        status: 'consolidate',
        profile,
        badge: 'Consolidar reps',
        headline: `Mantener peso corporal (~${targetR} reps)`,
        detail: lowRir
          ? `RIR previo bajo (${avgRir}): consolida tus repeticiones limpias antes de exigir más (orientativo y editable).`
          : `Poco descanso hoy: consolida ~${targetR} reps con RIR prudente ${sleepReadiness.targetRirLabel} (orientativo y editable).`,
        suggestedWeight: 0,
        weightDelta: 0,
        suggestedRepsHint: `${targetR} reps`,
        missingRirWarning: !hasRir,
        lastSummary,
        lastRecordedWeight: 0,
        accentColor: '#F59E0B',
      };
    }

    if (avgReps >= repRange.max && (avgRir === null || avgRir >= 2)) {
      return {
        status: 'increase_weight',
        profile,
        badge: 'Listo para lastre',
        headline: 'Sugerido: +2.5 kg lastre (o +2 reps)',
        detail:
          'Alcanzaste el tope de repeticiones con margen: puedes probar +2.5 kg de lastre o sumar repeticiones controladas (orientativo y editable).',
        suggestedWeight: 2.5,
        weightDelta: 2.5,
        suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
        missingRirWarning: !hasRir,
        lastSummary,
        lastRecordedWeight: 0,
        accentColor: '#22C55E',
      };
    }

    const nextReps = Math.max(1, Math.round(avgReps) + 1);
    return {
      status: 'add_reps',
      profile,
      badge: 'Subir repeticiones',
      headline: `Sugerido: buscar ${nextReps}–${nextReps + 1} reps`,
      detail:
        'En peso corporal prioriza sumar 1–2 reps limpias antes de añadir lastre (orientativo y editable).',
      suggestedWeight: 0,
      weightDelta: 0,
      suggestedRepsHint: `${nextReps}–${nextReps + 1} reps`,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight: 0,
      accentColor: '#F43F5E',
    };
  }

  if (workingWeight <= 0) {
    return {
      status: 'missing_weight',
      profile,
      badge: 'Falta peso previo',
      headline: 'Sin peso registrado en la última sesión',
      detail:
        'La sesión anterior no guardó kilos. Registra hoy peso, reps y RIR para calcular la sobrecarga progresiva (orientativa y editable).',
      suggestedWeight: null,
      weightDelta: 0,
      suggestedRepsHint: null,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight: null,
      accentColor: '#94A3B8',
    };
  }

  const isDumbbell =
    exercise.subTag.toLowerCase().includes('manc') ||
    exercise.subTag.toLowerCase().includes('kettlebell') ||
    exercise.name.toLowerCase().includes('mancuerna') ||
    exercise.name.toLowerCase().includes('kettlebell');
  const isMachineStack = exercise.type === 'Máquinas Gym';

  if (checkInAdjustment && checkInAdjustment.loadPct < 100) {
    const adjusted = Math.max(
      0.5,
      Math.round(((workingWeight * checkInAdjustment.loadPct) / 100) * 2) / 2
    );
    const delta = Math.round((adjusted - workingWeight) * 2) / 2;
    const isJoint = Boolean(checkInAdjustment.affectedJointLabel);
    return {
      status: 'consolidate',
      profile,
      badge: isJoint
        ? `Cuidar ${checkInAdjustment.affectedJointLabel} (${checkInAdjustment.loadPct}%)`
        : `Ajuste check-in (${checkInAdjustment.loadPct}%)`,
      headline: `Sugerido hoy: ${adjusted} kg${checkInAdjustment.suggestedRirLabel ? ` · RIR ${checkInAdjustment.suggestedRirLabel}` : ''}`,
      detail: checkInAdjustment.reason,
      suggestedWeight: adjusted,
      weightDelta: delta,
      suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#F59E0B',
    };
  }

  const metMinReps = avgReps >= repRange.min;
  const reachedTopReps = avgReps >= repRange.max;
  const lowRir = avgRir !== null && avgRir <= 1;

  // 1. Consolidate if RIR <= 1 or target reps not met
  if (lowRir || !metMinReps) {
    return {
      status: 'consolidate',
      profile,
      badge: 'Consolidar carga',
      headline: `Mantener ${workingWeight} kg`,
      detail: lowRir
        ? `Tu RIR previo fue bajo (RIR ${avgRir}): repite ${workingWeight} kg para consolidar técnica y ganar reserva antes de subir (orientativo y editable).`
        : `Última media de ~${avgReps} reps (objetivo ${repRange.min}–${repRange.max}): mantén ${workingWeight} kg hasta cumplir el rango (orientativo y editable).`,
      suggestedWeight: workingWeight,
      weightDelta: 0,
      suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#F59E0B',
    };
  }

  // 2. Conservative adjustment on poor sleep days (level === 'red')
  if (sleepReadiness.level === 'red' && (avgRir === null || avgRir < 4)) {
    return {
      status: 'consolidate',
      profile,
      badge: 'Ajuste por descanso',
      headline: `Consolidar ${workingWeight} kg (RIR ${sleepReadiness.targetRirLabel})`,
      detail: `Poco sueño hoy (${sleepReadiness.hoursLogged} h): evita subir kilos al límite y mantén ${workingWeight} kg con RIR prudente (orientativo y editable).`,
      suggestedWeight: workingWeight,
      weightDelta: 0,
      suggestedRepsHint: `${Math.round(avgReps)} reps`,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#EF4444',
    };
  }

  // 3. Accessories / isolation: prioritize reps first before adding small weight jumps
  if (profile === 'accessory') {
    const enoughRepsToJump = reachedTopReps || avgReps >= 12;
    const hasMargin = hasRir ? avgRir! >= 2 : avgReps >= repRange.max;
    if (!enoughRepsToJump || !hasMargin) {
      const nextR = Math.min(repRange.max, Math.round(avgReps) + 1);
      return {
        status: 'add_reps',
        profile,
        badge: 'Subir reps primero',
        headline: `Mantener ${workingWeight} kg · buscar ${nextR}–${Math.min(repRange.max + 1, nextR + 1)} reps`,
        detail: !hasRir
          ? `Accesorio sin RIR previo: mantén ${workingWeight} kg, sube 1–2 reps primero y anota tu RIR hoy (orientativo y editable).`
          : `Accesorio: prioriza subir repeticiones con ${workingWeight} kg (RIR ${avgRir}) antes de incrementar kilos (orientativo y editable).`,
        suggestedWeight: workingWeight,
        weightDelta: 0,
        suggestedRepsHint: `${nextR}–${Math.min(repRange.max + 1, nextR + 1)} reps`,
        missingRirWarning: !hasRir,
        lastSummary,
        lastRecordedWeight,
        accentColor: '#F43F5E',
      };
    }

    const smallJump = isDumbbell
      ? workingWeight < 14
        ? 1
        : 2
      : isMachineStack && workingWeight >= 25
      ? 2.5
      : 1;
    const nextWeight = Math.round((workingWeight + smallJump) * 2) / 2;
    return {
      status: 'increase_weight',
      profile,
      badge: `Salto moderado +${smallJump} kg`,
      headline: `Sugerido: ${nextWeight} kg (+${smallJump} kg)`,
      detail: hasRir
        ? `Reps tope cumplidas (~${avgReps}) con RIR ${avgRir}: toca subida moderada de accesorio (orientativo y editable).`
        : `Reps tope cumplidas (~${avgReps}) sin RIR previo: subida moderada orientativa; registra RIR hoy (editable).`,
      suggestedWeight: nextWeight,
      weightDelta: smallJump,
      suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
      missingRirWarning: !hasRir,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#22C55E',
    };
  }

  // 4. Compounds (lower heavy vs upper compound)
  if (!hasRir) {
    // Missing RIR: only suggest conservative jump if top of range was achieved
    if (reachedTopReps) {
      const safeJump = isDumbbell ? (workingWeight < 14 ? 1 : 2) : 2.5;
      const nextWeight = Math.round((workingWeight + safeJump) * 2) / 2;
      return {
        status: 'increase_weight',
        profile,
        badge: `Falta RIR · +${safeJump} kg`,
        headline: `Sugerido: ${nextWeight} kg (+${safeJump} kg)`,
        detail:
          'Cumpliste el rango de reps pero falta RIR previo: salto conservador orientativo. Registra tu RIR hoy (editable).',
        suggestedWeight: nextWeight,
        weightDelta: safeJump,
        suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
        missingRirWarning: true,
        lastSummary,
        lastRecordedWeight,
        accentColor: '#F43F5E',
      };
    }
    const nextR = Math.min(repRange.max, Math.round(avgReps) + 1);
    return {
      status: 'add_reps',
      profile,
      badge: 'Falta RIR previo',
      headline: `Consolidar ${workingWeight} kg · buscar ${nextR} reps`,
      detail:
        'Aún no registraste RIR en este ejercicio: mantén el peso, suma 1 rep y registra RIR hoy para calibrar saltos (orientativo y editable).',
      suggestedWeight: workingWeight,
      weightDelta: 0,
      suggestedRepsHint: `${nextR} reps`,
      missingRirWarning: true,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#F43F5E',
    };
  }

  // Has RIR >= 2 and metMinReps
  if (profile === 'lower_heavy_compound') {
    const bigJumpEligible =
      avgRir! >= 3 &&
      reachedTopReps &&
      workingWeight >= 50 &&
      sleepReadiness.level === 'green';
    const jump = bigJumpEligible ? 5 : 2.5;
    const nextWeight = Math.round((workingWeight + jump) * 2) / 2;
    return {
      status: 'increase_weight',
      profile,
      badge: `Básico +${jump} kg`,
      headline: `Sugerido: ${nextWeight} kg (+${jump} kg)`,
      detail: bigJumpEligible
        ? `Básico con amplio margen (RIR ${avgRir} y ${avgReps} reps cumplidas): salto mayor de +${jump} kg (orientativo y editable).`
        : `Básico cumplido (~${avgReps} reps, RIR ${avgRir}): progreso limpio de +${jump} kg (orientativo y editable).`,
      suggestedWeight: nextWeight,
      weightDelta: jump,
      suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
      missingRirWarning: false,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#22C55E',
    };
  }

  // upper_compound
  if (isDumbbell) {
    if (!reachedTopReps && avgRir! < 3) {
      const nextR = Math.min(repRange.max, Math.round(avgReps) + 1);
      return {
        status: 'add_reps',
        profile,
        badge: 'Subir reps primero',
        headline: `Mantener ${workingWeight} kg · buscar ${nextR} reps`,
        detail: `Con mancuernas y RIR ${avgRir}, consolida +1 rep antes del siguiente par de mancuernas (orientativo y editable).`,
        suggestedWeight: workingWeight,
        weightDelta: 0,
        suggestedRepsHint: `${nextR} reps`,
        missingRirWarning: false,
        lastSummary,
        lastRecordedWeight,
        accentColor: '#F43F5E',
      };
    }
    const dbJump = workingWeight < 14 ? 1 : 2;
    const nextWeight = Math.round((workingWeight + dbJump) * 2) / 2;
    return {
      status: 'increase_weight',
      profile,
      badge: `Salto mancuerna +${dbJump} kg`,
      headline: `Sugerido: ${nextWeight} kg (+${dbJump} kg)`,
      detail: `Margen real confirmado (RIR ${avgRir}, ~${avgReps} reps): sube +${dbJump} kg de forma controlada (orientativo y editable).`,
      suggestedWeight: nextWeight,
      weightDelta: dbJump,
      suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
      missingRirWarning: false,
      lastSummary,
      lastRecordedWeight,
      accentColor: '#22C55E',
    };
  }

  const bigUpperJump =
    avgRir! >= 3.5 &&
    reachedTopReps &&
    workingWeight >= 70 &&
    sleepReadiness.level === 'green';
  const isLightShoulder = exercise.muscle === 'Hombros' && workingWeight < 45;
  const upperJump = bigUpperJump ? 5 : isLightShoulder ? 1 : 2.5;
  const nextWeight = Math.round((workingWeight + upperJump) * 2) / 2;

  return {
    status: 'increase_weight',
    profile,
    badge: `Progresión +${upperJump} kg`,
    headline: `Sugerido: ${nextWeight} kg (+${upperJump} kg)`,
    detail: bigUpperJump
      ? `Básico con gran reserva (RIR ${avgRir} y reps tope): salto de +${upperJump} kg (orientativo y editable).`
      : `Reps cumplidas con RIR ${avgRir}: sube +${upperJump} kg (orientativo y editable).`,
    suggestedWeight: nextWeight,
    weightDelta: upperJump,
    suggestedRepsHint: `${repRange.min}–${repRange.max} reps`,
    missingRirWarning: false,
    lastSummary,
    lastRecordedWeight,
    accentColor: '#22C55E',
  };
}

export interface RampUpSetSuggestion {
  stepNumber: number;
  pct: number;
  weight: number;
  repsLabel: string;
  focusNote: string;
}

/**
 * Identifica únicamente ejercicios principales y multiarticulares aptos para
 * series progresivas de aproximación (ramp up), excluyendo cardio, peso
 * corporal libre, máquinas asistidas (Gravitron) y ejercicios aislados/menores.
 */
export function isMainCompoundRampUpExercise(ex: ExerciseDef): boolean {
  if (ex.isCardio || ex.isBodyweight) return false;

  const n = ex.name.toLowerCase();
  const id = ex.id.toLowerCase();

  // Excluir máquinas con contrapeso asistido (más kg = menor carga real) y acarreos/balísticos
  if (
    id.includes('gravitron') ||
    n.includes('asistid') ||
    n.includes('gravitron') ||
    n.includes('swing') ||
    n.includes('granjero') ||
    n.includes('farmer')
  ) {
    return false;
  }

  // Excepción válida: press cerrado con barra / Smith sí es multiarticular pesado
  if (
    (n.includes('press') && n.includes('cerrado')) ||
    id === 'f_close_bench' ||
    id === 'm_smith_close_bench'
  ) {
    return true;
  }

  // Excluir grupos aislados/accesorios menores (bíceps, tríceps salvo press cerrado, abdomen)
  if (
    ex.muscle === 'Bíceps' ||
    ex.muscle === 'Tríceps' ||
    ex.muscle === 'Abdomen'
  ) {
    return false;
  }

  // Excluir movimientos de aislamiento o accesorios menores
  const isIsolationOrAccessory =
    n.includes('extensión') ||
    n.includes('extension') ||
    n.includes('femoral') ||
    n.includes('curl') ||
    n.includes('abductor') ||
    n.includes('aductor') ||
    n.includes('gemelo') ||
    n.includes('patada') ||
    n.includes('kickback') ||
    n.includes('donkey kick') ||
    n.includes('vuelos') ||
    n.includes('elevaciones') ||
    n.includes('elevación') ||
    n.includes('pájaro') ||
    n.includes('pajaro') ||
    n.includes('deltoides posterior') ||
    n.includes('face pull') ||
    n.includes('peck deck') ||
    n.includes('contractora') ||
    n.includes('cruce') ||
    n.includes('apertura') ||
    n.includes('pullover') ||
    n.includes('remo al mentón') ||
    n.includes('remo al menton') ||
    n.includes('encogimiento') ||
    n.includes('hiperextens') ||
    n.includes('crunch') ||
    n.includes('rotación') ||
    n.includes('plancha') ||
    n.includes('subidas') ||
    n.includes('step-up');

  if (isIsolationOrAccessory) return false;

  return (
    n.includes('press') ||
    n.includes('sentadilla') ||
    n.includes('squat') ||
    n.includes('peso muerto') ||
    n.includes('deadlift') ||
    n.includes('rdl') ||
    n.includes('rack pull') ||
    n.includes('buenos días') ||
    n.includes('buenos dias') ||
    n.includes('good morning') ||
    n.includes('prensa') ||
    n.includes('leg press') ||
    n.includes('hip thrust') ||
    n.includes('puente de glúteos') ||
    n.includes('remo') ||
    n.includes('row') ||
    n.includes('jalón') ||
    n.includes('jalon') ||
    n.includes('pulldown') ||
    n.includes('zancada') ||
    n.includes('estocada') ||
    n.includes('lunge')
  );
}

function roundToGymIncrement(rawWeight: number, increment: number): number {
  if (increment <= 0) return Math.round(rawWeight * 2) / 2;
  const rounded = Math.round(rawWeight / increment) * increment;
  return Math.round(rounded * 100) / 100;
}

/**
 * Calcula exactamente 2 series de aproximación (ramp up) con pesos redondos
 * y prácticos para cargar en el gym (múltiplos de 10 kg desde 30 kg en adelante,
 * múltiplos de 5 kg entre 10 y 29 kg), sin sumar como series efectivas.
 */
export function computeRampUpSets(params: {
  exercise: ExerciseDef;
  workingWeight: number;
}): RampUpSetSuggestion[] {
  const { exercise, workingWeight } = params;
  if (!isMainCompoundRampUpExercise(exercise)) return [];
  if (!Number.isFinite(workingWeight) || workingWeight <= 0) return [];

  const increment = workingWeight >= 30 ? 10 : workingWeight >= 10 ? 5 : 1;
  const maxStep2 = Math.floor((workingWeight * 0.88) / increment) * increment;
  const strictMax =
    workingWeight % increment === 0
      ? workingWeight - increment
      : Math.floor(workingWeight / increment) * increment;

  let w2 = roundToGymIncrement(workingWeight * 0.8, increment);
  if (w2 > maxStep2 && maxStep2 > 0) w2 = maxStep2;
  if (w2 >= workingWeight) w2 = strictMax;

  let w1 = Math.floor((workingWeight * 0.5) / increment) * increment;
  if (w1 < increment) w1 = increment;

  // Asegurar 2 escalones distintos y ascendentes siempre que el peso objetivo lo permita
  if (w2 > 0 && w1 >= w2) {
    if (w2 - increment >= increment) {
      w1 = w2 - increment;
    } else if (w2 + increment <= strictMax) {
      w2 = w2 + increment;
    }
  }

  const steps: RampUpSetSuggestion[] = [];
  if (w1 > 0 && w1 < workingWeight) {
    steps.push({
      stepNumber: 1,
      pct: Math.round((w1 / workingWeight) * 100),
      weight: w1,
      repsLabel: '6–8 reps',
      focusNote: 'Activación y técnica',
    });
  }
  if (w2 > 0 && w2 < workingWeight && w2 > w1) {
    steps.push({
      stepNumber: steps.length + 1,
      pct: Math.round((w2 / workingWeight) * 100),
      weight: w2,
      repsLabel: '2–3 reps',
      focusNote: 'Aproximación previa',
    });
  }

  return steps.slice(0, 2);
}

