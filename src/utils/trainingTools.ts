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

export function createDefaultMesocycle(focus: MesocycleFocus = 'hipertrofia', durationWeeks: 4 | 5 | 6 = 4): MesocycleState {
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
  };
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


