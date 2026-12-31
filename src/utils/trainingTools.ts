import type {
  ExerciseDef,
  ExerciseMuscle,
  Routine,
  UserProfile,
  WorkoutSetType,
} from '../types/animefit';
import { apiUrl } from '../config/api';
import { calculateEstimated1RM, getExerciseById } from './animefit';

// === Weight Unit (kg / lb) display conversion ===
export type WeightUnit = 'kg' | 'lb';
const WEIGHT_UNIT_STORAGE_KEY = 'animefit_weight_unit_v1';
const KG_TO_LB = 2.2046226218;

export function loadWeightUnit(): WeightUnit {
  try {
    return window.localStorage.getItem(WEIGHT_UNIT_STORAGE_KEY) === 'lb'
      ? 'lb'
      : 'kg';
  } catch {
    return 'kg';
  }
}

export function saveWeightUnit(unit: WeightUnit): void {
  try {
    window.localStorage.setItem(WEIGHT_UNIT_STORAGE_KEY, unit);
  } catch {
    // ignore storage errors
  }
}

export function kgToDisplay(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg)) return 0;
  if (unit === 'lb') {
    return Math.round(kg * KG_TO_LB * 2) / 2;
  }
  return Math.round(kg * 100) / 100;
}

export function displayToKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value)) return 0;
  if (unit === 'lb') {
    return Math.round((value / KG_TO_LB) * 100) / 100;
  }
  return Math.round(value * 100) / 100;
}

export function formatWeight(kg: number, unit: WeightUnit): string {
  const converted = kgToDisplay(kg, unit);
  return `${converted} ${unit}`;
}

// === Set type metadata ===
export interface SetTypeMeta {
  id: WorkoutSetType;
  shortLabel: string;
  label: string;
  className: string;
  countsVolume: boolean;
  countsPr: boolean;
}

export const SET_TYPE_ORDER: WorkoutSetType[] = [
  'effective',
  'warmup',
  'drop',
  'rest_pause',
  'failure',
];

export const SET_TYPE_META: Record<WorkoutSetType, SetTypeMeta> = {
  effective: {
    id: 'effective',
    shortLabel: 'Efec.',
    label: 'Efectiva',
    className: 'bg-[#101218] border-[#1B1E26] text-[#94A3B8]',
    countsVolume: true,
    countsPr: true,
  },
  warmup: {
    id: 'warmup',
    shortLabel: 'Cal.',
    label: 'Calentamiento',
    className: 'bg-[#0C1929] border-[#38BDF8]/45 text-[#7DD3FC]',
    countsVolume: false,
    countsPr: false,
  },
  drop: {
    id: 'drop',
    shortLabel: 'Drop',
    label: 'Drop set',
    className: 'bg-[#1F122B] border-[#A855F7]/50 text-[#D8B4FE]',
    countsVolume: true,
    countsPr: true,
  },
  rest_pause: {
    id: 'rest_pause',
    shortLabel: 'R-P',
    label: 'Rest-Pause',
    className: 'bg-[#221709] border-[#F59E0B]/50 text-[#FCD34D]',
    countsVolume: true,
    countsPr: true,
  },
  failure: {
    id: 'failure',
    shortLabel: 'Fallo',
    label: 'Al fallo',
    className: 'bg-[#2B0C10] border-[#EF4444]/60 text-[#FCA5A5]',
    countsVolume: true,
    countsPr: true,
  },
};

export function cycleSetType(current?: WorkoutSetType): WorkoutSetType {
  const active = current || 'effective';
  const idx = SET_TYPE_ORDER.indexOf(active);
  return SET_TYPE_ORDER[(idx + 1) % SET_TYPE_ORDER.length];
}

// === Custom Rest Time per Exercise ===
export type ExerciseRestMap = Record<string, number>;

function getExerciseRestStorageKey(username: string): string {
  return `animefit_ex_rest_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadExerciseRestMap(username: string): ExerciseRestMap {
  try {
    const raw = window.localStorage.getItem(getExerciseRestStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as ExerciseRestMap) : {};
  } catch {
    return {};
  }
}

export function saveExerciseRestMap(username: string, map: ExerciseRestMap): void {
  try {
    window.localStorage.setItem(
      getExerciseRestStorageKey(username),
      JSON.stringify(map)
    );
  } catch {
    // ignore storage errors
  }
}

// === Preferred Rest Defaults by Exercise Category ===
export interface RestCategoryDefaults {
  compoundSec?: number;
  isolationSec?: number;
}

function getRestDefaultsStorageKey(username: string): string {
  return `animefit_rest_defaults_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadRestDefaultsByCategory(username: string): RestCategoryDefaults {
  try {
    const raw = window.localStorage.getItem(getRestDefaultsStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: RestCategoryDefaults = {};
    if (typeof parsed.compoundSec === 'number' && parsed.compoundSec >= 30 && parsed.compoundSec <= 420) {
      out.compoundSec = Math.round(parsed.compoundSec / 15) * 15;
    }
    if (typeof parsed.isolationSec === 'number' && parsed.isolationSec >= 30 && parsed.isolationSec <= 420) {
      out.isolationSec = Math.round(parsed.isolationSec / 15) * 15;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveRestDefaultsByCategory(
  username: string,
  defaults: RestCategoryDefaults
): void {
  try {
    window.localStorage.setItem(
      getRestDefaultsStorageKey(username),
      JSON.stringify(defaults)
    );
  } catch {
    // ignore storage errors
  }
}

// === Tempo presets ===
export interface TempoPreset {
  id: string;
  label: string;
  downSec: number;
  pauseSec: number;
  upSec: number;
}

export const TEMPO_PRESETS: TempoPreset[] = [
  { id: '2-1-1', label: '2-1-1', downSec: 2, pauseSec: 1, upSec: 1 },
  { id: '3-1-1', label: '3-1-1', downSec: 3, pauseSec: 1, upSec: 1 },
  { id: '2-0-2', label: '2-0-2', downSec: 2, pauseSec: 0, upSec: 2 },
  { id: '1-0-2', label: '1-0-2', downSec: 1, pauseSec: 0, upSec: 2 },
];

// === Smart Exercise Substitutions ===
export function getExerciseSubstitutions(
  target: ExerciseDef,
  allExercises: ExerciseDef[],
  limit = 4
): ExerciseDef[] {
  const targetName = target.name.toLowerCase();
  const keywords = targetName
    .split(/\s+/)
    .filter(
      (w) =>
        w.length >= 4 &&
        !['para', 'con', 'sobre', 'entre', 'bajo'].includes(w)
    );

  return allExercises
    .filter((ex) => ex.id !== target.id && ex.muscle === target.muscle)
    .map((ex) => {
      let score = 0;
      if (ex.isCardio === target.isCardio) score += 2;
      if (ex.isBodyweight === target.isBodyweight) score += 1;
      // Slightly prefer different equipment so user can swap when machine is busy
      if (ex.type !== target.type) score += 3;
      const lower = ex.name.toLowerCase();
      for (const kw of keywords) {
        if (lower.includes(kw)) score += 2;
      }
      return { ex, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.ex);
}

// === Muscle Fatigue Heatmap (7-day rolling window) ===
export type FatigueLevel = 'recovered' | 'moderate' | 'fatigued';

export interface MuscleFatigueInfo {
  muscle: ExerciseMuscle;
  sets7d: number;
  hoursSinceLast: number | null;
  level: FatigueLevel;
  recommendation: string;
}

export const TRACKED_MUSCLES: ExerciseMuscle[] = [
  'Pecho',
  'Espalda',
  'Hombros',
  'Bíceps',
  'Tríceps',
  'Piernas',
  'Glúteos',
  'Abdomen',
];

export function computeMuscleFatigueMap(
  user: UserProfile,
  nowMs = Date.now()
): Record<ExerciseMuscle, MuscleFatigueInfo> {
  const sevenDaysMs = 7 * 24 * 3600 * 1000;
  const stats = new Map<ExerciseMuscle, { sets: number; lastTs: number | null }>();
  for (const m of TRACKED_MUSCLES) {
    stats.set(m, { sets: 0, lastTs: null });
  }

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts) || nowMs - ts > sevenDaysMs) continue;
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      if (!def || def.isCardio || def.muscle === 'Cardio') continue;
      const entryMuscle = def.muscle;
      const current = stats.get(entryMuscle);
      if (!current) continue;
      const effSets = (exItem.sets || []).filter(
        (s) => s.done && s.setType !== 'warmup'
      ).length;
      if (effSets <= 0) continue;
      current.sets += effSets;
      if (current.lastTs === null || ts > current.lastTs) {
        current.lastTs = ts;
      }
    }
  }

  const out = {} as Record<ExerciseMuscle, MuscleFatigueInfo>;
  for (const m of TRACKED_MUSCLES) {
    const item = stats.get(m)!;
    const hoursSinceLast =
      item.lastTs !== null ? Math.max(0, (nowMs - item.lastTs) / 3600_000) : null;

    let level: FatigueLevel = 'recovered';
    let recommendation = 'Listo para entrenar fuerte.';
    if (
      (hoursSinceLast !== null && hoursSinceLast < 36 && item.sets >= 4) ||
      item.sets >= 16
    ) {
      level = 'fatigued';
      recommendation =
        hoursSinceLast !== null && hoursSinceLast < 36
          ? `Entrenado hace ${Math.round(hoursSinceLast)} h. Conviene darle descanso.`
          : `Alto volumen semanal (${item.sets} series). Prioriza recuperación.`;
    } else if (
      (hoursSinceLast !== null && hoursSinceLast < 60 && item.sets >= 3) ||
      item.sets >= 10
    ) {
      level = 'moderate';
      recommendation = 'Fatiga media: controla el volumen o mantén RIR 2–3.';
    } else if (item.sets === 0) {
      recommendation = 'Sin estímulo en los últimos 7 días. Ideal para priorizar.';
    }

    out[m] = {
      muscle: m,
      sets7d: item.sets,
      hoursSinceLast,
      level,
      recommendation,
    };
  }
  return out;
}

// === Deload Week Detector (last 4 weeks) ===
export interface DeloadSuggestion {
  needed: boolean;
  reason: string;
  highWeeksCount: number;
  recommendation: string;
}

export function evaluateDeloadSuggestion(
  user: UserProfile,
  nowMs = Date.now()
): DeloadSuggestion {
  const weekMs = 7 * 24 * 3600 * 1000;
  const weekSets = [0, 0, 0, 0]; // 0 = current week, 3 = 3 weeks ago
  const weekSessions = [0, 0, 0, 0];
  let failureOrLowRirRecent = 0;

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts)) continue;
    const diff = nowMs - ts;
    if (diff < 0 || diff >= 4 * weekMs) continue;
    const wIdx = Math.min(3, Math.floor(diff / weekMs));
    weekSessions[wIdx] += 1;
    for (const exItem of entry.exercises || []) {
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        weekSets[wIdx] += 1;
        if (wIdx <= 1 && (s.setType === 'failure' || s.rir === 0)) {
          failureOrLowRirRecent += 1;
        }
      }
    }
  }

  const highWeeksCount = weekSets.filter((s, idx) => s >= 35 || weekSessions[idx] >= 4).length;
  const sustainedLoad = highWeeksCount >= 3;
  const highIntensityStrain = weekSets[0] + weekSets[1] >= 75 && failureOrLowRirRecent >= 6;

  if (sustainedLoad || highIntensityStrain) {
    return {
      needed: true,
      highWeeksCount,
      reason: highIntensityStrain
        ? `Acumulaste ${failureOrLowRirRecent} series al fallo/RIR 0 en las últimas 2 semanas.`
        : `Llevas ${highWeeksCount} semanas seguidas con alta carga (${weekSets[0]} series esta semana).`,
      recommendation:
        'Sugerencia: haz 1 semana de descarga con -40% de series y RIR 3–4 (manteniendo tu racha activa).',
    };
  }

  return {
    needed: false,
    highWeeksCount,
    reason: 'Carga semanal equilibrada.',
    recommendation: 'Sigue progresando con normalidad.',
  };
}

