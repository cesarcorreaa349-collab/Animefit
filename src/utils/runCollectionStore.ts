import { ANIME_SAGAS } from '../data/sagasCatalog';
import type { RoomSkillSlot } from '../data/roomVisualCatalog';
import type { RiskPactId } from './roomTowerTypes';
import { toLocalDateKey } from './animefit';

const COLLECTION_META_KEY_PREFIX = 'animefit_collection_meta_v1_';

export interface RunSealDef {
  id: string;
  title: string;
  desc: string;
  icon: string;
  accent: string;
  milestoneHint: string;
}

export const RUN_SEALS_CATALOG: RunSealDef[] = [
  {
    id: 'seal_boss_10',
    title: 'Sello del Primer Guardián',
    desc: 'Derrota a un Jefe de Sala/Piso ×10.',
    icon: '🥉',
    accent: '#34D399',
    milestoneHint: 'Jefe 10',
  },
  {
    id: 'seal_boss_20',
    title: 'Sello de Tormenta ×20',
    desc: 'Derrota a un Jefe en la marca ×20.',
    icon: '⚔️',
    accent: '#38BDF8',
    milestoneHint: 'Jefe 20',
  },
  {
    id: 'seal_boss_25',
    title: 'Sello Guardián ×25',
    desc: 'Supera el hito mayor de la Sala/Piso 25.',
    icon: '💠',
    accent: '#2DD4BF',
    milestoneHint: 'Hito 25',
  },
  {
    id: 'seal_boss_50',
    title: 'Sello de Medio Camino',
    desc: 'Vence al Jefe de la Sala/Piso 50.',
    icon: '🔥',
    accent: '#F97316',
    milestoneHint: 'Hito 50',
  },
  {
    id: 'seal_boss_75',
    title: 'Sello de Élite ×75',
    desc: 'Conquista el Piso/Sala 75 ante la élite.',
    icon: '👑',
    accent: '#A855F7',
    milestoneHint: 'Hito 75',
  },
  {
    id: 'seal_boss_100',
    title: 'Sello Supremo 100/100',
    desc: 'Completa los 100 pisos o salas de una saga.',
    icon: '🏆',
    accent: '#FACC15',
    milestoneHint: '100/100',
  },
  {
    id: 'seal_golden_hunter',
    title: 'Cazador Dorado',
    desc: 'Derrota un Cofre/Enemigo Dorado antes de que huya.',
    icon: '💰',
    accent: '#FDE047',
    milestoneHint: 'Dorado',
  },
  {
    id: 'seal_almost_perfect',
    title: 'Pulso de Acero',
    desc: 'Encadena 3 salas seguidas casi perfecto (≤1 golpe recibido).',
    icon: '🛡️',
    accent: '#5EEAD4',
    milestoneHint: 'Racha ×3',
  },
  {
    id: 'seal_awakening',
    title: 'Despertar Interior',
    desc: 'Activa el Modo Despertar en pleno combate.',
    icon: '⚡',
    accent: '#FB7185',
    milestoneHint: 'Despertar',
  },
  {
    id: 'seal_daily_seed',
    title: 'Conquistador del Reto Diario',
    desc: 'Completa al menos 5 salas/pisos en el Reto Diario de semilla fija.',
    icon: '📅',
    accent: '#60A5FA',
    milestoneHint: 'Reto Diario',
  },
];

export type PresetSlotKey = 'farmeo' | 'jefes' | 'pvp';

export interface BuildPresetSlot {
  slotKey: PresetSlotKey;
  label: string;
  charId: string;
  petId: string | null;
  skillSlot: RoomSkillSlot;
  riskPact: RiskPactId;
  updatedAt: number;
}

export interface DailySeedRunRecord {
  bestDailyWave: number;
  dailyCompletions: number;
  lastCompletedDate: string;
  todayDate: string;
  todayBestWave: number;
}

export interface RunCollectionMeta {
  unlockedSeals: string[];
  presets: Partial<Record<PresetSlotKey, BuildPresetSlot>>;
  dailyRecord: DailySeedRunRecord;
  combatQuotesMuted: boolean;
  almostPerfectBest: number;
  goldenChestsCaught: number;
}

