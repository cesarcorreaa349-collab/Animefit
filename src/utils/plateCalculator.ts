import type { ExerciseDef } from '../types/animefit';

export const STANDARD_PLATES_KG = [25, 20, 15, 10, 5, 2.5, 1.25] as const;
export const BAR_WEIGHT_PRESETS_KG = [20, 15, 10, 8, 0] as const;

export interface PlateSideItem {
  weightKg: number;
  count: number;
  color: string;
}

export interface PlateCalculationResult {
  ok: boolean;
  totalWeightKg: number;
  barWeightKg: number;
  targetPerSideKg: number;
  plates: PlateSideItem[];
  loadedPerSideKg: number;
  loadedTotalKg: number;
  remainderPerSideKg: number;
  barOnly: boolean;
}

const PLATE_COLOR_MAP: Record<number, string> = {
  25: '#EF4444',
  20: '#3B82F6',
  15: '#FACC15',
  10: '#22C55E',
  5: '#F8FAFC',
  2.5: '#F97316',
  1.25: '#94A3B8',
};

export function isBarbellExercise(
  ex: Pick<ExerciseDef, 'name' | 'subTag' | 'isCardio' | 'isBodyweight'> | null | undefined
): boolean {
  if (!ex || ex.isCardio || ex.isBodyweight) return false;
  const sub = (ex.subTag || '').toLowerCase();
  const name = (ex.name || '').toLowerCase();
  if (sub.includes('mancuerna') || sub.includes('polea') || sub.includes('banda')) {
    return false;
  }
  if (sub === 'barra' || sub === 'máquina smith' || sub === 'maquina smith') {
    return true;
  }
  if (name.includes('mancuerna') || name.includes('polea')) return false;
  return /\bbarra\b|\bsentadilla\b|\bpeso muerto\b|\bpress\s*(de\s*)?banca\b|\bhip thrust\b/.test(
    name
  );
}

export function calculatePlatesPerSide(
  totalWeightKg: number,
  barWeightKg = 20
): PlateCalculationResult {
  const safeTotal = Number.isFinite(totalWeightKg) ? Math.max(0, totalWeightKg) : 0;
  const safeBar = Number.isFinite(barWeightKg) ? Math.max(0, barWeightKg) : 20;

  // Use integer hundredths of kg (centi-kg) to avoid floating-point errors like 1.25 vs 1.2500001
  const totalCenti = Math.round(safeTotal * 100);
  const barCenti = Math.round(safeBar * 100);

  if (totalCenti <= 0 || totalCenti <= barCenti) {
    return {
      ok: totalCenti >= 0,
      totalWeightKg: totalCenti / 100,
      barWeightKg: barCenti / 100,
      targetPerSideKg: 0,
      plates: [],
      loadedPerSideKg: 0,
      loadedTotalKg: Math.min(totalCenti, barCenti) / 100,
      remainderPerSideKg: 0,
      barOnly: totalCenti > 0 && totalCenti <= barCenti,
    };
  }

  let remainingPerSideCenti = Math.round((totalCenti - barCenti) / 2);
  const targetPerSideKg = remainingPerSideCenti / 100;
  const plates: PlateSideItem[] = [];
  let loadedPerSideCenti = 0;

  for (const plateKg of STANDARD_PLATES_KG) {
    const plateCenti = Math.round(plateKg * 100);
    if (remainingPerSideCenti >= plateCenti) {
      const count = Math.floor(remainingPerSideCenti / plateCenti);
      remainingPerSideCenti -= count * plateCenti;
      loadedPerSideCenti += count * plateCenti;
      plates.push({
        weightKg: plateKg,
        count,
        color: PLATE_COLOR_MAP[plateKg] || '#38BDF8',
      });
    }
  }

  const loadedPerSideKg = loadedPerSideCenti / 100;
  const loadedTotalKg = (barCenti + loadedPerSideCenti * 2) / 100;
  const remainderPerSideKg = remainingPerSideCenti / 100;

  return {
    ok: true,
    totalWeightKg: totalCenti / 100,
    barWeightKg: barCenti / 100,
    targetPerSideKg,
    plates,
    loadedPerSideKg,
    loadedTotalKg,
    remainderPerSideKg,
    barOnly: false,
  };
}
