import type { UserProfile } from '../types/animefit';

/* ============================================================================
 * 1) TORRE — MODIFICADORES SEMANALES ("CLIMA DE LA TORRE")
 * ============================================================================ */

export interface TowerWeeklyModifier {
  id: string;
  name: string;
  icon: string;
  summary: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  playerDmgMult: number;
  playerMaxHpMult: number;
  startingAuraBonus: number;
  playerCritBonus: number;
  rewardBonusPct: number;
  accentHex: string;
}

export const TOWER_WEEKLY_MODIFIERS: TowerWeeklyModifier[] = [
  {
    id: 'double_gravity',
    name: 'Gravedad Doble',
    icon: '🪐',
    summary: '-12% HP máx. · Enemigos +14% ATK · +20% recompensa',
    enemyHpMult: 1.0,
    enemyAtkMult: 1.14,
    playerDmgMult: 1.05,
    playerMaxHpMult: 0.88,
    startingAuraBonus: 0,
    playerCritBonus: 0,
    rewardBonusPct: 20,
    accentHex: '#A855F7',
  },
  {
    id: 'flash_clash',
    name: 'Choque Relámpago',
    icon: '⚡',
    summary: '+12% Crítico · Enemigos +10% ATK · +25% recompensa',
    enemyHpMult: 1.08,
    enemyAtkMult: 1.1,
    playerDmgMult: 1.08,
    playerMaxHpMult: 1.0,
    startingAuraBonus: 15,
    playerCritBonus: 0.12,
    rewardBonusPct: 25,
    accentHex: '#FACC15',
  },
  {
    id: 'aura_surge',
    name: 'Sobrecarga de Aura',
    icon: '💠',
    summary: 'Inicias +35 Aura · Enemigos +18% HP · +20% recompensa',
    enemyHpMult: 1.18,
    enemyAtkMult: 1.0,
    playerDmgMult: 1.06,
    playerMaxHpMult: 1.0,
    startingAuraBonus: 35,
    playerCritBonus: 0.04,
    rewardBonusPct: 20,
    accentHex: '#38BDF8',
  },
  {
    id: 'floor_fury',
    name: 'Furia del Piso',
    icon: '🔥',
    summary: '+18% Daño propio · Enemigos +22% ATK · +30% recompensa',
    enemyHpMult: 1.06,
    enemyAtkMult: 1.22,
    playerDmgMult: 1.18,
    playerMaxHpMult: 0.94,
    startingAuraBonus: 10,
    playerCritBonus: 0.05,
    rewardBonusPct: 30,
    accentHex: '#F97316',
  },
  {
    id: 'titan_storm',
    name: 'Tormenta de Titanes',
    icon: '⛈️',
    summary: 'Enemigos +24% HP y +10% ATK · +12% Daño · +35% recompensa',
    enemyHpMult: 1.24,
    enemyAtkMult: 1.1,
    playerDmgMult: 1.12,
    playerMaxHpMult: 1.0,
    startingAuraBonus: 20,
    playerCritBonus: 0.06,
    rewardBonusPct: 35,
    accentHex: '#EF4444',
  },
];