// === Mesocycle / Training Block (4-6 weeks) ===
export type MesocycleFocus = 'hipertrofia' | 'fuerza' | 'definicion';

export interface MesocycleState {
  name: string;
  focus: MesocycleFocus;
  durationWeeks: 4 | 5 | 6;
  startedAt: string; // ISO date
  weeklyTargetSets: Partial<Record<ExerciseMuscle, number>>;
  deloadWeek?: number | null; // 1..durationWeeks, or null if disabled
}

const DEFAULT_MESO_TARGETS: Record<MesocycleFocus, Partial<Record<ExerciseMuscle, number>>> = {
  hipertrofia: {
    Pecho: 12,
    Espalda: 14,
    Hombros: 10,
    Bíceps: 8,
    Tríceps: 8,
    Piernas: 14,
    Glúteos: 8,
    Abdomen: 6,
  },
  fuerza: {
    Pecho: 10,
    Espalda: 12,
    Hombros: 8,
    Bíceps: 6,
    Tríceps: 6,
    Piernas: 12,
    Glúteos: 6,
    Abdomen: 6,
  },
  definicion: {
    Pecho: 8,
    Espalda: 10,
    Hombros: 8,
    Bíceps: 6,
    Tríceps: 6,
    Piernas: 10,
    Glúteos: 6,
    Abdomen: 6,
  },
};

function getMesocycleStorageKey(username: string): string {
  return `animefit_mesocycle_v1_${(username || 'guest').toLowerCase()}`;
}

export function createDefaultMesocycle(
  focus: MesocycleFocus = 'hipertrofia',
  durationWeeks: 4 | 5 | 6 = 4,
  deloadWeek: number | null = durationWeeks
): MesocycleState {
  const names: Record<MesocycleFocus, string> = {
    hipertrofia: 'Bloque Hipertrofia',
    fuerza: 'Bloque Fuerza Base',
    definicion: 'Bloque Definición',
  };
  return {
    name: names[focus],
    focus,
    durationWeeks,
    startedAt: new Date().toISOString(),
    weeklyTargetSets: { ...DEFAULT_MESO_TARGETS[focus] },
    deloadWeek,
  };
}

export function getMesocycleProgress(
  meso: MesocycleState | null,
  nowMs = Date.now()
): { currentWeek: number; elapsedDays: number; pct: number; isDeloadWeek: boolean } | null {
  if (!meso) return null;
  const startTs = Date.parse(meso.startedAt);
  const elapsedDays = Number.isFinite(startTs)
    ? Math.max(0, Math.floor((nowMs - startTs) / (24 * 3600 * 1000)))
    : 0;
  const currentWeek = Math.min(meso.durationWeeks, Math.floor(elapsedDays / 7) + 1);
  const pct = Math.min(
    100,
    Math.round(((elapsedDays + 1) / (meso.durationWeeks * 7)) * 100)
  );
  const isDeloadWeek =
    typeof meso.deloadWeek === 'number' && meso.deloadWeek === currentWeek;
  return { currentWeek, elapsedDays, pct, isDeloadWeek };
}

export function loadMesocycleState(username: string): MesocycleState | null {
  try {
    const raw = window.localStorage.getItem(getMesocycleStorageKey(username));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as MesocycleState;
    if (!parsed || !parsed.startedAt || !parsed.durationWeeks) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveMesocycleState(username: string, state: MesocycleState | null): void {
  try {
    const key = getMesocycleStorageKey(username);
    if (!state) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(state));
    }
  } catch {
    // ignore storage errors
  }
}

// === 1RM Trend Series (last 90 days) ===
export interface OneRmTrendPoint {
  dateIso: string;
  label: string;
  oneRmKg: number;
  weightKg: number;
  reps: number;
}

