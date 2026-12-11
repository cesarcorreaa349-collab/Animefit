import type {
  ActiveWorkoutExercise,
  ExerciseSessionComparison,
  PvpLocalHistoryEntry,
  PvpMatchState,
  UserProfile,
  WorkoutCompletionFeedback,
  WorkoutHistoryEntry,
  WorkoutSensationKey,
} from '../types/animefit';
import { computeDailyStreakSummary, getExerciseById } from './animefit';

const ROTATING_RECOVERY_TIPS = [
  'Bebe 400–600 ml de agua y añade una fuente de proteína antes de que pasen 2 horas.',
  'Mantén una bajada controlada (2 segundos) en la próxima sesión para fijar la técnica sin fatiga extra.',
  'Asegura 7–8 horas de descanso nocturno hoy: ahí es donde consolidas fuerza y masa muscular.',
  'Dedica 4 minutos a movilidad suave en hombros o cadera para llegar más suelto al siguiente entrenamiento.',
  'Si cerraste las últimas series muy justo, repite carga la próxima vez buscando 1 repetición más con técnica limpia.',
  'Prioriza respirar profundo entre series y respetar 90–150 segundos de pausa en los levantamientos principales.',
];

function getBestMetricFromSets(
  sets: Array<{ weight?: number | string; reps?: number | string; done?: boolean }>,
  isCardio: boolean,
  isBodyweight: boolean
): { bestScore: number; bestReps: number; label: string } {
  let bestWeight = 0;
  let bestReps = 0;
  let bestScore = 0;

  for (const s of sets) {
    if (s.done === false) continue;
    const w = Math.max(0, Number(s.weight) || 0);
    const r = Math.max(0, Number(s.reps) || 0);
    const score = isCardio ? w : isBodyweight && w === 0 ? r : w * (r > 0 ? 1 + r / 40 : 1);
    if (score >= bestScore) {
      bestScore = score;
      bestWeight = w;
      bestReps = r;
    }
  }

  if (isCardio) {
    return {
      bestScore: bestWeight,
      bestReps,
      label: bestWeight > 0 ? `${bestWeight} min` : 'Cardio',
    };
  }
  if (bestWeight > 0 && bestReps > 0) {
    return { bestScore: bestWeight, bestReps, label: `${bestWeight} kg × ${bestReps}` };
  }
  if (bestReps > 0) {
    return { bestScore: bestReps, bestReps, label: `${bestReps} reps` };
  }
  return { bestScore: 0, bestReps: 0, label: `${sets.length} series` };
}

export function buildSessionExerciseComparisons(
  exercises: ActiveWorkoutExercise[],
  history: WorkoutHistoryEntry[],
  user: UserProfile
): ExerciseSessionComparison[] {
  const results: ExerciseSessionComparison[] = [];
  const reversedHistory = [...(history || [])].reverse();

  for (const item of exercises) {
    const doneSets = item.sets.filter((s) => s.done);
    if (doneSets.length === 0) continue;

    const exDef = getExerciseById(item.exId, user);
    const isCardio = Boolean(exDef?.isCardio);
    const isBodyweight = Boolean(exDef?.isBodyweight);
    const exName = item.exName || exDef?.name || 'Ejercicio';

    const curr = getBestMetricFromSets(doneSets, isCardio, isBodyweight);

    let prevMatch: {
      bestScore: number;
      bestReps: number;
      label: string;
    } | null = null;

    for (const h of reversedHistory) {
      const found = (h.exercises || []).find(
        (he) =>
          he.exId === item.exId ||
          (he.exName && he.exName.toLowerCase() === exName.toLowerCase())
      );
      if (found && Array.isArray(found.sets) && found.sets.length > 0) {
        const donePrev = found.sets.filter((s) => s.done !== false);
        if (donePrev.length > 0) {
          prevMatch = getBestMetricFromSets(donePrev, isCardio, isBodyweight);
          break;
        }
      }
    }

    if (!prevMatch) {
      results.push({
        exId: item.exId,
        exName,
        prevLabel: null,
        currLabel: curr.label,
        deltaLabel: '1.ª marca guardada',
        improved: true,
      });
      continue;
    }

    const diffScore = Math.round((curr.bestScore - prevMatch.bestScore) * 10) / 10;
    const diffReps = curr.bestReps - prevMatch.bestReps;
    const unit = isCardio ? 'min' : isBodyweight && curr.label.includes('reps') ? 'reps' : 'kg';

    let deltaLabel = 'Misma marca';
    let improved = false;

    if (diffScore > 0.25) {
      deltaLabel = `+${diffScore} ${unit}`;
      improved = true;
    } else if (diffScore === 0 && diffReps > 0) {
      deltaLabel = `+${diffReps} reps`;
      improved = true;
    } else if (diffScore < -0.25) {
      deltaLabel = `${diffScore} ${unit}`;
    }

    results.push({
      exId: item.exId,
      exName,
      prevLabel: prevMatch.label,
      currLabel: curr.label,
      deltaLabel,
      improved,
    });
  }

  return results.slice(0, 4);
}

