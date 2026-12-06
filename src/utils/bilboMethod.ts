import type { ExerciseDef } from '../types/animefit';

export interface BilboSessionEntry {
  id: string;
  dateIso: string;
  cycleNumber: number;
  sessionNumber: number;
  weightKg: number;
  reps: number;
  estimated1RmKg: number;
}

export interface BilboState {
  cycleNumber: number;
  rmKg: number;
  incrementKg: number;
  roundingStepKg: 0.5 | 2.5;
  currentWeightKg: number;
  cycleCompleted: boolean;
  entries: BilboSessionEntry[];
}

export const BILBO_INCREMENT_PRESETS = [1, 1.25, 2, 2.5] as const;
export const BILBO_COMPLETION_REPS_THRESHOLD = 15;

export function getBilboStorageKey(username: string): string {
  const safeUser = (username || 'default').trim().toLowerCase();
  return `animefit_bilbo_v1_${safeUser}`;
}

export function isPressBancaExercise(
  ex: Pick<ExerciseDef, 'id' | 'name' | 'isCardio' | 'isBodyweight'> | null | undefined
): boolean {
  if (!ex || ex.isCardio || ex.isBodyweight) return false;
  if (
    ex.id === 'f_bench_flat' ||
    ex.id === 'f_bench_inc' ||
    ex.id === 'f_bench_dec' ||
    ex.id === 'm_smith_bench_flat'
  ) {
    return true;
  }
  const lower = (ex.name || '').toLowerCase();
  if (lower.includes('mancuerna')) return false;
  return /press\s*(de\s*)?banca/.test(lower);
}