export function buildOneRmTrendSeries(
  user: UserProfile,
  exId: string,
  exNameHint?: string,
  daysBack = 90
): OneRmTrendPoint[] {
  const cutoff = Date.now() - daysBack * 24 * 3600 * 1000;
  const targetNorm = (exNameHint || getExerciseById(exId, user)?.name || '')
    .trim()
    .toLowerCase();

  const points: OneRmTrendPoint[] = [];
  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts) || ts < cutoff) continue;
    let bestEst = 0;
    let bestW = 0;
    let bestR = 0;
    for (const exItem of entry.exercises || []) {
      const nameLower = (
        exItem.exName ||
        getExerciseById(exItem.exId, user)?.name ||
        ''
      )
        .trim()
        .toLowerCase();
      if (exItem.exId !== exId && (!targetNorm || nameLower !== targetNorm)) {
        continue;
      }
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w <= 0 || r <= 0) continue;
        const est = calculateEstimated1RM(w, r);
        if (est > bestEst) {
          bestEst = est;
          bestW = w;
          bestR = r;
        }
      }
    }
    if (bestEst > 0) {
      const d = new Date(ts);
      points.push({
        dateIso: entry.date,
        label: `${d.getDate()}/${d.getMonth() + 1}`,
        oneRmKg: bestEst,
        weightKg: bestW,
        reps: bestR,
      });
    }
  }
  return points.sort((a, b) => Date.parse(a.dateIso) - Date.parse(b.dateIso));
}

// === Share / Import Routines by 5-char code ===
export async function shareRoutineByCode(
  routine: Routine,
  author: string
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(apiUrl('/api/routines/share'), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'animefit',
      },
      body: JSON.stringify({
        routine: {
          name: routine.name,
          author,
          exercises: routine.exercises.map((ex) => ({
            exId: ex.exId,
            sets: ex.sets,
            targetReps: ex.targetReps || '',
            plannedSets: ex.plannedSets,
            supersetGroup: ex.supersetGroup,
          })),
        },
      }),
    });
    const data = (await res.json()) as { ok?: boolean; code?: string; error?: string };
    if (!res.ok || !data.code) {
      return { ok: false, error: data.error || 'No se pudo generar el código.' };
    }
    return { ok: true, code: data.code };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}

export async function fetchSharedRoutineByCode(
  rawCode: string
): Promise<{ ok: true; routine: Omit<Routine, 'id' | 'published' | 'likes'> } | { ok: false; error: string }> {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length < 4 || code.length > 8) {
    return { ok: false, error: 'Ingresa un código válido (ej. K8M2P).' };
  }
  try {
    const res = await fetch(apiUrl(`/api/routines/share/${encodeURIComponent(code)}`));
    const data = (await res.json()) as {
      ok?: boolean;
      routine?: Omit<Routine, 'id' | 'published' | 'likes'>;
      error?: string;
    };
    if (!res.ok || !data.routine) {
      return { ok: false, error: data.error || 'Código no encontrado.' };
    }
    return { ok: true, routine: data.routine };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor.' };
  }
}

// === Relative Strength (x BW) ===
export interface RelativeStrengthInfo {
  ratio: number;
  label: string;
  tierLabel: string | null;
}

export function computeRelativeStrength(
  oneRmKg: number,
  bodyWeightKg?: number | null,
  exerciseName?: string
): RelativeStrengthInfo | null {
  const bw = Number(bodyWeightKg) || 0;
  const rm = Number(oneRmKg) || 0;
  if (bw < 30 || rm <= 0) return null;
  const ratio = Math.round((rm / bw) * 100) / 100;
  const label = `${ratio.toFixed(2)}x BW`;

  let tierLabel: string | null = null;
  const lower = (exerciseName || '').toLowerCase();
  if (lower.includes('sentadilla') && !lower.includes('búlgara') && !lower.includes('bulgara')) {
    tierLabel = ratio >= 2.0 ? 'Élite' : ratio >= 1.5 ? 'Avanzado' : ratio >= 1.0 ? 'Intermedio' : 'Base';
  } else if (lower.includes('peso muerto')) {
    tierLabel = ratio >= 2.25 ? 'Élite' : ratio >= 1.75 ? 'Avanzado' : ratio >= 1.25 ? 'Intermedio' : 'Base';
  } else if (lower.includes('press banca') || lower.includes('press de banca')) {
    tierLabel = ratio >= 1.5 ? 'Élite' : ratio >= 1.15 ? 'Avanzado' : ratio >= 0.8 ? 'Intermedio' : 'Base';
  } else if (lower.includes('press militar') || lower.includes('press hombro')) {
    tierLabel = ratio >= 0.95 ? 'Élite' : ratio >= 0.7 ? 'Avanzado' : ratio >= 0.5 ? 'Intermedio' : 'Base';
  }
  return { ratio, label, tierLabel };
}

// === Superset / Biserie Slot Labels (A1, A2, B1, B2...) ===
export function buildSupersetSlotLabels(
  exercises: Array<{ supersetGroup?: string }>
): Record<number, { group: string; slotCode: string }> {
  const counts: Record<string, number> = {};
  const prefixMap: Record<string, string> = {
    'Sup. A': 'A',
    'Sup. B': 'B',
    Circuito: 'C',
  };
  const out: Record<number, { group: string; slotCode: string }> = {};
  exercises.forEach((ex, idx) => {
    const g = ex.supersetGroup || '';
    if (!g) return;
    counts[g] = (counts[g] || 0) + 1;
    const prefix = prefixMap[g] || 'S';
    out[idx] = { group: g, slotCode: `${prefix}${counts[g]}` };
  });
  return out;
}

// === PR Timeline (all-time milestones per exercise) ===
export interface PrTimelineMilestone {
  dateIso: string;
  dateLabel: string;
  kind: 'first' | 'one_rm_pr' | 'volume_pr';
  title: string;
  weightKg: number;
  reps: number;
  oneRmKg: number;
  volumeKg: number;
}

export function buildExercisePrTimeline(
  user: UserProfile,
  exId: string,
  exNameHint?: string
): PrTimelineMilestone[] {
  const targetNorm = (exNameHint || getExerciseById(exId, user)?.name || '')
    .trim()
    .toLowerCase();

  const sortedHistory = [...(user.history || [])]
    .filter((h) => Number.isFinite(Date.parse(h.date)))
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('es-ES', {
      day: 'numeric',
      month: 'short',
      year: '2-digit',
    });
  };

  let seenFirst = false;
  let bestOneRm = 0;
  let bestVolume = 0;
  let bestVolumeMilestone: PrTimelineMilestone | null = null;
  const milestones: PrTimelineMilestone[] = [];

  for (const entry of sortedHistory) {
    let sessionBestSet: { w: number; r: number; oneRm: number } | null = null;
    let sessionTopVolSet: { w: number; r: number; vol: number; oneRm: number } | null = null;

    for (const exItem of entry.exercises || []) {
      const nameLower = (
        exItem.exName ||
        getExerciseById(exItem.exId, user)?.name ||
        ''
      )
        .trim()
        .toLowerCase();
      if (exItem.exId !== exId && (!targetNorm || nameLower !== targetNorm)) {
        continue;
      }
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (w <= 0 || r <= 0) continue;
        const oneRm = calculateEstimated1RM(w, r);
        const vol = Math.round(w * r);
        if (!sessionBestSet || oneRm > sessionBestSet.oneRm) {
          sessionBestSet = { w, r, oneRm };
        }
        if (!sessionTopVolSet || vol > sessionTopVolSet.vol) {
          sessionTopVolSet = { w, r, vol, oneRm };
        }
      }
    }

    if (sessionBestSet) {
      if (!seenFirst) {
        seenFirst = true;
        bestOneRm = sessionBestSet.oneRm;
        milestones.push({
          dateIso: entry.date,
          dateLabel: formatDate(entry.date),
          kind: 'first',
          title: 'Primer registro',
          weightKg: sessionBestSet.w,
          reps: sessionBestSet.r,
          oneRmKg: sessionBestSet.oneRm,
          volumeKg: Math.round(sessionBestSet.w * sessionBestSet.r),
        });
      } else if (sessionBestSet.oneRm > bestOneRm) {
        bestOneRm = sessionBestSet.oneRm;
        milestones.push({
          dateIso: entry.date,
          dateLabel: formatDate(entry.date),
          kind: 'one_rm_pr',
          title: 'Nuevo PR 1RM estimado',
          weightKg: sessionBestSet.w,
          reps: sessionBestSet.r,
          oneRmKg: sessionBestSet.oneRm,
          volumeKg: Math.round(sessionBestSet.w * sessionBestSet.r),
        });
      }
    }

    if (sessionTopVolSet && sessionTopVolSet.vol > bestVolume) {
      bestVolume = sessionTopVolSet.vol;
      bestVolumeMilestone = {
        dateIso: entry.date,
        dateLabel: formatDate(entry.date),
        kind: 'volume_pr',
        title: 'Mejor serie por volumen',
        weightKg: sessionTopVolSet.w,
        reps: sessionTopVolSet.r,
        oneRmKg: sessionTopVolSet.oneRm,
        volumeKg: sessionTopVolSet.vol,
      };
    }
  }

  if (bestVolumeMilestone) {
    const dup = milestones.some(
      (m) =>
        m.dateIso === bestVolumeMilestone!.dateIso &&
        m.weightKg === bestVolumeMilestone!.weightKg &&
        m.reps === bestVolumeMilestone!.reps
    );
    if (!dup) {
      milestones.push(bestVolumeMilestone);
    } else {
      const idx = milestones.findIndex(
        (m) =>
          m.dateIso === bestVolumeMilestone!.dateIso &&
          m.weightKg === bestVolumeMilestone!.weightKg &&
          m.reps === bestVolumeMilestone!.reps
      );
      if (idx >= 0 && milestones[idx].kind === 'one_rm_pr') {
        milestones[idx] = {
          ...milestones[idx],
          title: 'PR 1RM y mejor volumen',
        };
      }
    }
  }

  return milestones.sort((a, b) => Date.parse(b.dateIso) - Date.parse(a.dateIso));
}