export function buildEnrichedCompletionFeedback(params: {
  user: UserProfile;
  exercises: ActiveWorkoutExercise[];
  completedSets: number;
  roundedVolume: number;
  durationMin: number;
  surpassedExerciseCount: number;
  oneRmRecordCount: number;
  heavySetsCount: number;
  highRepSetsCount: number;
  cardioSets: number;
  strengthSets: number;
  topMuscle: string;
  isCircuit: boolean;
  prevAvgVolume: number;
  streakCount: number;
}): WorkoutCompletionFeedback {
  const {
    user,
    exercises,
    completedSets,
    roundedVolume,
    durationMin,
    surpassedExerciseCount,
    oneRmRecordCount,
    heavySetsCount,
    highRepSetsCount,
    cardioSets,
    strengthSets,
    topMuscle,
    isCircuit,
    prevAvgVolume,
    streakCount,
  } = params;

  const exerciseComparisons = buildSessionExerciseComparisons(
    exercises,
    user.history || [],
    user
  );

  const doneExNames = exercises
    .filter((ex) => ex.sets.some((s) => s.done))
    .map((ex) => ex.exName || getExerciseById(ex.exId, user)?.name || '')
    .filter(Boolean);

  const primaryExName = doneExNames[0] || topMuscle || 'tu rutina';
  const improvedCount = exerciseComparisons.filter(
    (c) => c.improved && c.prevLabel !== null
  ).length;

  let focusTag = 'Sesión sólida';
  let summaryLine = `Completaste ${completedSets} series (${roundedVolume.toLocaleString('es-ES')} kg)${
    topMuscle ? ` con foco en ${topMuscle}` : ''
  }.`;
  let practicalTip =
    ROTATING_RECOVERY_TIPS[
      ((user.workoutsDone || 0) + completedSets) % ROTATING_RECOVERY_TIPS.length
    ];

  if (surpassedExerciseCount > 0 || oneRmRecordCount > 0) {
    focusTag = 'Récord personal';
    summaryLine = `Superaste ${
      surpassedExerciseCount > 0
        ? `${surpassedExerciseCount} PR${surpassedExerciseCount > 1 ? 's' : ''}`
        : `${oneRmRecordCount} 1RM`
    } en ${completedSets} series${topMuscle ? ` (${topMuscle})` : ''}.`;
    practicalTip =
      heavySetsCount >= 3
        ? 'Tras cargas máximas, descansa 48 h el mismo grupo muscular y consolida técnica antes de volver a subir peso.'
        : 'Gran progresión: hidrátate bien hoy y repite control excéntrico limpio para asentar la nueva marca.';
  } else if (cardioSets > 0 && strengthSets === 0) {
    focusTag = 'Base aeróbica';
    summaryLine = `Sumaste ${completedSets} bloque${completedSets > 1 ? 's' : ''} de cardio en ${durationMin} min.`;
    practicalTip =
      'Camina 3–4 min para bajar pulsaciones gradualmente y repón agua con electrolitos.';
  } else if (isCircuit) {
    focusTag = 'Alta densidad';
    summaryLine = `Cerraste ${completedSets} series en circuito (${roundedVolume.toLocaleString('es-ES')} kg) en ${durationMin} min.`;
    practicalTip =
      'Respira profundo por la nariz durante 2 minutos al terminar para acelerar la vuelta a la calma.';
  } else if (
    strengthSets > 0 &&
    heavySetsCount >= Math.max(2, Math.ceil(strengthSets * 0.45))
  ) {
    focusTag = 'Fuerza pesada';
    summaryLine = `Trabajo pesado en ${topMuscle || 'fuerza base'}: ${completedSets} series · ${roundedVolume.toLocaleString('es-ES')} kg.`;
    practicalTip =
      'Asegura 2–3 minutos de pausa real en tandas pesadas y prioriza sueño profundo esta noche.';
  } else if (
    strengthSets > 0 &&
    highRepSetsCount >= Math.max(2, Math.ceil(strengthSets * 0.45))
  ) {
    focusTag = 'Resistencia muscular';
    summaryLine = `Alto bombeo (${completedSets} series a reps altas · ${roundedVolume.toLocaleString('es-ES')} kg).`;
    practicalTip =
      'Evita rebote en el punto más bajo; controla cada repetición y suma carbohidrato + proteína tras entrenar.';
  } else if (prevAvgVolume > 0 && roundedVolume >= prevAvgVolume * 1.1) {
    focusTag = 'Sobrecarga positiva';
    summaryLine = `Moviste ${roundedVolume.toLocaleString('es-ES')} kg (+${Math.round(
      ((roundedVolume - prevAvgVolume) / prevAvgVolume) * 100
    )}% sobre tu media reciente).`;
    practicalTip =
      'Gran volumen hoy: dedica 5 minutos a estiramiento suave y cuida la hidratación.';
  }

  const motivatingInsight =
    improvedCount > 0
      ? `${improvedCount} ejercicio${improvedCount > 1 ? 's' : ''} (${primaryExName}) superaron tu sesión previa: la constancia acumulativa está funcionando.`
      : streakCount >= 3
      ? `${primaryExName} suma a tu racha de ${streakCount} días seguidos: mantener el hábito vale más que un pico aislado.`
      : `${doneExNames.length} ejercicio${doneExNames.length > 1 ? 's' : ''} completados en ${durationMin} min (${primaryExName}): cada serie limpia construye base real para tus próximas marcas.`;

  const tipsBySensation: Record<WorkoutSensationKey, string> = {
    liviano: `Lo sentiste fluido en ${primaryExName}: la próxima sesión puedes intentar +1–2.5 kg o +1 repetición en tu serie principal.`,
    solido: `Sensación firme y controlada: repite este esquema en la siguiente toma para consolidar fuerza antes de forzar más carga.`,
    pesado: `Exigencia alta hoy: prioriza sueño reparador, hidratación y mantén un día ligero o de otro grupo muscular antes de repetir ${topMuscle || 'este esfuerzo'}.`,
  };

  return {
    focusTag,
    summaryLine,
    practicalTip,
    motivatingInsight,
    tipsBySensation,
    exerciseComparisons,
  };
}