export function validatePositiveBilboNumber(raw: unknown): number | null {
  if (raw === '' || raw === null || raw === undefined) return null;
  const num = typeof raw === 'number' ? raw : Number(String(raw).replace(',', '.').trim());
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

export function roundBilboWeight(rawKg: number, stepKg: 0.5 | 2.5 = 2.5): number {
  if (!Number.isFinite(rawKg) || rawKg <= 0) return stepKg;
  const stepUnits = Math.round(stepKg * 100);
  const rawUnits = Math.round(rawKg * 100);
  const roundedUnits = Math.max(stepUnits, Math.round(rawUnits / stepUnits) * stepUnits);
  return roundedUnits / 100;
}

export function computeBilboStartWeight(
  rmKg: number,
  stepKg: 0.5 | 2.5 = 2.5
): number {
  const validRm = validatePositiveBilboNumber(rmKg);
  if (!validRm) return 0;
  return roundBilboWeight(validRm * 0.5, stepKg);
}

export function estimateBilbo1RM(weightKg: number, reps: number): number {
  if (!Number.isFinite(weightKg) || weightKg <= 0 || !Number.isFinite(reps) || reps <= 0) {
    return 0;
  }
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

export function createDefaultBilboState(initialRmKg = 80): BilboState {
  const rmKg = validatePositiveBilboNumber(initialRmKg) || 80;
  const roundingStepKg: 0.5 | 2.5 = 2.5;
  return {
    cycleNumber: 1,
    rmKg,
    incrementKg: 2.5,
    roundingStepKg,
    currentWeightKg: computeBilboStartWeight(rmKg, roundingStepKg),
    cycleCompleted: false,
    entries: [],
  };
}

export function sanitizeBilboState(raw: unknown, fallbackRmKg = 80): BilboState {
  const def = createDefaultBilboState(fallbackRmKg);
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<BilboState>;
  const cycleNumber =
    typeof obj.cycleNumber === 'number' && Number.isFinite(obj.cycleNumber) && obj.cycleNumber >= 1
      ? Math.floor(obj.cycleNumber)
      : 1;
  const rmKg = validatePositiveBilboNumber(obj.rmKg) || def.rmKg;
  const roundingStepKg: 0.5 | 2.5 = obj.roundingStepKg === 0.5 ? 0.5 : 2.5;
  const incrementKg = validatePositiveBilboNumber(obj.incrementKg) || 2.5;
  const currentWeightKg =
    validatePositiveBilboNumber(obj.currentWeightKg) ||
    computeBilboStartWeight(rmKg, roundingStepKg);
  const cycleCompleted = Boolean(obj.cycleCompleted);

  const entries: BilboSessionEntry[] = Array.isArray(obj.entries)
    ? obj.entries
        .filter((e): e is BilboSessionEntry => {
          if (!e || typeof e !== 'object') return false;
          return (
            typeof e.id === 'string' &&
            typeof e.dateIso === 'string' &&
            Number.isFinite(e.cycleNumber) &&
            Number.isFinite(e.sessionNumber) &&
            Number.isFinite(e.weightKg) &&
            e.weightKg > 0 &&
            Number.isFinite(e.reps) &&
            e.reps >= 1
          );
        })
        .slice(-120)
    : [];

  return {
    cycleNumber,
    rmKg,
    incrementKg,
    roundingStepKg,
    currentWeightKg,
    cycleCompleted,
    entries,
  };
}

export function loadBilboState(username: string, fallbackRmKg = 80): BilboState {
  if (typeof window === 'undefined') return createDefaultBilboState(fallbackRmKg);
  try {
    const raw = window.localStorage.getItem(getBilboStorageKey(username));
    if (!raw) return createDefaultBilboState(fallbackRmKg);
    return sanitizeBilboState(JSON.parse(raw), fallbackRmKg);
  } catch {
    return createDefaultBilboState(fallbackRmKg);
  }
}

export function saveBilboState(username: string, state: BilboState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      getBilboStorageKey(username),
      JSON.stringify(sanitizeBilboState(state, state.rmKg))
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getBilboCycleEntries(state: BilboState): BilboSessionEntry[] {
  return state.entries.filter((e) => e.cycleNumber === state.cycleNumber);
}

export function updateBilboRm(
  state: BilboState,
  newRmKg: number,
  resetWeightToHalf = true
): BilboState | null {
  const validRm = validatePositiveBilboNumber(newRmKg);
  if (!validRm) return null;
  const startWeight = computeBilboStartWeight(validRm, state.roundingStepKg);
  const cycleEntries = getBilboCycleEntries(state);
  return {
    ...state,
    rmKg: validRm,
    currentWeightKg:
      resetWeightToHalf || cycleEntries.length === 0 ? startWeight : state.currentWeightKg,
  };
}

export function updateBilboRoundingStep(
  state: BilboState,
  stepKg: 0.5 | 2.5
): BilboState {
  const cycleEntries = getBilboCycleEntries(state);
  return {
    ...state,
    roundingStepKg: stepKg,
    currentWeightKg:
      cycleEntries.length === 0
        ? computeBilboStartWeight(state.rmKg, stepKg)
        : roundBilboWeight(state.currentWeightKg, stepKg),
  };
}

export function updateBilboIncrement(
  state: BilboState,
  newIncrementKg: number
): BilboState | null {
  const valid = validatePositiveBilboNumber(newIncrementKg);
  if (!valid || valid > 25) return null;
  return {
    ...state,
    incrementKg: valid,
  };
}

export function logBilboExplosiveSet(
  state: BilboState,
  rawReps: number,
  overrideWeightKg?: number
): { ok: true; state: BilboState; entry: BilboSessionEntry; cycleEndedNow: boolean } | { ok: false; error: string } {
  const repsNum = Math.floor(Number(rawReps));
  if (!Number.isFinite(repsNum) || repsNum < 1 || repsNum > 200) {
    return {
      ok: false,
      error: 'Ingresa un número válido de repeticiones (1 o más).',
    };
  }

  const usedWeight =
    overrideWeightKg !== undefined
      ? validatePositiveBilboNumber(overrideWeightKg)
      : state.currentWeightKg;
  if (!usedWeight) {
    return { ok: false, error: 'Peso objetivo inválido para el Método Bilbo.' };
  }

  const cycleEntries = getBilboCycleEntries(state);
  const nextSessionNumber = cycleEntries.length + 1;
  const entry: BilboSessionEntry = {
    id: `bilbo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    dateIso: new Date().toISOString(),
    cycleNumber: state.cycleNumber,
    sessionNumber: nextSessionNumber,
    weightKg: usedWeight,
    reps: repsNum,
    estimated1RmKg: estimateBilbo1RM(usedWeight, repsNum),
  };

  const cycleEndedNow = repsNum <= BILBO_COMPLETION_REPS_THRESHOLD;
  const nextWeightKg = cycleEndedNow
    ? usedWeight
    : Math.round((usedWeight + state.incrementKg) * 100) / 100;

  return {
    ok: true,
    entry,
    cycleEndedNow,
    state: {
      ...state,
      currentWeightKg: nextWeightKg,
      cycleCompleted: cycleEndedNow,
      entries: [...state.entries, entry].slice(-120),
    },
  };
}

export function undoLastBilboEntry(
  state: BilboState
): { ok: true; state: BilboState; removed: BilboSessionEntry } | { ok: false; error: string } {
  if (state.entries.length === 0) {
    return { ok: false, error: 'No hay registros previos para deshacer.' };
  }
  const removed = state.entries[state.entries.length - 1];
  const remaining = state.entries.slice(0, -1);

  if (removed.cycleNumber === state.cycleNumber) {
    return {
      ok: true,
      removed,
      state: {
        ...state,
        currentWeightKg: removed.weightKg,
        cycleCompleted: false,
        entries: remaining,
      },
    };
  }

  // Removed entry was from an earlier cycle; reopen previous cycle cleanly if current had none
  const curCycleEntries = remaining.filter((e) => e.cycleNumber === state.cycleNumber);
  if (curCycleEntries.length === 0 && state.cycleNumber > 1) {
    return {
      ok: true,
      removed,
      state: {
        ...state,
        cycleNumber: removed.cycleNumber,
        currentWeightKg: removed.weightKg,
        cycleCompleted: false,
        entries: remaining,
      },
    };
  }

  return {
    ok: true,
    removed,
    state: {
      ...state,
      entries: remaining,
    },
  };
}

export function startNewBilboCycle(
  state: BilboState,
  newRmKg: number
): { ok: true; state: BilboState } | { ok: false; error: string } {
  const validRm = validatePositiveBilboNumber(newRmKg);
  if (!validRm) {
    return {
      ok: false,
      error: 'Ingresa un nuevo RM positivo válido para iniciar el ciclo.',
    };
  }
  const nextStartWeight = computeBilboStartWeight(validRm, state.roundingStepKg);
  return {
    ok: true,
    state: {
      ...state,
      cycleNumber: state.cycleNumber + 1,
      rmKg: validRm,
      currentWeightKg: nextStartWeight,
      cycleCompleted: false,
    },
  };
}