// === Joint Discomfort / Pain Log (isolated localStorage) ===
export type JointId =
  | 'hombro'
  | 'rodilla'
  | 'lumbar'
  | 'codo'
  | 'muneca'
  | 'cadera';

export const JOINT_META: Record<JointId, { id: JointId; label: string }> = {
  hombro: { id: 'hombro', label: 'Hombro' },
  rodilla: { id: 'rodilla', label: 'Rodilla' },
  lumbar: { id: 'lumbar', label: 'Lumbar' },
  codo: { id: 'codo', label: 'Codo' },
  muneca: { id: 'muneca', label: 'Muñeca' },
  cadera: { id: 'cadera', label: 'Cadera' },
};

export const MUSCLE_RELATED_JOINTS: Record<ExerciseMuscle, JointId[]> = {
  Pecho: ['hombro', 'codo', 'muneca'],
  Hombros: ['hombro', 'codo', 'muneca'],
  Tríceps: ['codo', 'hombro', 'muneca'],
  Bíceps: ['codo', 'muneca', 'hombro'],
  Espalda: ['lumbar', 'hombro', 'codo'],
  Piernas: ['rodilla', 'cadera', 'lumbar'],
  Glúteos: ['cadera', 'lumbar', 'rodilla'],
  Abdomen: ['lumbar', 'cadera'],
  Cardio: ['rodilla', 'cadera', 'lumbar'],
};

export interface JointAlertEntry {
  joint: JointId;
  exId: string;
  exName: string;
  dateIso: string;
  severity: 'leve' | 'media';
}

