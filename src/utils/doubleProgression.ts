import type { ExerciseDef, WorkoutSet } from '../types/animefit';

export interface DoubleProgressionSuggestion {
  topWeightKg: number;
  nextWeightKg: number;
  incrementKg: number;
  upperTargetReps: number;
  lowerTargetReps: number | null;
  targetLabel: string;
  workingSetsCount: number;
  summaryText: string;
  isBodyweightAddLoad: boolean;
}

const COMPOUND_KEYWORDS = [
  'sentadilla',
  'squat',
  'peso muerto',
  'deadlift',
  'press banca',
  'bench press',
  'press militar',
  'overhead',
  'remo',
  'row',
  'dominada',
  'pull up',
  'fondos',
  'dip',
  'hip thrust',
  'prensa',
  'leg press',
  'zancada',
  'lunge',
  'búlgara',
  'bulgarian',
];

export function isLikelyCompoundExercise(exercise: ExerciseDef): boolean {
  if (exercise.isCardio) return false;
  const hay = `${exercise.name} ${exercise.subTag || ''}`.toLowerCase();
  if (COMPOUND_KEYWORDS.some((kw) => hay.includes(kw))) return true;
  return false;
}

export function parseTargetRepsRange(
  rawTarget: string | undefined
): { min: number | null; max: number; label: string } | null {
  if (!rawTarget) return null;
  const cleaned = rawTarget.trim().replace(/[–—]/g, '-');
  if (!cleaned) return null;

  const rangeMatch = cleaned.match(/(\d+)\s*-\s*(\d+)/);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    if (Number.isFinite(a) && Number.isFinite(b) && a >= 1 && b >= a && b <= 60) {
      return { min: a, max: b, label: `${a}–${b} reps` };
    }
  }

  const singleMatch = cleaned.match(/^\s*(\d+)\s*$/);
  if (singleMatch) {
    const n = parseInt(singleMatch[1], 10);
    if (Number.isFinite(n) && n >= 4 && n <= 40) {
      return { min: null, max: n, label: `${n} reps` };
    }
  }

  return null;
}

export function evaluateDoubleProgression(params: {
  exercise: ExerciseDef;
  targetReps: string | undefined;
  prevSets: Array<Pick<WorkoutSet, 'weight' | 'reps' | 'setType'>> | null | undefined;
}): DoubleProgressionSuggestion | null {
  const { exercise, targetReps, prevSets } = params;
  if (exercise.isCardio) return null;
  if (!prevSets || prevSets.length === 0) return null;

  const parsedRange = parseTargetRepsRange(targetReps);
  if (!parsedRange) return null;

  const workingSets = prevSets.filter(
    (s) => s.setType !== 'warmup' && Number(s.reps) > 0
  );
  if (workingSets.length < 2) return null;

  const weights = workingSets.map((s) => Number(s.weight) || 0);
  const topWeightKg = Math.max(0, ...weights);

  // Only consider sets done at the top weight (for weighted exercises)
  const topWeightSets =
    topWeightKg > 0
      ? workingSets.filter((s) => (Number(s.weight) || 0) >= topWeightKg - 0.01)
      : workingSets;

  if (topWeightSets.length < 2) return null;

  const allHitTop = topWeightSets.every(
    (s) => (Number(s.reps) || 0) >= parsedRange.max
  );
  if (!allHitTop) return null;

  const isCompound = isLikelyCompoundExercise(exercise);
  const isBwNoLoad = exercise.isBodyweight && topWeightKg === 0;
  const incrementKg = isCompound ? 2.5 : topWeightKg >= 20 ? 2 : 1;
  const nextWeightKg = Math.round((topWeightKg + incrementKg) * 2) / 2;

  const summaryText = isBwNoLoad
    ? `Completaste ${topWeightSets.length} series en el tope (${parsedRange.max}+ reps). Prueba añadir +${incrementKg} kg de lastre.`
    : `Completaste ${topWeightSets.length} series en ${topWeightKg} kg × ${parsedRange.max}+ reps. Toca subir a ${nextWeightKg} kg.`;

  return {
    topWeightKg,
    nextWeightKg,
    incrementKg,
    upperTargetReps: parsedRange.max,
    lowerTargetReps: parsedRange.min,
    targetLabel: parsedRange.label,
    workingSetsCount: topWeightSets.length,
    summaryText,
    isBodyweightAddLoad: isBwNoLoad,
  };
}