export const PRESET_SLOT_META: Array<{
  key: PresetSlotKey;
  defaultLabel: string;
  icon: string;
  accent: string;
}> = [
  { key: 'farmeo', defaultLabel: 'Farmeo', icon: '🍇', accent: '#34D399' },
  { key: 'jefes', defaultLabel: 'Jefes', icon: '👑', accent: '#FACC15' },
  { key: 'pvp', defaultLabel: 'PvP', icon: '⚔️', accent: '#FB7185' },
];

export const DEFAULT_RUN_COLLECTION_META: RunCollectionMeta = {
  unlockedSeals: [],
  presets: {},
  dailyRecord: {
    bestDailyWave: 0,
    dailyCompletions: 0,
    lastCompletedDate: '',
    todayDate: '',
    todayBestWave: 0,
  },
  combatQuotesMuted: false,
  almostPerfectBest: 0,
  goldenChestsCaught: 0,
};

function getStorageKey(username: string): string {
  return `${COLLECTION_META_KEY_PREFIX}${username || 'default'}`;
}

export function loadCollectionMeta(username: string): RunCollectionMeta {
  if (typeof window === 'undefined') return { ...DEFAULT_RUN_COLLECTION_META };
  try {
    const raw = window.localStorage.getItem(getStorageKey(username));
    if (!raw) return { ...DEFAULT_RUN_COLLECTION_META };
    const parsed = JSON.parse(raw) as Partial<RunCollectionMeta>;
    const todayKey = toLocalDateKey(new Date()) || '';
    const dr = parsed.dailyRecord || DEFAULT_RUN_COLLECTION_META.dailyRecord;
    const isSameDay = dr.todayDate === todayKey;
    return {
      unlockedSeals: Array.isArray(parsed.unlockedSeals) ? parsed.unlockedSeals : [],
      presets: parsed.presets && typeof parsed.presets === 'object' ? parsed.presets : {},
      dailyRecord: {
        bestDailyWave: Math.max(0, Number(dr.bestDailyWave || 0)),
        dailyCompletions: Math.max(0, Number(dr.dailyCompletions || 0)),
        lastCompletedDate: String(dr.lastCompletedDate || ''),
        todayDate: todayKey,
        todayBestWave: isSameDay ? Math.max(0, Number(dr.todayBestWave || 0)) : 0,
      },
      combatQuotesMuted: Boolean(parsed.combatQuotesMuted),
      almostPerfectBest: Math.max(0, Number(parsed.almostPerfectBest || 0)),
      goldenChestsCaught: Math.max(0, Number(parsed.goldenChestsCaught || 0)),
    };
  } catch {
    return { ...DEFAULT_RUN_COLLECTION_META };
  }
}

export function saveCollectionMeta(username: string, meta: RunCollectionMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(username), JSON.stringify(meta));
  } catch {
    // Safe fallback if storage quota is full
  }
}

export function unlockRunSeals(
  username: string,
  candidateSealIds: string[],
  extras?: {
    almostPerfectStreak?: number;
    goldenChestsCaughtDelta?: number;
  }
): { meta: RunCollectionMeta; newlyUnlocked: RunSealDef[] } {
  const current = loadCollectionMeta(username);
  const existingSet = new Set(current.unlockedSeals);
  const newlyUnlockedIds: string[] = [];
  for (const id of candidateSealIds) {
    if (!existingSet.has(id) && RUN_SEALS_CATALOG.some((s) => s.id === id)) {
      existingSet.add(id);
      newlyUnlockedIds.push(id);
    }
  }
  const next: RunCollectionMeta = {
    ...current,
    unlockedSeals: Array.from(existingSet),
    almostPerfectBest: Math.max(
      current.almostPerfectBest,
      Math.floor(extras?.almostPerfectStreak || 0)
    ),
    goldenChestsCaught:
      current.goldenChestsCaught + Math.max(0, Math.floor(extras?.goldenChestsCaughtDelta || 0)),
  };
  saveCollectionMeta(username, next);
  return {
    meta: next,
    newlyUnlocked: RUN_SEALS_CATALOG.filter((s) => newlyUnlockedIds.includes(s.id)),
  };
}