function getJointAlertsStorageKey(username: string): string {
  return `animefit_joint_alerts_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadJointAlerts(username: string): JointAlertEntry[] {
  try {
    const raw = window.localStorage.getItem(getJointAlertsStorageKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as JointAlertEntry[]) : [];
  } catch {
    return [];
  }
}

export function saveJointAlerts(username: string, alerts: JointAlertEntry[]): void {
  try {
    window.localStorage.setItem(
      getJointAlertsStorageKey(username),
      JSON.stringify(alerts.slice(-40))
    );
  } catch {
    // ignore storage errors
  }
}

export function getRecentJointAlertForExercise(
  alerts: JointAlertEntry[],
  exId: string,
  muscle: ExerciseMuscle,
  nowMs = Date.now()
): JointAlertEntry | null {
  const maxAgeMs = 14 * 24 * 3600 * 1000;
  const related = new Set(MUSCLE_RELATED_JOINTS[muscle] || []);
  const matching = alerts
    .filter((a) => {
      const ts = Date.parse(a.dateIso);
      if (!Number.isFinite(ts) || nowMs - ts > maxAgeMs) return false;
      return a.exId === exId || related.has(a.joint);
    })
    .sort((a, b) => Date.parse(b.dateIso) - Date.parse(a.dateIso));
  return matching[0] || null;
}

// === Warmup & Mobility Checklist ===
export interface WarmupPrepStep {
  id: string;
  label: string;
  duration: string;
  group: string;
}

const MUSCLE_MOBILITY_STEPS: Partial<Record<ExerciseMuscle, WarmupPrepStep[]>> = {
  Pecho: [
    { id: 'mob_band_pull', label: 'Band pull-aparts o retracción escapular', duration: '2×12', group: 'Pecho/Hombros' },
    { id: 'mob_shoulder_rot', label: 'Rotaciones externas de hombro', duration: '2×10', group: 'Hombros' },
  ],
  Hombros: [
    { id: 'mob_shoulder_circ', label: 'Círculos suaves y dislocaciones con palo/banda', duration: '60s', group: 'Hombros' },
    { id: 'mob_face_pull', label: 'Activación ligera de manguito rotador', duration: '2×10', group: 'Hombros' },
  ],
  Espalda: [
    { id: 'mob_cat_cow', label: 'Gato-camello y movilidad torácica', duration: '60s', group: 'Espalda' },
    { id: 'mob_scap_hang', label: 'Depresiones escapulares colgado o en polea', duration: '2×10', group: 'Espalda' },
  ],
  Piernas: [
    { id: 'mob_hip_90', label: 'Movilidad de cadera 90/90', duration: '60s', group: 'Cadera' },
    { id: 'mob_ankle_rock', label: 'Balanceo de tobillo contra pared', duration: '10/lado', group: 'Tobillos' },
    { id: 'mob_bw_squat', label: 'Sentadilla profunda con pausa al aire', duration: '2×8', group: 'Piernas' },
  ],
  Glúteos: [
    { id: 'mob_glute_bridge', label: 'Puente de glúteo con pausa de 2s', duration: '2×12', group: 'Glúteos' },
    { id: 'mob_hip_90_g', label: 'Aperturas de cadera 90/90', duration: '60s', group: 'Cadera' },
  ],
  Bíceps: [
    { id: 'mob_wrist_b', label: 'Movilidad suave de muñecas y codos', duration: '45s', group: 'Brazos' },
  ],
  Tríceps: [
    { id: 'mob_wrist_t', label: 'Movilidad de muñecas y extensión suave de codo', duration: '45s', group: 'Brazos' },
  ],
  Abdomen: [
    { id: 'mob_deadbug', label: 'Activación de core (dead bug o plancha corta)', duration: '45s', group: 'Core' },
  ],
};

export function buildWarmupChecklistForMuscles(
  muscles: ExerciseMuscle[]
): WarmupPrepStep[] {
  const uniqueMuscles = Array.from(new Set(muscles));
  const steps: WarmupPrepStep[] = [
    {
      id: 'gen_pulse',
      label: 'Cardio suave para subir temperatura (cinta, bici o jumping jacks)',
      duration: '2–3 min',
      group: 'General',
    },
  ];
  const seen = new Set<string>(['gen_pulse']);
  for (const m of uniqueMuscles) {
    const list = MUSCLE_MOBILITY_STEPS[m] || [];
    for (const st of list) {
      if (seen.has(st.id)) continue;
      seen.add(st.id);
      steps.push(st);
      if (steps.length >= 6) return steps;
    }
  }
  if (steps.length === 1) {
    steps.push({
      id: 'gen_joint',
      label: 'Rotaciones articulares suaves (cuello, hombros, cadera y rodillas)',
      duration: '90s',
      group: 'General',
    });
  }
  return steps;
}

// === Daily Energy Log (1-5) & Sleep/Energy vs Performance ===
export type DailyEnergyMap = Record<string, number>; // dateKey (YYYY-MM-DD) -> 1..5

function getEnergyStorageKey(username: string): string {
  return `animefit_energy_log_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadDailyEnergyMap(username: string): DailyEnergyMap {
  try {
    const raw = window.localStorage.getItem(getEnergyStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as DailyEnergyMap) : {};
  } catch {
    return {};
  }
}

export function saveDailyEnergyMap(username: string, map: DailyEnergyMap): void {
  try {
    const keys = Object.keys(map).sort().slice(-60);
    const trimmed: DailyEnergyMap = {};
    for (const k of keys) trimmed[k] = map[k];
    window.localStorage.setItem(getEnergyStorageKey(username), JSON.stringify(trimmed));
  } catch {
    // ignore storage errors
  }
}

function toLocalDateKey(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export interface SleepPerfPoint {
  dateKey: string;
  label: string;
  sleepHours: number;
  energyLevel: number; // 0 = not logged, 1..5
  volumeKg: number;
  prCount: number;
  avgRir: number | null;
  trained: boolean;
}

export interface SleepPerfSummary {
  points: SleepPerfPoint[];
  trainedWithSleepCount: number;
  avgVolHighSleep: number | null;
  avgVolLowSleep: number | null;
  prRateHighSleep: number | null;
  prRateLowSleep: number | null;
  insight: string;
}

export function computeSleepEnergyVsPerformance(
  user: UserProfile,
  energyMap: DailyEnergyMap,
  daysBack = 14
): SleepPerfSummary {
  const logs = user.wellness?.logs || {};
  const byDate = new Map<
    string,
    { volumeKg: number; prCount: number; rirSum: number; rirCount: number; trained: boolean }
  >();

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts)) continue;
    const key = toLocalDateKey(new Date(ts));
    const cur = byDate.get(key) || {
      volumeKg: 0,
      prCount: 0,
      rirSum: 0,
      rirCount: 0,
      trained: false,
    };
    cur.trained = true;
    cur.volumeKg += Math.max(0, Number(entry.volume) || 0);
    for (const exItem of entry.exercises || []) {
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        if (s.isPR || s.isOneRmPR) cur.prCount += 1;
        if (s.rir !== undefined && s.rir !== '') {
          const r = Number(s.rir);
          if (Number.isFinite(r) && r >= 0 && r <= 5) {
            cur.rirSum += r;
            cur.rirCount += 1;
          }
        }
      }
    }
    byDate.set(key, cur);
  }

  const points: SleepPerfPoint[] = [];
  for (let i = daysBack - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = toLocalDateKey(d);
    const wLog = logs[key];
    const perf = byDate.get(key);
    points.push({
      dateKey: key,
      label: i === 0 ? 'Hoy' : `${d.getDate()}/${d.getMonth() + 1}`,
      sleepHours: wLog ? Math.max(0, Number(wLog.sleepHours) || 0) : 0,
      energyLevel: energyMap[key] || 0,
      volumeKg: perf ? Math.round(perf.volumeKg) : 0,
      prCount: perf ? perf.prCount : 0,
      avgRir:
        perf && perf.rirCount > 0
          ? Math.round((perf.rirSum / perf.rirCount) * 10) / 10
          : null,
      trained: Boolean(perf?.trained),
    });
  }

  const trainedWithSleep = points.filter((p) => p.trained && p.sleepHours > 0);
  const highSleep = trainedWithSleep.filter((p) => p.sleepHours >= 7);
  const lowSleep = trainedWithSleep.filter((p) => p.sleepHours < 6.5);

  const avg = (arr: number[]) =>
    arr.length > 0 ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : null;
  const pct = (count: number, total: number) =>
    total > 0 ? Math.round((count / total) * 100) : null;

  const avgVolHighSleep = avg(highSleep.map((p) => p.volumeKg));
  const avgVolLowSleep = avg(lowSleep.map((p) => p.volumeKg));
  const prRateHighSleep = pct(
    highSleep.filter((p) => p.prCount > 0).length,
    highSleep.length
  );
  const prRateLowSleep = pct(
    lowSleep.filter((p) => p.prCount > 0).length,
    lowSleep.length
  );

  let insight =
    'Registra tus horas de sueño y nivel de energía los días que entrenes para detectar cómo afectan tus marcas.';
  if (highSleep.length > 0 && lowSleep.length > 0 && avgVolHighSleep && avgVolLowSleep) {
    const diffPct = Math.round(
      ((avgVolHighSleep - avgVolLowSleep) / Math.max(1, avgVolLowSleep)) * 100
    );
    if (diffPct >= 8) {
      insight = `Con ≥7h de sueño mueves ~${diffPct}% más volumen por sesión que cuando duermes menos de 6.5h.`;
    } else if (diffPct <= -8) {
      insight = `Tus sesiones recientes con <6.5h tuvieron buen volumen, pero prioriza dormir ≥7h para sostener recuperación y PRs.`;
    } else {
      insight = `Tu volumen se mantiene estable entre días de buen y bajo descanso. Observa tu tasa de PRs y RIR.`;
    }
  } else if (highSleep.length >= 2) {
    const prs = highSleep.filter((p) => p.prCount > 0).length;
    insight = `En tus últimas ${highSleep.length} sesiones con ≥7h de sueño lograste PR en ${prs} de ellas.`;
  } else if (trainedWithSleep.length === 1) {
    insight = 'Ya hay 1 sesión cruzada con descanso. Suma un par más para ver tendencias claras.';
  }

  return {
    points,
    trainedWithSleepCount: trainedWithSleep.length,
    avgVolHighSleep,
    avgVolLowSleep,
    prRateHighSleep,
    prRateLowSleep,
    insight,
  };
}

// === Routine Weekday Assignment (0=Dom, 1=Lun .. 6=Sáb) ===
export interface WeekdayOption {
  id: number;
  short: string;
  full: string;
}

export const WEEKDAY_OPTIONS: WeekdayOption[] = [
  { id: 1, short: 'Lun', full: 'Lunes' },
  { id: 2, short: 'Mar', full: 'Martes' },
  { id: 3, short: 'Mié', full: 'Miércoles' },
  { id: 4, short: 'Jue', full: 'Jueves' },
  { id: 5, short: 'Vie', full: 'Viernes' },
  { id: 6, short: 'Sáb', full: 'Sábado' },
  { id: 0, short: 'Dom', full: 'Domingo' },
];

const WEEKDAY_ORDER = new Map<number, number>(
  WEEKDAY_OPTIONS.map((opt, idx) => [opt.id, idx])
);

export function normalizeAssignedDays(days?: number[] | null): number[] {
  if (!Array.isArray(days)) return [];
  const unique = new Set<number>();
  for (const raw of days) {
    const n = Number(raw);
    if (Number.isInteger(n) && n >= 0 && n <= 6) {
      unique.add(n);
    }
  }
  return Array.from(unique).sort(
    (a, b) => (WEEKDAY_ORDER.get(a) ?? 99) - (WEEKDAY_ORDER.get(b) ?? 99)
  );
}

export function getWeekdayLabel(dayId: number): WeekdayOption {
  return (
    WEEKDAY_OPTIONS.find((opt) => opt.id === dayId) || {
      id: dayId,
      short: '—',
      full: 'Hoy',
    }
  );
}

export function formatAssignedDaysLabel(days?: number[] | null): string {
  const normalized = normalizeAssignedDays(days);
  if (normalized.length === 0) return '';
  if (normalized.length === 7) return 'Todos los días';
  return normalized.map((d) => getWeekdayLabel(d).short).join(' · ');
}