export function getIsoWeekKey(now = new Date()): string {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getCurrentWeeklyTowerModifier(now = new Date()): {
  weekKey: string;
  modifier: TowerWeeklyModifier;
} {
  const weekKey = getIsoWeekKey(now);
  const weekNum = Number(weekKey.split('-W')[1] || 1);
  const idx = Math.abs(weekNum - 1) % TOWER_WEEKLY_MODIFIERS.length;
  return { weekKey, modifier: TOWER_WEEKLY_MODIFIERS[idx] };
}

export interface TowerWeeklyRecord {
  weekKey: string;
  bestFloor: number;
  runsCount: number;
  modifierName: string;
}

function getWeeklyTowerKey(username: string): string {
  return `animefit_tower_weekly_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadTowerWeeklyRecord(username: string): TowerWeeklyRecord {
  const { weekKey, modifier } = getCurrentWeeklyTowerModifier();
  try {
    const raw = window.localStorage.getItem(getWeeklyTowerKey(username));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TowerWeeklyRecord>;
      if (parsed && parsed.weekKey === weekKey) {
        return {
          weekKey,
          bestFloor: Math.max(0, Math.floor(Number(parsed.bestFloor) || 0)),
          runsCount: Math.max(0, Math.floor(Number(parsed.runsCount) || 0)),
          modifierName: parsed.modifierName || modifier.name,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { weekKey, bestFloor: 0, runsCount: 0, modifierName: modifier.name };
}

export function recordTowerWeeklyRun(
  username: string,
  reachedFloor: number
): TowerWeeklyRecord {
  const current = loadTowerWeeklyRecord(username);
  const next: TowerWeeklyRecord = {
    ...current,
    bestFloor: Math.max(current.bestFloor, Math.max(0, Math.floor(reachedFloor))),
    runsCount: current.runsCount + 1,
  };
  try {
    window.localStorage.setItem(getWeeklyTowerKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

/* ============================================================================
 * 2) TORRE — CHECKPOINTS EXPRESS (CADA 10 PISOS)
 * ============================================================================ */

function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function hasTrainedToday(user: UserProfile): boolean {
  const today = getTodayDateKey();
  return (user.history || []).some((entry) => {
    const parsed = new Date(entry.date);
    if (Number.isNaN(parsed.getTime())) return false;
    return getTodayDateKey(parsed) === today;
  });
}

function getExpressTicketKey(username: string): string {
  return `animefit_tower_express_v1_${(username || 'guest').toLowerCase()}`;
}

export function getRemainingDailyExpressTickets(user: UserProfile): number {
  const trained = hasTrainedToday(user);
  const dailyAllowance = trained ? 2 : 1; // Entrenar hoy da +1 ticket gratis extra
  const today = getTodayDateKey();
  try {
    const raw = window.localStorage.getItem(getExpressTicketKey(user.username));
    if (raw) {
      const parsed = JSON.parse(raw) as { date?: string; used?: number };
      if (parsed.date === today) {
        return Math.max(0, dailyAllowance - Math.max(0, Number(parsed.used) || 0));
      }
    }
  } catch {
    // ignore storage errors
  }
  return dailyAllowance;
}

export function consumeDailyExpressTicket(username: string): void {
  const today = getTodayDateKey();
  let used = 0;
  try {
    const raw = window.localStorage.getItem(getExpressTicketKey(username));
    if (raw) {
      const parsed = JSON.parse(raw) as { date?: string; used?: number };
      if (parsed.date === today) used = Math.max(0, Number(parsed.used) || 0);
    }
    window.localStorage.setItem(
      getExpressTicketKey(username),
      JSON.stringify({ date: today, used: used + 1 })
    );
  } catch {
    // ignore storage errors
  }
}

export function getExpressFloorOptions(bestFloor: number): number[] {
  const maxSafe = Math.min(91, Math.floor(bestFloor / 10) * 10 + 1);
  const out: number[] = [];
  for (let floor = 11; floor <= maxSafe; floor += 10) {
    if (floor <= bestFloor + 1) out.push(floor);
  }
  return out;
}

/* ============================================================================
 * 3) SALAS & TORRE — BENDICIONES Y MALDICIONES ARRIESGADAS (PACTOS DE SANGRE)
 * ============================================================================ */

export interface RiskCursePact {
  id: string;
  label: string;
  icon: string;
  blessingText: string;
  curseText: string;
  playerDmgMult: number;
  playerMaxHpMult: number;
  startingAuraBonus: number;
  playerCritBonus: number;
  enemyHpMult: number;
  enemyAtkMult: number;
  damageReductionDelta: number;
  rewardBonusPct: number;
}

export const RISK_CURSE_PACTS: RiskCursePact[] = [
  {
    id: 'glass_cannon',
    label: 'Filo de Cristal',
    icon: '🗡️',
    blessingText: '+35% Daño',
    curseText: '-22% HP máx.',
    playerDmgMult: 1.35,
    playerMaxHpMult: 0.78,
    startingAuraBonus: 0,
    playerCritBonus: 0.04,
    enemyHpMult: 1.0,
    enemyAtkMult: 1.0,
    damageReductionDelta: 0,
    rewardBonusPct: 25,
  },
  {
    id: 'overdrive_aura',
    label: 'Aura Desbordada',
    icon: '🔥',
    blessingText: '+50 Aura inicial',
    curseText: '-8% Red. daño',
    playerDmgMult: 1.06,
    playerMaxHpMult: 1.0,
    startingAuraBonus: 50,
    playerCritBonus: 0,
    enemyHpMult: 1.0,
    enemyAtkMult: 1.08,
    damageReductionDelta: -0.08,
    rewardBonusPct: 20,
  },
  {
    id: 'crimson_hunt',
    label: 'Cacería Carmesí',
    icon: '🩸',
    blessingText: '+18% Crítico',
    curseText: 'Enemigos +22% ATK',
    playerDmgMult: 1.08,
    playerMaxHpMult: 1.0,
    startingAuraBonus: 0,
    playerCritBonus: 0.18,
    enemyHpMult: 1.0,
    enemyAtkMult: 1.22,
    damageReductionDelta: 0,
    rewardBonusPct: 30,
  },
  {
    id: 'titan_challenge',
    label: 'Reto de Titanes',
    icon: '🗿',
    blessingText: '+22% Daño y +15% HP',
    curseText: 'Enemigos +35% HP',
    playerDmgMult: 1.22,
    playerMaxHpMult: 1.15,
    startingAuraBonus: 10,
    playerCritBonus: 0,
    enemyHpMult: 1.35,
    enemyAtkMult: 1.05,
    damageReductionDelta: 0,
    rewardBonusPct: 35,
  },
];

function getSelectedPactsKey(username: string, mode: 'torre' | 'salas'): string {
  return `animefit_blood_pacts_v1_${mode}_${(username || 'guest').toLowerCase()}`;
}

export function loadSelectedBloodPacts(username: string, mode: 'torre' | 'salas'): string[] {
  try {
    const raw = window.localStorage.getItem(getSelectedPactsKey(username, mode));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const valid = new Set(RISK_CURSE_PACTS.map((p) => p.id));
    return parsed.filter((id): id is string => typeof id === 'string' && valid.has(id)).slice(0, 2);
  } catch {
    return [];
  }
}

export function saveSelectedBloodPacts(
  username: string,
  mode: 'torre' | 'salas',
  pactIds: string[]
): void {
  try {
    window.localStorage.setItem(
      getSelectedPactsKey(username, mode),
      JSON.stringify(pactIds.slice(0, 2))
    );
  } catch {
    // ignore storage errors
  }
}

export function combineBloodPactEffects(pactIds: string[]) {
  let playerDmgMult = 1;
  let playerMaxHpMult = 1;
  let startingAuraBonus = 0;
  let playerCritBonus = 0;
  let enemyHpMult = 1;
  let enemyAtkMult = 1;
  let damageReductionDelta = 0;
  let rewardBonusPct = 0;
  const active: RiskCursePact[] = [];

  for (const id of pactIds) {
    const def = RISK_CURSE_PACTS.find((p) => p.id === id);
    if (!def) continue;
    active.push(def);
    playerDmgMult *= def.playerDmgMult;
    playerMaxHpMult *= def.playerMaxHpMult;
    startingAuraBonus += def.startingAuraBonus;
    playerCritBonus += def.playerCritBonus;
    enemyHpMult *= def.enemyHpMult;
    enemyAtkMult *= def.enemyAtkMult;
    damageReductionDelta += def.damageReductionDelta;
    rewardBonusPct += def.rewardBonusPct;
  }

  return {
    active,
    playerDmgMult,
    playerMaxHpMult,
    startingAuraBonus,
    playerCritBonus,
    enemyHpMult,
    enemyAtkMult,
    damageReductionDelta,
    rewardBonusPct,
  };
}

/* ============================================================================
 * 4) SALAS & TORRE — HISTORIAL DE RUNS ("MUSEO DE BUILDS")
 * ============================================================================ */

export interface MuseumBuildRunEntry {
  id: string;
  dateIso: string;
  mode: 'torre' | 'salas';
  reachedFloor: number;
  sagaTitle: string;
  charId: string;
  charName: string;
  pactLabels: string[];
  blessingsCount: number;
  totalDamage: number;
  enemiesDefeated: number;
  victory: boolean;
  weeklyModifierName?: string;
}

function getMuseumKey(username: string): string {
  return `animefit_salas_museum_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadBuildMuseum(username: string): MuseumBuildRunEntry[] {
  try {
    const raw = window.localStorage.getItem(getMuseumKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as MuseumBuildRunEntry[]).slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function saveBuildMuseumEntry(
  username: string,
  entry: Omit<MuseumBuildRunEntry, 'id' | 'dateIso'>
): MuseumBuildRunEntry[] {
  const existing = loadBuildMuseum(username);
  const full: MuseumBuildRunEntry = {
    ...entry,
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dateIso: new Date().toISOString(),
  };
  const next = [...existing, full]
    .sort((a, b) => {
      if (b.reachedFloor !== a.reachedFloor) return b.reachedFloor - a.reachedFloor;
      return b.totalDamage - a.totalDamage;
    })
    .slice(0, 10);
  try {
    window.localStorage.setItem(getMuseumKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

/* ============================================================================
 * 5) PVP — TEMPORADAS MENSUALES, RANGOS, ESTANDARTES Y ESTADÍSTICAS
 * ============================================================================ */

export interface PvpSeasonLeague {
  id: string;
  name: string;
  minPts: number;
  badge: string;
  bannerTitle: string;
  colorHex: string;
}

export const PVP_SEASON_LEAGUES: PvpSeasonLeague[] = [
  { id: 'bronze', name: 'Bronce', minPts: 0, badge: '🥉', bannerTitle: 'Aspirante del Ring', colorHex: '#CD7F32' },
  { id: 'silver', name: 'Plata', minPts: 100, badge: '🥈', bannerTitle: 'Duelista Constante', colorHex: '#CBD5E1' },
  { id: 'gold', name: 'Oro', minPts: 250, badge: '🥇', bannerTitle: 'Gladiador de Hierro', colorHex: '#FACC15' },
  { id: 'platinum', name: 'Platino', minPts: 450, badge: '💎', bannerTitle: 'Guerrero de Élite', colorHex: '#2DD4BF' },
  { id: 'diamond', name: 'Diamante', minPts: 700, badge: '🔷', bannerTitle: 'Soberano de Arena', colorHex: '#38BDF8' },
  { id: 'legend', name: 'Leyenda', minPts: 1000, badge: '👑', bannerTitle: 'Mito Invicto', colorHex: '#EF4444' },
];

export interface PvpSeasonState {
  monthKey: string;
  points: number;
  wins: number;
  losses: number;
  currentStreak: number;
  bestStreak: number;
  totalDamageDealt: number;
  totalClashesWon: number;
  totalPerfectBlocks: number;
  tournamentsWon: number;
}

function getCurrentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function getPvpSeasonKey(username: string): string {
  return `animefit_pvp_season_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadPvpSeasonState(username: string): PvpSeasonState {
  const monthKey = getCurrentMonthKey();
  try {
    const raw = window.localStorage.getItem(getPvpSeasonKey(username));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PvpSeasonState>;
      if (parsed && parsed.monthKey === monthKey) {
        return {
          monthKey,
          points: Math.max(0, Math.round(Number(parsed.points) || 0)),
          wins: Math.max(0, Math.floor(Number(parsed.wins) || 0)),
          losses: Math.max(0, Math.floor(Number(parsed.losses) || 0)),
          currentStreak: Math.max(0, Math.floor(Number(parsed.currentStreak) || 0)),
          bestStreak: Math.max(0, Math.floor(Number(parsed.bestStreak) || 0)),
          totalDamageDealt: Math.max(0, Math.round(Number(parsed.totalDamageDealt) || 0)),
          totalClashesWon: Math.max(0, Math.floor(Number(parsed.totalClashesWon) || 0)),
          totalPerfectBlocks: Math.max(0, Math.floor(Number(parsed.totalPerfectBlocks) || 0)),
          tournamentsWon: Math.max(0, Math.floor(Number(parsed.tournamentsWon) || 0)),
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    monthKey,
    points: 0,
    wins: 0,
    losses: 0,
    currentStreak: 0,
    bestStreak: 0,
    totalDamageDealt: 0,
    totalClashesWon: 0,
    totalPerfectBlocks: 0,
    tournamentsWon: 0,
  };
}

export function recordPvpSeasonDuel(
  username: string,
  payload: {
    won: boolean;
    damageDealt?: number;
    clashesWon?: number;
    perfectBlocks?: number;
    bonusPoints?: number;
    tournamentCrown?: boolean;
  }
): PvpSeasonState {
  const cur = loadPvpSeasonState(username);
  const nextStreak = payload.won ? cur.currentStreak + 1 : 0;
  const streakBonus = payload.won ? Math.min(25, Math.max(0, (nextStreak - 1) * 5)) : 0;
  const deltaPts = payload.won
    ? 35 + streakBonus + (payload.bonusPoints || 0)
    : -10;
  const next: PvpSeasonState = {
    ...cur,
    points: Math.max(0, cur.points + deltaPts),
    wins: cur.wins + (payload.won ? 1 : 0),
    losses: cur.losses + (payload.won ? 0 : 1),
    currentStreak: nextStreak,
    bestStreak: Math.max(cur.bestStreak, nextStreak),
    totalDamageDealt: cur.totalDamageDealt + Math.max(0, Math.round(payload.damageDealt || 0)),
    totalClashesWon: cur.totalClashesWon + Math.max(0, Math.floor(payload.clashesWon || 0)),
    totalPerfectBlocks: cur.totalPerfectBlocks + Math.max(0, Math.floor(payload.perfectBlocks || 0)),
    tournamentsWon: cur.tournamentsWon + (payload.tournamentCrown ? 1 : 0),
  };
  try {
    window.localStorage.setItem(getPvpSeasonKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function getPvpLeagueForPoints(points: number): {
  current: PvpSeasonLeague;
  next: PvpSeasonLeague | null;
  pct: number;
} {
  let current = PVP_SEASON_LEAGUES[0];
  let next: PvpSeasonLeague | null = null;
  for (let i = 0; i < PVP_SEASON_LEAGUES.length; i++) {
    if (points >= PVP_SEASON_LEAGUES[i].minPts) {
      current = PVP_SEASON_LEAGUES[i];
      next = PVP_SEASON_LEAGUES[i + 1] || null;
    }
  }
  const pct = next
    ? Math.min(
        100,
        Math.round(((points - current.minPts) / Math.max(1, next.minPts - current.minPts)) * 100)
      )
    : 100;
  return { current, next, pct };
}
