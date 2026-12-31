import type { ExerciseDef } from '../types/animefit';

export type EquipmentMode = 'normal' | 'casa' | 'gym_lleno' | 'viaje';

export interface EquipmentModeOption {
  id: EquipmentMode;
  label: string;
  shortLabel: string;
  hint: string;
}

export const EQUIPMENT_MODE_OPTIONS: EquipmentModeOption[] = [
  {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Gym',
    hint: 'Todo el equipo disponible',
  },
  {
    id: 'casa',
    label: 'Casa',
    shortLabel: 'Casa',
    hint: 'Mancuernas, peso corporal y equipo básico',
  },
  {
    id: 'gym_lleno',
    label: 'Gym lleno',
    shortLabel: 'Lleno',
    hint: 'Prioriza mancuernas, calistenia y opciones ágiles',
  },
  {
    id: 'viaje',
    label: 'Viaje',
    shortLabel: 'Viaje',
    hint: 'Solo peso corporal y movimientos sin máquinas',
  },
];

function getStorageKey(username: string): string {
  return `animefit_equipment_mode_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadEquipmentMode(username: string): EquipmentMode {
  if (typeof window === 'undefined') return 'normal';
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (
      raw === 'casa' ||
      raw === 'gym_lleno' ||
      raw === 'viaje' ||
      raw === 'normal'
    ) {
      return raw;
    }
    return 'normal';
  } catch {
    return 'normal';
  }
}

export function saveEquipmentMode(username: string, mode: EquipmentMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(username), mode);
  } catch {
    // ignore storage errors
  }
}

function isBarbellOrRackHeavy(ex: ExerciseDef): boolean {
  const txt = `${ex.name} ${ex.subTag}`.toLowerCase();
  return (
    txt.includes('barra') ||
    txt.includes('smith') ||
    txt.includes('rack') ||
    txt.includes('jaula') ||
    txt.includes('sentadilla trasera') ||
    txt.includes('peso muerto convencional') ||
    txt.includes('press de banca plano')
  );
}

function isDumbbellOrLightGear(ex: ExerciseDef): boolean {
  const txt = `${ex.name} ${ex.subTag}`.toLowerCase();
  return (
    txt.includes('mancuerna') ||
    txt.includes('banda') ||
    txt.includes('liga') ||
    txt.includes('kettlebell') ||
    txt.includes('mochila') ||
    txt.includes('garraf')
  );
}

export function isExerciseCompatibleWithMode(
  ex: ExerciseDef,
  mode: EquipmentMode
): boolean {
  if (mode === 'normal') return true;
  if (mode === 'viaje') {
    if (ex.isBodyweight) return true;
    if (ex.type === 'Calistenia') return true;
    if (ex.type === 'Casa' && !isDumbbellOrLightGear(ex)) return true;
    if (ex.isCardio && ex.type !== 'Máquinas Gym') return true;
    return false;
  }
  if (mode === 'casa') {
    if (ex.type === 'Casa' || ex.type === 'Calistenia') return true;
    if (ex.isBodyweight) return true;
    if (ex.type === 'Pesos Libres' && isDumbbellOrLightGear(ex)) return true;
    if (ex.isCardio && ex.type !== 'Máquinas Gym') return true;
    return false;
  }
  // gym_lleno: avoid single-station bottlenecks (machines / big barbell racks / smith)
  if (ex.type === 'Calistenia' || ex.type === 'Casa') return true;
  if (ex.type === 'Pesos Libres' && !isBarbellOrRackHeavy(ex)) return true;
  if (isDumbbellOrLightGear(ex)) return true;
  return false;
}

export function suggestEquipmentSubstitutes(
  target: ExerciseDef,
  allExercises: ExerciseDef[],
  mode: EquipmentMode,
  limit = 4
): ExerciseDef[] {
  const keywords = target.name
    .toLowerCase()
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 4 && !['para', 'con', 'sobre', 'entre', 'bajo'].includes(w)
    );

  const candidates = allExercises.filter(
    (ex) =>
      ex.id !== target.id &&
      ex.muscle === target.muscle &&
      isExerciseCompatibleWithMode(ex, mode)
  );

  // Fallback to same muscle if a very specific group has no exact matches for the mode
  const pool =
    candidates.length > 0
      ? candidates
      : allExercises.filter(
          (ex) => ex.id !== target.id && ex.muscle === target.muscle
        );

  return pool
    .map((ex) => {
      let score = 0;
      if (isExerciseCompatibleWithMode(ex, mode)) score += 6;
      if (ex.isCardio === target.isCardio) score += 2;
      if (ex.isBodyweight && mode === 'viaje') score += 3;
      if (isDumbbellOrLightGear(ex) && (mode === 'casa' || mode === 'gym_lleno')) {
        score += 2;
      }
      const lower = ex.name.toLowerCase();
      for (const kw of keywords) {
        if (lower.includes(kw)) score += 1.5;
      }
      return { ex, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.ex);
}

export function getEquipmentModeLabel(mode: EquipmentMode): string {
  return (
    EQUIPMENT_MODE_OPTIONS.find((opt) => opt.id === mode)?.label || 'Normal'
  );
}