export function toggleDayInAssignedDays(
  days: number[] | null | undefined,
  dayId: number
): number[] {
  const current = normalizeAssignedDays(days);
  if (current.includes(dayId)) {
    return current.filter((d) => d !== dayId);
  }
  return normalizeAssignedDays([...current, dayId]);
}

export function getRoutinesForDay(
  routines: Routine[] | null | undefined,
  dayId: number
): Routine[] {
  if (!Array.isArray(routines)) return [];
  return routines.filter((r) => normalizeAssignedDays(r.assignedDays).includes(dayId));
}

// === Per-Exercise Plateau Detection & Deload Suggestions ===
export interface ExercisePlateauInfo {
  exId: string;
  exName: string;
  muscle: ExerciseMuscle;
  stalledSessions: number;
  lastBestWeightKg: number;
  lastBestReps: number;
  lastBestOneRmKg: number;
  referenceDateIso: string;
  lastDateIso: string;
  severity: 'watch' | 'plateau';
  suggestedDeloadWeightKg: number;
  recommendation: string;
}

interface SessionPerfSnapshot {
  dateIso: string;
  ts: number;
  bestWeight: number;
  bestRepsAtMaxWeight: number;
  bestOneRm: number;
}

function roundToStep(value: number, step: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value / step) * step;
}

function analyzeSnapshotsForPlateau(
  exId: string,
  exName: string,
  muscle: ExerciseMuscle,
  snapshots: SessionPerfSnapshot[],
  minSessions: number
): ExercisePlateauInfo | null {
  if (snapshots.length < minSessions) return null;
  const sorted = [...snapshots].sort((a, b) => a.ts - b.ts);

  // Walk backwards from most recent session to find the latest session that set a new peak
  // (either higher 1RM by >= 0.5 kg, higher top weight, or more reps at >= top weight).
  let peakIdx = sorted.length - 1;
  let runningMaxOneRm = 0;
  let runningMaxWeight = 0;
  let runningMaxRepsAtTop = 0;
  let lastProgressIdx = 0;

  for (let i = 0; i < sorted.length; i += 1) {
    const cur = sorted[i];
    const beatOneRm = cur.bestOneRm >= runningMaxOneRm + 0.5;
    const beatWeight = cur.bestWeight >= runningMaxWeight + 0.25;
    const beatRepsSameWeight =
      Math.abs(cur.bestWeight - runningMaxWeight) < 0.25 &&
      cur.bestRepsAtMaxWeight > runningMaxRepsAtTop;

    if (i === 0 || beatOneRm || beatWeight || beatRepsSameWeight) {
      lastProgressIdx = i;
      if (cur.bestOneRm > runningMaxOneRm) runningMaxOneRm = cur.bestOneRm;
      if (cur.bestWeight > runningMaxWeight) {
        runningMaxWeight = cur.bestWeight;
        runningMaxRepsAtTop = cur.bestRepsAtMaxWeight;
      } else if (
        Math.abs(cur.bestWeight - runningMaxWeight) < 0.25 &&
        cur.bestRepsAtMaxWeight > runningMaxRepsAtTop
      ) {
        runningMaxRepsAtTop = cur.bestRepsAtMaxWeight;
      }
      peakIdx = i;
    }
  }

  // Number of consecutive recent sessions strictly AFTER the last progress session
  // plus count the stuck baseline once stalledSessions >= minSessions - 1
  const sessionsSinceProgress = sorted.length - 1 - lastProgressIdx;
  if (sessionsSinceProgress < minSessions - 1) return null;

  const stalledSessions = sessionsSinceProgress + 1;
  const ref = sorted[peakIdx];
  const latest = sorted[sorted.length - 1];
  const suggestedDeloadWeightKg =
    ref.bestWeight > 0 ? Math.max(0, roundToStep(ref.bestWeight * 0.9, 2.5)) : 0;
  const severity: 'watch' | 'plateau' = stalledSessions >= 4 ? 'plateau' : 'watch';

  const recommendation =
    severity === 'plateau'
      ? suggestedDeloadWeightKg > 0
        ? `Descarga 1 semana al 90% (${suggestedDeloadWeightKg} kg) con -1/-2 series y RIR 3, luego retoma.`
        : 'Haz 1 semana de descarga con -1/-2 series y RIR 3–4 para recuperar frescura.'
      : suggestedDeloadWeightKg > 0
      ? `Prueba sumar +1 rep con ${ref.bestWeight} kg o bajar 1 serie con RIR 2 antes de subir carga.`
      : 'Prueba sumar +1 rep controlada o ajustar el descanso antes de forzar más carga.';

  return {
    exId,
    exName,
    muscle,
    stalledSessions,
    lastBestWeightKg: ref.bestWeight,
    lastBestReps: ref.bestRepsAtMaxWeight,
    lastBestOneRmKg: ref.bestOneRm,
    referenceDateIso: ref.dateIso,
    lastDateIso: latest.dateIso,
    severity,
    suggestedDeloadWeightKg,
    recommendation,
  };
}

export function detectExercisePlateaus(
  user: UserProfile,
  options?: { minSessions?: number; maxItems?: number }
): ExercisePlateauInfo[] {
  const minSessions = Math.max(3, options?.minSessions ?? 3);
  const maxItems = Math.max(1, options?.maxItems ?? 6);
  const groups = new Map<
    string,
    { exId: string; exName: string; muscle: ExerciseMuscle; snapshots: SessionPerfSnapshot[] }
  >();

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts)) continue;
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      if (!def || def.isCardio) continue;
      let bestWeight = 0;
      let bestRepsAtMaxWeight = 0;
      let bestOneRm = 0;
      let validSetCount = 0;

      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (r <= 0) continue;
        if (!def.isBodyweight && w <= 0) continue;
        validSetCount += 1;
        const effectiveW = def.isBodyweight ? Math.max(0, w) : w;
        const est = def.isBodyweight ? r : calculateEstimated1RM(effectiveW, r);
        if (est > bestOneRm) bestOneRm = est;
        if (effectiveW > bestWeight) {
          bestWeight = effectiveW;
          bestRepsAtMaxWeight = r;
        } else if (
          Math.abs(effectiveW - bestWeight) < 0.01 &&
          r > bestRepsAtMaxWeight
        ) {
          bestRepsAtMaxWeight = r;
        }
      }

      if (validSetCount === 0) continue;
      const key = (exItem.exName || def.name || exItem.exId).trim().toLowerCase();
      let g = groups.get(key);
      if (!g) {
        g = {
          exId: exItem.exId,
          exName: def.name || exItem.exName || exItem.exId,
          muscle: def.muscle,
          snapshots: [],
        };
        groups.set(key, g);
      }
      g.snapshots.push({
        dateIso: entry.date,
        ts,
        bestWeight,
        bestRepsAtMaxWeight,
        bestOneRm,
      });
    }
  }

  const results: ExercisePlateauInfo[] = [];
  for (const g of groups.values()) {
    // Only consider exercises trained within the last 45 days
    const latestTs = Math.max(...g.snapshots.map((s) => s.ts));
    if (Date.now() - latestTs > 45 * 24 * 3600 * 1000) continue;
    const found = analyzeSnapshotsForPlateau(
      g.exId,
      g.exName,
      g.muscle,
      g.snapshots,
      minSessions
    );
    if (found) results.push(found);
  }

  return results
    .sort((a, b) => {
      if (b.stalledSessions !== a.stalledSessions) {
        return b.stalledSessions - a.stalledSessions;
      }
      return Date.parse(b.lastDateIso) - Date.parse(a.lastDateIso);
    })
    .slice(0, maxItems);
}

