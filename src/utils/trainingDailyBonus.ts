import type { UserProfile } from '../types/animefit.ts';

function toLocalDateKey(dt: Date): string | null {
  const ms = dt.getTime();
  if (!Number.isFinite(ms)) return null;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface TodayTrainingSessionBonus {
  active: boolean;
  hasWorkoutToday: boolean;
  hasPrToday: boolean;
  todayWorkoutsCount: number;
  weeklyWorkoutsCount: number;
  totalPrCount: number;
  kiBonusPct: number;
  firstRoomDmgPct: number;
  firstRoomDefPct: number;
  pvpStartAuraBonus: number;
  pvpRound1DefPct: number;
  shortBadge: string;
  detailLabel: string;
}

function parseEntryDateKey(rawDate: string | undefined): string {
  if (!rawDate) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) return rawDate;
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return toLocalDateKey(parsed) || '';
}

export function getWeeklyWorkoutsCount(user: UserProfile, now = new Date()): number {
  const cutoff = now.getTime() - 7 * 86400000;
  const dayKeys = new Set<string>();
  let count = 0;
  for (const entry of user.history || []) {
    const key = parseEntryDateKey(entry?.date);
    if (!key) continue;
    const t = new Date(`${key}T12:00:00`).getTime();
    if (!Number.isNaN(t) && t >= cutoff) {
      count += 1;
      dayKeys.add(key);
    }
  }
  if (count === 0 && user.dailyStreakLastDate) {
    const t = new Date(`${user.dailyStreakLastDate}T12:00:00`).getTime();
    if (!Number.isNaN(t) && t >= cutoff) {
      return Math.max(1, dayKeys.size);
    }
  }
  return count;
}

export function getTodayTrainingSessionBonus(
  user: UserProfile,
  now = new Date()
): TodayTrainingSessionBonus {
  const todayKey = toLocalDateKey(now) || '';
  const history = Array.isArray(user.history) ? user.history : [];

  let todayWorkoutsCount = 0;
  let hasPrToday = false;

  for (const entry of history) {
    const entryKey = parseEntryDateKey(entry?.date);
    if (entryKey !== todayKey) continue;
    todayWorkoutsCount += 1;
    for (const ex of entry.exercises || []) {
      for (const s of ex.sets || []) {
        if (s?.isPR || s?.isOneRmPR) {
          hasPrToday = true;
          break;
        }
      }
      if (hasPrToday) break;
    }
  }

  const hasWorkoutToday =
    todayWorkoutsCount > 0 || user.dailyStreakLastDate === todayKey;
  const active = hasWorkoutToday || hasPrToday;
  const weeklyWorkoutsCount = getWeeklyWorkoutsCount(user, now);
  const totalPrCount =
    Object.keys(user.prs || {}).length + Object.keys(user.oneRmRecords || {}).length;

  const kiBonusPct = active ? (hasPrToday ? 8 : 5) : 0;
  const firstRoomDmgPct = active ? (hasPrToday ? 7 : 5) : 0;
  const firstRoomDefPct = active ? (hasPrToday ? 7 : 5) : 0;
  const pvpStartAuraBonus = active ? (hasPrToday ? 8 : 5) : 0;
  const pvpRound1DefPct = active ? (hasPrToday ? 7 : 5) : 0;

  const shortBadge = !active
    ? ''
    : hasPrToday
    ? `🏆 PR de hoy: +${kiBonusPct}% Ki · +${firstRoomDmgPct}% Daño/Def`
    : `🔥 Entreno de hoy: +${kiBonusPct}% Ki · +${firstRoomDmgPct}% Daño/Def`;

  const detailLabel = !active
    ? 'Registra un entrenamiento o PR hoy para activar tu bonus inicial del día.'
    : hasPrToday
    ? `¡Nuevo PR registrado hoy! Empiezas con +${kiBonusPct}% Ki inicial y +${firstRoomDmgPct}% Daño y Resistencia en la 1ª sala/ronda.`
    : `Entrenaste hoy: empiezas con +${kiBonusPct}% Ki inicial y +${firstRoomDmgPct}% Daño y Resistencia en la 1ª sala/ronda.`;

  return {
    active,
    hasWorkoutToday,
    hasPrToday,
    todayWorkoutsCount,
    weeklyWorkoutsCount,
    totalPrCount,
    kiBonusPct,
    firstRoomDmgPct,
    firstRoomDefPct,
    pvpStartAuraBonus,
    pvpRound1DefPct,
    shortBadge,
    detailLabel,
  };
}