export interface StreakCombatAdvantage {
  streakDays: number;
  dailyGoalMet: boolean;
  bonusLabel: string | null;
  atkPctBonus: number;
}

export function getStreakCombatAdvantage(user: UserProfile): StreakCombatAdvantage {
  const streak = computeDailyStreakSummary(user);
  const atkPctBonus = Math.min(8, streak.currentStreak * 1);
  return {
    streakDays: streak.currentStreak,
    dailyGoalMet: streak.trainedToday,
    atkPctBonus,
    bonusLabel:
      atkPctBonus > 0
        ? `+${atkPctBonus}% Impulso por Racha (${streak.currentStreak}d)`
        : streak.trainedToday
        ? 'Meta diaria cumplida hoy'
        : null,
  };
}

export function getPvpHistoryStorageKey(username: string): string {
  return `animefit_pvp_history_v1_${(username || 'default').trim().toLowerCase()}`;
}

export function loadPvpMatchHistory(username: string): PvpLocalHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(getPvpHistoryStorageKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 40) : [];
  } catch {
    return [];
  }
}

export function appendPvpMatchHistory(
  username: string,
  match: PvpMatchState,
  won: boolean,
  xpEarned: number,
  coinsEarned: number
): PvpLocalHistoryEntry[] {
  if (typeof window === 'undefined' || !match?.id) return [];
  const existing = loadPvpMatchHistory(username);
  if (existing.some((e) => e.id === match.id)) {
    return existing;
  }
  const opponentName =
    match.playerOrder.find((p) => p !== username) || 'Rival';
  const opponentFighter = match.players[opponentName];
  const entry: PvpLocalHistoryEntry = {
    id: match.id,
    dateIso: new Date().toISOString(),
    opponent: opponentName,
    opponentCharId: opponentFighter?.charId || 'vegeta',
    opponentLevel: opponentFighter?.level || 1,
    won,
    rounds: Math.max(1, Number(match.round || 1)),
    damageDealt: Math.max(0, Number(match.damageDealt?.[username] || 0)),
    xpEarned: Math.max(0, Number(xpEarned || 0)),
    coinsEarned: Math.max(0, Number(coinsEarned || 0)),
    matchKind: match.matchKind,
  };
  const next = [entry, ...existing].slice(0, 40);
  try {
    window.localStorage.setItem(
      getPvpHistoryStorageKey(username),
      JSON.stringify(next)
    );
  } catch {
    // ignore quota error
  }
  return next;
}