export function detectPlateauForExercise(
  user: UserProfile,
  exId: string,
  exNameHint?: string,
  minSessions = 3
): ExercisePlateauInfo | null {
  const def = getExerciseById(exId, user);
  if (!def || def.isCardio) return null;
  const targetNorm = (exNameHint || def.name || '').trim().toLowerCase();
  const snapshots: SessionPerfSnapshot[] = [];

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts)) continue;
    let bestWeight = 0;
    let bestRepsAtMaxWeight = 0;
    let bestOneRm = 0;
    let validSetCount = 0;

    for (const exItem of entry.exercises || []) {
      const nameLower = (
        exItem.exName ||
        getExerciseById(exItem.exId, user)?.name ||
        ''
      )
        .trim()
        .toLowerCase();
      if (exItem.exId !== exId && (!targetNorm || nameLower !== targetNorm)) {
        continue;
      }
      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        const w = Number(s.weight) || 0;
        const r = Number(s.reps) || 0;
        if (r <= 0) continue;
        if (!def.isBodyweight && w <= 0) continue;
        validSetCount += 1;
        const effectiveW = def.isBodyweight ? Math.max(0, w) : w;
        const est = def.isBodyweight ? r : calculateEstimated1RM(effectiveW, r);
        if (est > bestOneRm) bestOneRm = est;
        if (effectiveW > bestWeight) {
          bestWeight = effectiveW;
          bestRepsAtMaxWeight = r;
        } else if (
          Math.abs(effectiveW - bestWeight) < 0.01 &&
          r > bestRepsAtMaxWeight
        ) {
          bestRepsAtMaxWeight = r;
        }
      }
    }

    if (validSetCount > 0) {
      snapshots.push({
        dateIso: entry.date,
        ts,
        bestWeight,
        bestRepsAtMaxWeight,
        bestOneRm,
      });
    }
  }

  return analyzeSnapshotsForPlateau(exId, def.name, def.muscle, snapshots, minSessions);
}

// === 1RM Percentage & Brzycki Helpers ===
export function calculateBrzycki1RM(weight: number, reps: number): number {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps <= 1) return Math.round(weight * 10) / 10;
  if (reps >= 37) return 0;
  const est = weight * (36 / (37 - reps));
  return Math.round(est * 10) / 10;
}

export interface OneRmPercentPreset {
  pct: number;
  repRange: string;
  goal: string;
}

export const ONE_RM_PERCENT_PRESETS: OneRmPercentPreset[] = [
  { pct: 100, repRange: '1 rep', goal: 'Máximo real' },
  { pct: 95, repRange: '1–2 reps', goal: 'Pico fuerza' },
  { pct: 90, repRange: '3–4 reps', goal: 'Fuerza alta' },
  { pct: 85, repRange: '5–6 reps', goal: 'Fuerza' },
  { pct: 80, repRange: '7–8 reps', goal: 'Fuerza/Hip.' },
  { pct: 75, repRange: '9–10 reps', goal: 'Hipertrofia' },
  { pct: 70, repRange: '11–12 reps', goal: 'Hipertrofia' },
  { pct: 65, repRange: '13–15 reps', goal: 'Volumen' },
  { pct: 60, repRange: '15–18 reps', goal: 'Técnica' },
  { pct: 55, repRange: '18–20 reps', goal: 'Calent./Desc.' },
  { pct: 50, repRange: '20+ reps', goal: 'Descarga' },
];

// === Weekly Streak Shield (isolated localStorage, 1 protected day/week) ===
export interface StreakShieldState {
  lastUsedWeekKey: string | null;
  lastUsedDateKey: string | null;
  protectedDates: string[];
}

function getStreakShieldStorageKey(username: string): string {
  return `animefit_streak_shield_v1_${(username || 'guest').toLowerCase()}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = copy.getDay() || 7;
  copy.setDate(copy.getDate() + 4 - dayNum);
  const yearStart = new Date(copy.getFullYear(), 0, 1);
  const weekNo = Math.ceil(((copy.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${copy.getFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function loadStreakShieldState(username: string): StreakShieldState {
  try {
    const raw = window.localStorage.getItem(getStreakShieldStorageKey(username));
    if (!raw) {
      return { lastUsedWeekKey: null, lastUsedDateKey: null, protectedDates: [] };
    }
    const parsed = JSON.parse(raw) as Partial<StreakShieldState>;
    const protectedDates = Array.isArray(parsed.protectedDates)
      ? parsed.protectedDates.filter(
          (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
        )
      : [];
    return {
      lastUsedWeekKey:
        typeof parsed.lastUsedWeekKey === 'string' ? parsed.lastUsedWeekKey : null,
      lastUsedDateKey:
        typeof parsed.lastUsedDateKey === 'string' ? parsed.lastUsedDateKey : null,
      protectedDates: Array.from(new Set(protectedDates)).sort().slice(-24),
    };
  } catch {
    return { lastUsedWeekKey: null, lastUsedDateKey: null, protectedDates: [] };
  }
}

export function saveStreakShieldState(username: string, state: StreakShieldState): void {
  try {
    window.localStorage.setItem(
      getStreakShieldStorageKey(username),
      JSON.stringify({
        ...state,
        protectedDates: Array.from(new Set(state.protectedDates)).sort().slice(-24),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function getLocalCalendarDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getStreakShieldStatus(username: string, now: Date = new Date()) {
  const state = loadStreakShieldState(username);
  const weekKey = getIsoWeekKey(now);
  const todayKey = getLocalCalendarDateKey(now);
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const yesterdayKey = getLocalCalendarDateKey(yesterday);
  const usedThisWeek = state.lastUsedWeekKey === weekKey;
  return {
    state,
    weekKey,
    todayKey,
    yesterdayKey,
    available: !usedThisWeek,
    usedThisWeek,
    todayProtected: state.protectedDates.includes(todayKey),
    yesterdayProtected: state.protectedDates.includes(yesterdayKey),
  };
}

export function activateStreakShieldForDate(
  username: string,
  targetDateKey: string,
  now: Date = new Date()
): { ok: true; state: StreakShieldState } | { ok: false; reason: string } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDateKey)) {
    return { ok: false, reason: 'Fecha inválida.' };
  }
  const current = loadStreakShieldState(username);
  const weekKey = getIsoWeekKey(now);
  if (current.protectedDates.includes(targetDateKey)) {
    return { ok: false, reason: 'Ese día ya está protegido por tu escudo.' };
  }
  if (current.lastUsedWeekKey === weekKey) {
    return {
      ok: false,
      reason: 'Ya usaste tu escudo semanal. Se renueva el próximo lunes.',
    };
  }
  const next: StreakShieldState = {
    lastUsedWeekKey: weekKey,
    lastUsedDateKey: targetDateKey,
    protectedDates: Array.from(new Set([...current.protectedDates, targetDateKey]))
      .sort()
      .slice(-24),
  };
  saveStreakShieldState(username, next);
  return { ok: true, state: next };
}

// === Progress Comparison ("Vs. tu yo de hace 30 / 90 días") ===
export interface LiftComparisonItem {
  exId: string;
  label: string;
  currentOneRmKg: number;
  prevOneRmKg: number;
  deltaKg: number;
}

export interface ProgressPeriodSnapshot {
  sessions: number;
  volumeKg: number;
  effectiveSets: number;
  prsHit: number;
}

export interface ProgressPeriodComparison {
  periodDays: 7 | 30 | 90;
  current: ProgressPeriodSnapshot;
  previous: ProgressPeriodSnapshot;
  basicLifts: LiftComparisonItem[];
  hasPreviousData: boolean;
}

const COMPARISON_BASIC_LIFTS: Array<{
  exId: string;
  label: string;
  nameHint: string;
}> = [
  { exId: 'f_bench_flat', label: 'Press Banca', nameHint: 'press de banca plano con barra' },
  { exId: 'f_back_squat', label: 'Sentadilla', nameHint: 'sentadilla trasera con barra' },
  { exId: 'f_deadlift', label: 'Peso Muerto', nameHint: 'peso muerto convencional con barra' },
  { exId: 'f_ohp_bar', label: 'Press Militar', nameHint: 'press militar de pie con barra' },
  { exId: 'f_bar_row', label: 'Remo c/ Barra', nameHint: 'remo con barra' },
];

export function computeProgressPeriodComparison(
  user: UserProfile,
  periodDays: 7 | 30 | 90,
  nowMs = Date.now()
): ProgressPeriodComparison {
  const dayMs = 24 * 3600 * 1000;
  const curStart = nowMs - periodDays * dayMs;
  const prevStart = nowMs - periodDays * 2 * dayMs;

  const current: ProgressPeriodSnapshot = {
    sessions: 0,
    volumeKg: 0,
    effectiveSets: 0,
    prsHit: 0,
  };
  const previous: ProgressPeriodSnapshot = {
    sessions: 0,
    volumeKg: 0,
    effectiveSets: 0,
    prsHit: 0,
  };

  const curLiftMax = new Map<string, number>();
  const prevLiftMax = new Map<string, number>();

  for (const entry of user.history || []) {
    const ts = Date.parse(entry.date);
    if (!Number.isFinite(ts) || ts < prevStart || ts > nowMs + dayMs) continue;
    const isCurrent = ts >= curStart;
    const bucket = isCurrent ? current : previous;
    const liftMap = isCurrent ? curLiftMax : prevLiftMax;

    bucket.sessions += 1;
    bucket.volumeKg += Math.max(0, Number(entry.volume) || 0);

    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const nameLower = (exItem.exName || def?.name || '').trim().toLowerCase();
      const matchedLift = COMPARISON_BASIC_LIFTS.find(
        (l) => l.exId === exItem.exId || (nameLower && nameLower.includes(l.nameHint))
      );

      for (const s of exItem.sets || []) {
        if (!s.done || s.setType === 'warmup') continue;
        bucket.effectiveSets += 1;
        if (s.isPR || s.isOneRmPR) bucket.prsHit += 1;

        if (matchedLift) {
          const w = Number(s.weight) || 0;
          const r = Number(s.reps) || 0;
          if (w > 0 && r > 0) {
            const est = calculateEstimated1RM(w, r);
            if (est > (liftMap.get(matchedLift.exId) || 0)) {
              liftMap.set(matchedLift.exId, est);
            }
          }
        }
      }
    }
  }

  current.volumeKg = Math.round(current.volumeKg);
  previous.volumeKg = Math.round(previous.volumeKg);

  const basicLifts: LiftComparisonItem[] = [];
  for (const lift of COMPARISON_BASIC_LIFTS) {
    const curVal = curLiftMax.get(lift.exId) || 0;
    const prevVal = prevLiftMax.get(lift.exId) || 0;
    if (curVal > 0 || prevVal > 0) {
      basicLifts.push({
        exId: lift.exId,
        label: lift.label,
        currentOneRmKg: Math.round(curVal * 10) / 10,
        prevOneRmKg: Math.round(prevVal * 10) / 10,
        deltaKg: Math.round((curVal - prevVal) * 10) / 10,
      });
    }
  }

  return {
    periodDays,
    current,
    previous,
    basicLifts,
    hasPreviousData: previous.sessions > 0,
  };
}

// === Post-Workout Session Feelings Log (isolated localStorage) ===
export type SessionFeelingSensation = 'liviano' | 'solido' | 'pesado';

export interface SessionFeelingEntry {
  id: string;
  dateIso: string;
  workoutName: string;
  focusTag: string;
  sensation: SessionFeelingSensation | null;
  mood: number | null; // 1..5
  note: string;
  volumeKg: number;
  setsCount: number;
}

function getSessionFeelingsStorageKey(username: string): string {
  return `animefit_session_feelings_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadSessionFeelings(username: string): SessionFeelingEntry[] {
  try {
    const raw = window.localStorage.getItem(getSessionFeelingsStorageKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e): e is SessionFeelingEntry => Boolean(e && typeof e.id === 'string' && typeof e.dateIso === 'string'))
      .sort((a, b) => Date.parse(b.dateIso) - Date.parse(a.dateIso))
      .slice(0, 40);
  } catch {
    return [];
  }
}