export function saveBuildPreset(
  username: string,
  slotKey: PresetSlotKey,
  payload: Omit<BuildPresetSlot, 'slotKey' | 'updatedAt'>
): RunCollectionMeta {
  const current = loadCollectionMeta(username);
  const next: RunCollectionMeta = {
    ...current,
    presets: {
      ...current.presets,
      [slotKey]: {
        slotKey,
        label: payload.label,
        charId: payload.charId,
        petId: payload.petId,
        skillSlot: payload.skillSlot,
        riskPact: payload.riskPact,
        updatedAt: Date.now(),
      },
    },
  };
  saveCollectionMeta(username, next);
  return next;
}

export function toggleCombatQuotesMuted(username: string): RunCollectionMeta {
  const current = loadCollectionMeta(username);
  const next: RunCollectionMeta = {
    ...current,
    combatQuotesMuted: !current.combatQuotesMuted,
  };
  saveCollectionMeta(username, next);
  return next;
}

export function recordDailySeedProgress(
  username: string,
  reachedWave: number,
  completedGoalWave = 5
): { meta: RunCollectionMeta; completedTodayNow: boolean } {
  const current = loadCollectionMeta(username);
  const todayKey = toLocalDateKey(new Date()) || '';
  const prevDr = current.dailyRecord;
  const wasCompletedToday = prevDr.lastCompletedDate === todayKey;
  const clearedGoalNow = reachedWave >= completedGoalWave;
  const completedTodayNow = clearedGoalNow && !wasCompletedToday;
  const nextTodayBest =
    prevDr.todayDate === todayKey
      ? Math.max(prevDr.todayBestWave, reachedWave)
      : reachedWave;

  const next: RunCollectionMeta = {
    ...current,
    dailyRecord: {
      bestDailyWave: Math.max(prevDr.bestDailyWave, reachedWave),
      dailyCompletions: prevDr.dailyCompletions + (completedTodayNow ? 1 : 0),
      lastCompletedDate: clearedGoalNow ? todayKey : prevDr.lastCompletedDate,
      todayDate: todayKey,
      todayBestWave: nextTodayBest,
    },
  };
  saveCollectionMeta(username, next);
  return { meta: next, completedTodayNow };
}

/** Deterministic PRNG (Mulberry32) seeded from string */
export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface DailySeedChallengeInfo {
  dateKey: string;
  seedKey: string;
  sagaId: string;
  sagaTitle: string;
  goalWave: number;
  title: string;
  ruleSummary: string;
  weatherBias: 'rain' | 'storm' | 'breeze' | 'sunset';
  enemyAtkMult: number;
  rewardMult: number;
}

const DAILY_RULES_POOL: Array<{
  title: string;
  ruleSummary: string;
  weatherBias: 'rain' | 'storm' | 'breeze' | 'sunset';
  enemyAtkMult: number;
  rewardMult: number;
}> = [
  {
    title: 'Tormenta de Ki',
    ruleSummary: '+40% Frutas · Semilla fija del día · Clima eléctrico',
    weatherBias: 'storm',
    enemyAtkMult: 1.08,
    rewardMult: 1.4,
  },
  {
    title: 'Cacería Bajo Lluvia',
    ruleSummary: '+35% Frutas · Lluvia táctica y orbes veloces',
    weatherBias: 'rain',
    enemyAtkMult: 1.05,
    rewardMult: 1.35,
  },
  {
    title: 'Ocaso de Maestros',
    ruleSummary: '+45% Frutas · Presión intensa hasta la meta',
    weatherBias: 'sunset',
    enemyAtkMult: 1.12,
    rewardMult: 1.45,
  },
  {
    title: 'Brisa Dimensional',
    ruleSummary: '+30% Frutas · Combos ágiles y reflejos precisos',
    weatherBias: 'breeze',
    enemyAtkMult: 1.04,
    rewardMult: 1.3,
  },
];

export function getDailySeedInfo(date = new Date()): DailySeedChallengeInfo {
  const dateKey = toLocalDateKey(date) || '2026-01-01';
  const seedKey = `animefit_daily_${dateKey}`;
  const rng = createSeededRng(seedKey);
  const sagaPool = ANIME_SAGAS.slice(0, Math.max(1, Math.min(4, ANIME_SAGAS.length)));
  const saga = sagaPool[Math.floor(rng() * sagaPool.length)] || ANIME_SAGAS[0];
  const rule =
    DAILY_RULES_POOL[Math.floor(rng() * DAILY_RULES_POOL.length)] || DAILY_RULES_POOL[0];

  return {
    dateKey,
    seedKey,
    sagaId: saga.id,
    sagaTitle: saga.shortTitle,
    goalWave: 5,
    title: rule.title,
    ruleSummary: rule.ruleSummary,
    weatherBias: rule.weatherBias,
    enemyAtkMult: rule.enemyAtkMult,
    rewardMult: rule.rewardMult,
  };
}

