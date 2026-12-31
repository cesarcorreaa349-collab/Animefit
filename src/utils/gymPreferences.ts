import type { ExerciseDef, Routine } from '../types/animefit';
import { calculateEstimated1RM } from './animefit';
import { isLikelyCompoundExercise } from './doubleProgression';

import { safeWarn } from './safeLog';

const barWeightKey = (username: string) =>
  `animefit_bar_weights_v1_${(username || 'guest').toLowerCase()}`;
const machineSetupKey = (username: string) =>
  `animefit_machine_setup_v1_${(username || 'guest').toLowerCase()}`;
const favoriteRoutinesKey = (username: string) =>
  `animefit_favorite_routines_v1_${(username || 'guest').toLowerCase()}`;

function readJsonRecord<T extends Record<string, unknown>>(key: string): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return {} as T;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as T)
      : ({} as T);
  } catch (err) {
    safeWarn('gymPreferences.read', err);
    return {} as T;
  }
}

function writeJsonValue(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    safeWarn('gymPreferences.write', err);
  }
}

export function loadBarWeightsByExercise(username: string): Record<string, number> {
  const raw = readJsonRecord<Record<string, unknown>>(barWeightKey(username));
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0 && n <= 60) {
      out[k] = n;
    }
  }
  return out;
}

export function saveBarWeightForExercise(
  username: string,
  exId: string,
  barKg: number
): Record<string, number> {
  const current = loadBarWeightsByExercise(username);
  const clean = Math.max(0, Math.min(60, Number(barKg) || 0));
  const next = { ...current, [exId]: clean };
  writeJsonValue(barWeightKey(username), next);
  return next;
}

export function loadMachineSetupsByExercise(username: string): Record<string, string> {
  const raw = readJsonRecord<Record<string, unknown>>(machineSetupKey(username));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'string' && v.trim()) {
      out[k] = v.trim().slice(0, 90);
    }
  }
  return out;
}

export function saveMachineSetupForExercise(
  username: string,
  exId: string,
  setupText: string
): Record<string, string> {
  const current = loadMachineSetupsByExercise(username);
  const trimmed = setupText.trim().slice(0, 90);
  const next = { ...current };
  if (trimmed) {
    next[exId] = trimmed;
  } else {
    delete next[exId];
  }
  writeJsonValue(machineSetupKey(username), next);
  return next;
}

export function loadFavoriteRoutineIds(username: string): string[] {
  try {
    const raw = localStorage.getItem(favoriteRoutinesKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch (err) {
    safeWarn('gymPreferences.favorites', err);
    return [];
  }
}

export function toggleFavoriteRoutineId(
  username: string,
  routineId: string
): string[] {
  const current = loadFavoriteRoutineIds(username);
  const exists = current.includes(routineId);
  const next = exists
    ? current.filter((id) => id !== routineId)
    : [...current, routineId];
  writeJsonValue(favoriteRoutinesKey(username), next);
  return next;
}

export function replaceBarWeightsByExercise(
  username: string,
  input: Record<string, unknown>
): void {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(input)) {
    const n = Number(v);
    if (Number.isFinite(n) && n >= 0 && n <= 60) {
      out[k] = n;
    }
  }
  writeJsonValue(barWeightKey(username), out);
}

export function replaceMachineSetupsByExercise(
  username: string,
  input: Record<string, unknown>
): void {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(input)) {
    if (typeof v === 'string' && v.trim()) {
      out[k] = v.trim().slice(0, 90);
    }
  }
  writeJsonValue(machineSetupKey(username), out);
}

export function replaceFavoriteRoutineIds(
  username: string,
  input: unknown
): void {
  if (!Array.isArray(input)) return;
  const clean = Array.from(
    new Set(input.filter((x): x is string => typeof x === 'string' && x.trim().length > 0))
  );
  writeJsonValue(favoriteRoutinesKey(username), clean);
}

export type RoutineDurationFilter = 'all' | 'fav' | '30' | '45' | '60';

export function estimateRoutineMinutes(
  routine: Routine,
  getExercise: (exId: string) => ExerciseDef | undefined
): number {
  let totalSets = 0;
  let totalMinutes = 4; // brief warm-up / transitions
  for (const re of routine.exercises) {
    const ex = getExercise(re.exId);
    const sets = re.plannedSets?.length || re.sets || 3;
    totalSets += sets;
    if (ex?.isCardio) {
      totalMinutes += Math.max(5, sets * 5);
    } else {
      const restMin = ex && isLikelyCompoundExercise(ex) ? 2.2 : 1.5;
      totalMinutes += sets * (0.85 + restMin * 0.72);
    }
  }
  if (totalSets === 0) return 0;
  return Math.max(10, Math.round(totalMinutes / 5) * 5);
}

export interface LivePrCue {
  kind: 'is_pr' | 'one_rep' | 'close';
  label: string;
}

/**
 * Evaluates whether the currently typed (unsaved) set weight × reps is already a PR
 * or only 1–2 reps away from beating the user's recorded 1RM or PR weight.
 */
export function evaluateLivePrCue(params: {
  weightKg: number;
  reps: number;
  isWarmup?: boolean;
  isCardio?: boolean;
  isBodyweight?: boolean;
  isDone?: boolean;
  bestOneRm: number;
  prBest: number;
  sessionHasPrior: boolean;
}): LivePrCue | null {
  const {
    weightKg,
    reps,
    isWarmup = false,
    isCardio = false,
    isBodyweight = false,
    isDone = false,
    bestOneRm,
    prBest,
    sessionHasPrior,
  } = params;

  if (isDone || isWarmup || isCardio || !sessionHasPrior) return null;
  if (bestOneRm <= 0 && prBest <= 0) return null;

  if (isBodyweight && weightKg <= 0) {
    if (reps <= 0 || prBest <= 0) return null;
    if (reps > prBest) return { kind: 'is_pr', label: 'Ya es PR' };
    const diff = prBest - reps + 1;
    if (diff === 1) return { kind: 'one_rep', label: 'A 1 rep del PR' };
    if (diff === 2) return { kind: 'close', label: 'A 2 reps del PR' };
    return null;
  }

  if (weightKg <= 0 || reps <= 0) return null;

  const estNow = calculateEstimated1RM(weightKg, reps);
  if ((prBest > 0 && weightKg > prBest) || (bestOneRm > 0 && estNow > bestOneRm)) {
    return { kind: 'is_pr', label: 'Ya es PR' };
  }

  if (bestOneRm > 0 && reps < 20) {
    const plus1 = calculateEstimated1RM(weightKg, reps + 1);
    if (plus1 > bestOneRm) {
      return { kind: 'one_rep', label: 'A 1 rep del PR' };
    }
    const plus2 = calculateEstimated1RM(weightKg, reps + 2);
    if (plus2 > bestOneRm) {
      return { kind: 'close', label: 'A 2 reps del PR' };
    }
  }

  return null;
}
