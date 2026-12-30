import type { ExerciseMuscle, UserProfile } from '../types/animefit';
import { TRACKED_MUSCLES, computeMuscleFatigueMap } from './trainingTools';

export type WeeklyVolumeStatus = 'bajo' | 'optimo' | 'alto';

export interface MuscleVolumeAlertItem {
  muscle: ExerciseMuscle;
  sets: number;
  minSets: number;
  maxSets: number;
  pctOfMax: number;
  status: WeeklyVolumeStatus;
  statusLabel: string;
}

export interface WeeklyVolumeAlertsSummary {
  items: MuscleVolumeAlertItem[];
  lowMuscles: MuscleVolumeAlertItem[];
  highMuscles: MuscleVolumeAlertItem[];
  totalSets: number;
  headline: string;
}

const MUSCLE_WEEKLY_RANGE: Record<ExerciseMuscle, { min: number; max: number }> = {
  Pecho: { min: 10, max: 20 },
  Espalda: { min: 10, max: 20 },
  Piernas: { min: 10, max: 20 },
  Hombros: { min: 8, max: 16 },
  Glúteos: { min: 8, max: 16 },
  Bíceps: { min: 6, max: 14 },
  Tríceps: { min: 6, max: 14 },
  Abdomen: { min: 6, max: 14 },
  Cardio: { min: 0, max: 0 },
};

export function computeWeeklyVolumeAlerts(
  user: UserProfile,
  nowMs = Date.now()
): WeeklyVolumeAlertsSummary {
  const fatigue = computeMuscleFatigueMap(user, nowMs);
  const items: MuscleVolumeAlertItem[] = [];
  let totalSets = 0;

  for (const muscle of TRACKED_MUSCLES) {
    const info = fatigue[muscle];
    const sets = info?.sets7d ?? 0;
    totalSets += sets;
    const range = MUSCLE_WEEKLY_RANGE[muscle] || { min: 8, max: 16 };

    let status: WeeklyVolumeStatus = 'optimo';
    let statusLabel = 'Óptimo';
    if (sets < range.min) {
      status = 'bajo';
      statusLabel = 'Bajo';
    } else if (sets > range.max) {
      status = 'alto';
      statusLabel = 'Alto';
    }

    items.push({
      muscle,
      sets,
      minSets: range.min,
      maxSets: range.max,
      pctOfMax: Math.min(100, Math.round((sets / Math.max(1, range.max)) * 100)),
      status,
      statusLabel,
    });
  }

  const lowMuscles = items.filter((i) => i.status === 'bajo');
  const highMuscles = items.filter((i) => i.status === 'alto');

  let headline = 'Volumen semanal en rango equilibrado.';
  if (totalSets === 0) {
    headline = 'Registra tu primera sesión de la semana para activar el seguimiento.';
  } else if (highMuscles.length > 0 && lowMuscles.length > 0) {
    headline = `Revisa ${highMuscles[0].muscle} (alto) y suma series en ${lowMuscles[0].muscle}.`;
  } else if (highMuscles.length > 0) {
    headline = `Volumen alto en ${highMuscles.map((m) => m.muscle).join(', ')}. Considera descargar.`;
  } else if (lowMuscles.length > 0) {
    const sample = lowMuscles.slice(0, 2).map((m) => m.muscle).join(' y ');
    headline = `Faltan series esta semana en ${sample}.`;
  }

  return {
    items,
    lowMuscles,
    highMuscles,
    totalSets,
    headline,
  };
}