export function getAlmostReadyHint(params: {
  bestFloor: number;
  meta: RunCollectionMeta;
  dailyWorkoutActive: boolean;
  dailyCompletedToday: boolean;
  presetCount: number;
  isTorre: boolean;
}): { label: string; tone: 'gold' | 'teal' | 'emerald' } {
  const { bestFloor, meta, dailyWorkoutActive, dailyCompletedToday, presetCount, isTorre } = params;
  const unit = isTorre ? 'Piso' : 'Sala';

  const sealThresholds: Array<{ target: number; id: string; label: string }> = [
    { target: 10, id: 'seal_boss_10', label: `¡A tiro del Jefe 10! Consigue tu 1er sello en ${unit} 10` },
    { target: 20, id: 'seal_boss_20', label: `Casi listo: Sello de Tormenta ×20 te espera en ${unit} 20` },
    { target: 25, id: 'seal_boss_25', label: `¡Solo faltan ${Math.max(1, 25 - bestFloor)} niveles para el Hito ×25!` },
    { target: 50, id: 'seal_boss_50', label: `A ${Math.max(1, 50 - bestFloor)} del Sello de Medio Camino (×50)` },
    { target: 75, id: 'seal_boss_75', label: `A ${Math.max(1, 75 - bestFloor)} del Sello de Élite ×75` },
    { target: 100, id: 'seal_boss_100', label: `Recta final hacia el Sello Supremo 100/100` },
  ];

  for (const s of sealThresholds) {
    if (!meta.unlockedSeals.includes(s.id) && bestFloor >= s.target - 6) {
      return { label: s.label, tone: 'gold' };
    }
  }

  if (!dailyCompletedToday) {
    return {
      label:
        meta.dailyRecord.todayBestWave > 0
          ? `Reto Diario al ${Math.min(100, Math.round((meta.dailyRecord.todayBestWave / 5) * 100))}% (${meta.dailyRecord.todayBestWave}/5) — ¡ciérralo hoy!`
          : 'Reto Diario de semilla fija listo para hoy (meta rápida: 5 oleadas)',
      tone: 'teal',
    };
  }

  if (dailyWorkoutActive) {
    return {
      label: 'Buff de entreno del día cargado · entra con ventaja inicial',
      tone: 'emerald',
    };
  }

  if (presetCount === 0) {
    return {
      label: 'Guarda hasta 3 builds rápidas (Farmeo / Jefes / PvP) para entrar en 1 toque',
      tone: 'teal',
    };
  }

  return {
    label: `Sellos ${meta.unlockedSeals.length}/${RUN_SEALS_CATALOG.length} · Presets listos (${presetCount}/3)`,
    tone: 'gold',
  };
}

const SHORT_INTRO_QUOTES: string[] = [
  '«No pienso retroceder ni un paso.»',
  '«Sube el Ki al límite y rompe el sello.»',
  '«Cada golpe cuenta. Aquí empieza la remontada.»',
  '«Controla el ritmo y castiga el menor descuido.»',
];

const SHORT_FINISHER_QUOTES_WIN: string[] = [
  '«¡Victoria limpia! Tu técnica marcó la diferencia.»',
  '«Dominio total del escenario hasta el último segundo.»',
  '«Otro sello conquistado. El techo sigue subiendo.»',
];

const SHORT_FINISHER_QUOTES_FALL: string[] = [
  '«Caíste de pie. Ajusta tu build y vuelve con todo.»',
  '«Cada intento afina tus reflejos para el siguiente jefe.»',
  '«Gran avance. Estás a un ajuste de romper esa marca.»',
];

export function pickShortCombatQuote(
  kind: 'intro' | 'victory' | 'gameover',
  seedNum: number
): string {
  const pool =
    kind === 'intro'
      ? SHORT_INTRO_QUOTES
      : kind === 'victory'
      ? SHORT_FINISHER_QUOTES_WIN
      : SHORT_FINISHER_QUOTES_FALL;
  const idx = Math.abs(Math.floor(seedNum)) % pool.length;
  return pool[idx] || pool[0];
}