export function saveSessionFeeling(
  username: string,
  entry: SessionFeelingEntry
): SessionFeelingEntry[] {
  const existing = loadSessionFeelings(username).filter((e) => e.id !== entry.id);
  const next = [entry, ...existing]
    .sort((a, b) => Date.parse(b.dateIso) - Date.parse(a.dateIso))
    .slice(0, 40);
  try {
    window.localStorage.setItem(
      getSessionFeelingsStorageKey(username),
      JSON.stringify(next)
    );
  } catch {
    // ignore storage errors
  }
  return next;
}

export function deleteSessionFeeling(
  username: string,
  id: string
): SessionFeelingEntry[] {
  const next = loadSessionFeelings(username).filter((e) => e.id !== id);
  try {
    window.localStorage.setItem(
      getSessionFeelingsStorageKey(username),
      JSON.stringify(next)
    );
  } catch {
    // ignore storage errors
  }
  return next;
}

// === Weekly Muscle Balance (Push vs Pull, Upper vs Lower) ===
export interface WeeklyMuscleBalance {
  pushSets: number;
  pullSets: number;
  upperSets: number;
  lowerSets: number;
  coreSets: number;
  totalSets: number;
  pushPct: number;
  pullPct: number;
  upperPct: number;
  lowerPct: number;
  tip: string;
  balanced: boolean;
}

export function computeWeeklyMuscleBalance(
  user: UserProfile,
  nowMs = Date.now()
): WeeklyMuscleBalance {
  const map = computeMuscleFatigueMap(user, nowMs);
  const pushSets = map.Pecho.sets7d + map.Hombros.sets7d + map['Tríceps'].sets7d;
  const pullSets = map.Espalda.sets7d + map['Bíceps'].sets7d;
  const upperSets = pushSets + pullSets;
  const lowerSets = map.Piernas.sets7d + map['Glúteos'].sets7d;
  const coreSets = map.Abdomen.sets7d;
  const totalSets = upperSets + lowerSets + coreSets;

  const ppTotal = Math.max(1, pushSets + pullSets);
  const ulTotal = Math.max(1, upperSets + lowerSets);
  const pushPct = pushSets + pullSets > 0 ? Math.round((pushSets / ppTotal) * 100) : 50;
  const pullPct = pushSets + pullSets > 0 ? 100 - pushPct : 50;
  const upperPct = upperSets + lowerSets > 0 ? Math.round((upperSets / ulTotal) * 100) : 50;
  const lowerPct = upperSets + lowerSets > 0 ? 100 - upperPct : 50;

  let tip = 'Volumen semanal equilibrado entre empuje, jalón, tren superior e inferior.';
  let balanced = true;

  if (totalSets === 0) {
    tip = 'Completa tu primera sesión de esta semana para ver tu balance muscular.';
  } else if (pushSets >= 8 && pushSets > pullSets * 1.55) {
    balanced = false;
    tip = `Predomina Empuje (${pushSets} vs ${pullSets} series de Jalón). Suma remo o jalones para cuidar hombros y postura.`;
  } else if (pullSets >= 8 && pullSets > pushSets * 1.55) {
    balanced = false;
    tip = `Predomina Jalón (${pullSets} vs ${pushSets} series de Empuje). Equilibra con press de pecho u hombros.`;
  } else if (upperSets >= 12 && (lowerSets === 0 || upperSets > lowerSets * 2.2)) {
    balanced = false;
    tip = `Tren superior lleva ${upperSets} series vs ${lowerSets} de inferior. Añadir una sesión de piernas/glúteos equilibra tu físico.`;
  } else if (lowerSets >= 12 && lowerSets > upperSets * 1.45) {
    balanced = false;
    tip = `Gran carga en piernas/glúteos (${lowerSets} series). Recuerda dar estímulo a espalda y empuje superior.`;
  }

  return {
    pushSets,
    pullSets,
    upperSets,
    lowerSets,
    coreSets,
    totalSets,
    pushPct,
    pullPct,
    upperPct,
    lowerPct,
    tip,
    balanced,
  };
}






