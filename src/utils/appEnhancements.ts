import type {
  ChestRewardEntry,
  EquippedAccessories,
  EquippedCosmetics,
  UserProfile,
  WorkoutSummaryInfo,
} from '../types/animefit';
import { getExerciseById } from './animefit';

// ============================================================
// 1. Automatic JSON Backup Reminder (isolated localStorage)
// ============================================================
const BACKUP_LAST_KEY_PREFIX = 'animefit_last_backup_at_v1_';
const BACKUP_SNOOZE_KEY_PREFIX = 'animefit_backup_snooze_until_v1_';

export function getLastBackupAt(username: string): number | null {
  try {
    const raw = window.localStorage.getItem(
      `${BACKUP_LAST_KEY_PREFIX}${(username || 'guest').toLowerCase()}`
    );
    const num = raw ? Number(raw) : NaN;
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

export function saveLastBackupAt(username: string, ts = Date.now()): void {
  try {
    window.localStorage.setItem(
      `${BACKUP_LAST_KEY_PREFIX}${(username || 'guest').toLowerCase()}`,
      String(ts)
    );
  } catch {
    // ignore storage errors
  }
}

export function snoozeBackupReminder(username: string, hours = 48): void {
  try {
    window.localStorage.setItem(
      `${BACKUP_SNOOZE_KEY_PREFIX}${(username || 'guest').toLowerCase()}`,
      String(Date.now() + hours * 3600 * 1000)
    );
  } catch {
    // ignore storage errors
  }
}

export function shouldShowBackupReminder(
  user: UserProfile,
  nowMs = Date.now()
): { show: boolean; daysSince: number | null } {
  const workouts = Math.max(user.workoutsDone || 0, (user.history || []).length);
  if (workouts < 3) return { show: false, daysSince: null };
  try {
    const snoozeRaw = window.localStorage.getItem(
      `${BACKUP_SNOOZE_KEY_PREFIX}${(user.username || 'guest').toLowerCase()}`
    );
    if (snoozeRaw && Number(snoozeRaw) > nowMs) {
      return { show: false, daysSince: null };
    }
  } catch {
    // ignore storage errors
  }
  const last = getLastBackupAt(user.username);
  if (!last) return { show: true, daysSince: null };
  const daysSince = Math.floor((nowMs - last) / (24 * 3600 * 1000));
  return { show: daysSince >= 7, daysSince };
}

// ============================================================
// 2. Canvas PNG Share Cards (Post-workout & Profile)
// ============================================================
function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string): void {
  try {
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  } catch {
    // ignore download errors
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadWorkoutShareCardPng(params: {
  username: string;
  summary: WorkoutSummaryInfo;
  unit?: 'kg' | 'lb';
}): void {
  const { username, summary, unit = 'kg' } = params;
  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#090A10');
  bg.addColorStop(0.5, '#180B10');
  bg.addColorStop(1, '#07080D');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle top glow
  const glow = ctx.createRadialGradient(W * 0.5, 160, 20, W * 0.5, 160, 340);
  glow.addColorStop(0, 'rgba(230,33,41,0.35)');
  glow.addColorStop(1, 'rgba(230,33,41,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, 500);

  // Border frame
  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 30);
  ctx.strokeStyle = 'rgba(250,204,21,0.45)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand header
  ctx.fillStyle = '#E62129';
  ctx.font = '900 22px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ANIMEFIT · RESUMEN DE SESIÓN', W / 2, 92);

  // Workout Title
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 40px system-ui, -apple-system, sans-serif';
  const title = (summary.workoutName || 'Entrenamiento completado').slice(0, 28);
  ctx.fillText(title, W / 2, 165);

  // User + Stage + Date
  const dateLabel = new Date().toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  ctx.fillStyle = '#FACC15';
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${username} · ${summary.stageName} · Nv.${summary.newLevel}`, W / 2, 212);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '700 17px system-ui, -apple-system, sans-serif';
  ctx.fillText(dateLabel, W / 2, 245);

  // Main Stat Cards (2x2)
  const mins = Math.max(1, Math.round((summary.durationMs || 0) / 60000));
  const volVal =
    unit === 'lb'
      ? Math.round(summary.totalVolume * 2.20462)
      : Math.round(summary.totalVolume);
  const cards = [
    { label: 'VOLUMEN TOTAL', val: `${volVal.toLocaleString('es-ES')} ${unit}`, col: '#F1F5F9' },
    { label: 'SERIES HECHAS', val: `${summary.completedSets}`, col: '#FCA5A5' },
    { label: 'DURACIÓN', val: `${mins} min`, col: '#7DD3FC' },
    { label: 'RÉCORDS (PRs)', val: `${summary.prCount + (summary.oneRmRecordCount || 0)}`, col: '#FACC15' },
  ];

  const cardW = 290;
  const cardH = 148;
  const gap = 24;
  const startX = (W - cardW * 2 - gap) / 2;
  const startY = 300;
  cards.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = startX + col * (cardW + gap);
    const y = startY + row * (cardH + gap);
    drawRoundedRect(ctx, x, y, cardW, cardH, 20);
    ctx.fillStyle = 'rgba(12, 15, 22, 0.9)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 16px system-ui, -apple-system, sans-serif';
    ctx.fillText(c.label, x + cardW / 2, y + 48);

    ctx.fillStyle = c.col;
    ctx.font = '900 42px system-ui, -apple-system, sans-serif';
    ctx.fillText(c.val, x + cardW / 2, y + 108);
  });

  // Streak & XP banner
  drawRoundedRect(ctx, startX, 660, cardW * 2 + gap, 108, 22);
  ctx.fillStyle = 'rgba(230,33,41,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,33,41,0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.font = '900 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(`+${summary.earnedXp} XP  ·  🔥 Racha ${summary.streakCount}d`, W / 2, 725);

  if (summary.completionFeedback?.focusTag) {
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(`Enfoque: ${summary.completionFeedback.focusTag}`, W / 2, 825);
  }

  ctx.fillStyle = '#64748B';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('Forja tu fuerza día a día · ANIMEFIT', W / 2, 895);

  triggerCanvasDownload(canvas, `animefit-sesion-${Date.now()}.png`);
}

export function downloadProfileShareCardPng(params: {
  username: string;
  stageName: string;
  level: number;
  streak: number;
  workoutsDone: number;
  totalTons: number;
  featuredBadge?: string | null;
  topLifts: Array<{ name: string; label: string }>;
}): void {
  const { username, stageName, level, streak, workoutsDone, totalTons, featuredBadge, topLifts } =
    params;
  const W = 720;
  const H = 960;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#07080D');
  bg.addColorStop(0.45, '#190D16');
  bg.addColorStop(1, '#080B12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  drawRoundedRect(ctx, 28, 28, W - 56, H - 56, 30);
  ctx.strokeStyle = 'rgba(250,204,21,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('ANIMEFIT · PERFIL DE ATLETA', W / 2, 92);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 46px system-ui, -apple-system, sans-serif';
  ctx.fillText(username, W / 2, 168);

  ctx.fillStyle = '#FCA5A5';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${stageName} · Nivel ${level}`, W / 2, 212);

  if (featuredBadge) {
    drawRoundedRect(ctx, W / 2 - 190, 240, 380, 46, 23);
    ctx.fillStyle = 'rgba(250,204,21,0.16)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(250,204,21,0.6)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.font = '800 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(`★ ${featuredBadge}`, W / 2, 270);
  }

  // Stats strip
  const stats = [
    { label: 'ENTRENOS', val: String(workoutsDone) },
    { label: 'RACHA', val: `${streak}d` },
    { label: 'TOTAL', val: `${totalTons}t` },
  ];
  stats.forEach((s, i) => {
    const cx = 148 + i * 212;
    drawRoundedRect(ctx, cx - 92, 326, 184, 120, 18);
    ctx.fillStyle = 'rgba(11, 14, 21, 0.92)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.label, cx, 368);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 36px system-ui, -apple-system, sans-serif';
    ctx.fillText(s.val, cx, 420);
  });

  // Top Lifts
  ctx.fillStyle = '#CBD5E1';
  ctx.font = '900 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('MEJORES MARCAS', W / 2, 515);

  const visibleLifts = topLifts.slice(0, 3);
  if (visibleLifts.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '700 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('Sigue entrenando para desbloquear tus marcas.', W / 2, 575);
  } else {
    visibleLifts.forEach((lift, i) => {
      const y = 545 + i * 96;
      drawRoundedRect(ctx, 76, y, W - 152, 76, 16);
      ctx.fillStyle = 'rgba(11, 14, 21, 0.9)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(250,204,21,0.35)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#F1F5F9';
      ctx.font = '800 21px system-ui, -apple-system, sans-serif';
      ctx.fillText(lift.name.slice(0, 24), 104, y + 46);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#FACC15';
      ctx.font = '900 22px system-ui, -apple-system, sans-serif';
      ctx.fillText(lift.label, W - 104, y + 46);
    });
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#64748B';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('Perfil exportado desde ANIMEFIT', W / 2, 895);

  triggerCanvasDownload(canvas, `animefit-perfil-${username.toLowerCase()}.png`);
}

// ============================================================
// 3. Athlete Global Balance Summary (Push/Pull/Legs/Arms/Core)
// ============================================================
export interface AthleteBalanceGroup {
  key: 'empuje' | 'tiron' | 'pierna' | 'brazos' | 'core';
  label: string;
  sets: number;
  pct: number;
  color: string;
}

export function computeAthleteBalanceSummary(user: UserProfile): {
  totalVolumeKg: number;
  totalTons: number;
  totalEffectiveSets: number;
  groups: AthleteBalanceGroup[];
} {
  let totalVolumeKg = 0;
  let totalEffectiveSets = 0;
  const counts: Record<AthleteBalanceGroup['key'], number> = {
    empuje: 0,
    tiron: 0,
    pierna: 0,
    brazos: 0,
    core: 0,
  };

  for (const entry of user.history || []) {
    totalVolumeKg += Math.max(0, Number(entry.volume) || 0);
    for (const exItem of entry.exercises || []) {
      const def = getExerciseById(exItem.exId, user);
      const setsDone = (exItem.sets || []).filter(
        (s) => s.done && s.setType !== 'warmup'
      ).length;
      if (setsDone <= 0) continue;
      totalEffectiveSets += setsDone;
      switch (def?.muscle) {
        case 'Pecho':
        case 'Hombros':
          counts.empuje += setsDone;
          break;
        case 'Espalda':
          counts.tiron += setsDone;
          break;
        case 'Piernas':
        case 'Glúteos':
          counts.pierna += setsDone;
          break;
        case 'Bíceps':
        case 'Tríceps':
          counts.brazos += setsDone;
          break;
        case 'Abdomen':
          counts.core += setsDone;
          break;
        default:
          break;
      }
    }
  }

  const maxBucket = Math.max(1, ...Object.values(counts));
  const groups: AthleteBalanceGroup[] = [
    { key: 'empuje', label: 'Empuje', sets: counts.empuje, pct: Math.round((counts.empuje / maxBucket) * 100), color: '#E62129' },
    { key: 'tiron', label: 'Tirón', sets: counts.tiron, pct: Math.round((counts.tiron / maxBucket) * 100), color: '#38BDF8' },
    { key: 'pierna', label: 'Pierna/Glúteo', sets: counts.pierna, pct: Math.round((counts.pierna / maxBucket) * 100), color: '#22C55E' },
    { key: 'brazos', label: 'Brazos', sets: counts.brazos, pct: Math.round((counts.brazos / maxBucket) * 100), color: '#A855F7' },
    { key: 'core', label: 'Core', sets: counts.core, pct: Math.round((counts.core / maxBucket) * 100), color: '#FACC15' },
  ];

  return {
    totalVolumeKg: Math.round(totalVolumeKg),
    totalTons: Math.round((totalVolumeKg / 1000) * 10) / 10,
    totalEffectiveSets,
    groups,
  };
}

// ============================================================
// 4. KOTH Historical Records (passive local tracker)
// ============================================================
export interface KothRecordsState {
  bestStreak: number;
  totalWins: number;
  totalDefenses: number;
  rivalsBeaten: string[];
  seenRoundIds: string[];
}

function getKothRecordsKey(username: string): string {
  return `animefit_koth_records_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadKothRecords(username: string): KothRecordsState {
  try {
    const raw = window.localStorage.getItem(getKothRecordsKey(username));
    if (!raw) {
      return { bestStreak: 0, totalWins: 0, totalDefenses: 0, rivalsBeaten: [], seenRoundIds: [] };
    }
    const p = JSON.parse(raw) as Partial<KothRecordsState>;
    return {
      bestStreak: Number(p.bestStreak) || 0,
      totalWins: Number(p.totalWins) || 0,
      totalDefenses: Number(p.totalDefenses) || 0,
      rivalsBeaten: Array.isArray(p.rivalsBeaten) ? p.rivalsBeaten.slice(0, 60) : [],
      seenRoundIds: Array.isArray(p.seenRoundIds) ? p.seenRoundIds.slice(-100) : [],
    };
  } catch {
    return { bestStreak: 0, totalWins: 0, totalDefenses: 0, rivalsBeaten: [], seenRoundIds: [] };
  }
}

export function recordKothOutcomeForUser(
  username: string,
  params: {
    roundId: string;
    winner: string;
    loser: string;
    kingWon: boolean;
    streakAfter: number;
  }
): KothRecordsState {
  const current = loadKothRecords(username);
  if (!params.roundId || current.seenRoundIds.includes(params.roundId)) {
    return current;
  }
  const lowerMe = username.toLowerCase();
  const next: KothRecordsState = {
    ...current,
    seenRoundIds: [...current.seenRoundIds, params.roundId].slice(-100),
    rivalsBeaten: [...current.rivalsBeaten],
  };
  if (params.winner.toLowerCase() === lowerMe) {
    next.totalWins += 1;
    if (params.kingWon) next.totalDefenses += 1;
    next.bestStreak = Math.max(next.bestStreak, Number(params.streakAfter) || 1);
    if (params.loser && !next.rivalsBeaten.includes(params.loser)) {
      next.rivalsBeaten.push(params.loser);
      next.rivalsBeaten = next.rivalsBeaten.slice(0, 60);
    }
  }
  try {
    window.localStorage.setItem(getKothRecordsKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

// ============================================================
// 5. Weekly Tower / Rooms Challenge Modifier
// ============================================================
export interface WeeklyChallengeModifier {
  id: string;
  title: string;
  effect: string;
  rewardHint: string;
  accentColor: string;
  weekLabel: string;
}

const WEEKLY_MODIFIERS: Omit<WeeklyChallengeModifier, 'weekLabel'>[] = [
  {
    id: 'ki_surge',
    title: 'Tormenta de Energía',
    effect: 'Objetivo semanal: prioriza especiales y combos ofensivos rápidos.',
    rewardHint: 'Meta: +5 pisos / salas con racha limpia',
    accentColor: '#38BDF8',
  },
  {
    id: 'no_heal_trial',
    title: 'Prueba Sin Curas',
    effect: 'Reto personal: supera oleadas sin usar curaciones de emergencia.',
    rewardHint: 'Meta: completar bloque sin curas',
    accentColor: '#F43F5E',
  },
  {
    id: 'crit_fury',
    title: 'Furia Crítica',
    effect: 'Enfoque en sets de daño y críticos para cerrar jefes rápido.',
    rewardHint: 'Meta: vencer jefe en menos turnos',
    accentColor: '#FACC15',
  },
  {
    id: 'iron_guard',
    title: 'Muralla de Acero',
    effect: 'Combina defensa y contraataques para sobrevivir pisos altos.',
    rewardHint: 'Meta: superar tu mejor piso semanal',
    accentColor: '#22C55E',
  },
];

export function getWeeklyChallengeModifier(now = new Date()): WeeklyChallengeModifier {
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  const diffDays = Math.floor(
    (now.getTime() - startOfYear.getTime()) / (24 * 3600 * 1000)
  );
  const weekNum = Math.max(1, Math.ceil((diffDays + startOfYear.getDay() + 1) / 7));
  const picked = WEEKLY_MODIFIERS[weekNum % WEEKLY_MODIFIERS.length];
  return {
    ...picked,
    weekLabel: `Semana ${weekNum}`,
  };
}

// ============================================================
// 6. Equipment Loadouts (3 quick presets)
// ============================================================
export type LoadoutSlotId = 'torre' | 'salas' | 'pvp';

export interface SavedEquipmentLoadout {
  id: LoadoutSlotId;
  label: string;
  equippedAccessories: EquippedAccessories;
  equippedPetId: string | null;
  equippedCosmetics: EquippedCosmetics;
  savedAt: string;
}

function getLoadoutsKey(username: string): string {
  return `animefit_loadouts_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadEquipmentLoadouts(
  username: string
): Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>> {
  try {
    const raw = window.localStorage.getItem(getLoadoutsKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveEquipmentLoadout(
  username: string,
  slotId: LoadoutSlotId,
  user: UserProfile
): Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>> {
  const current = loadEquipmentLoadouts(username);
  const labels: Record<LoadoutSlotId, string> = {
    torre: 'Set Torre',
    salas: 'Set Salas',
    pvp: 'Set PvP',
  };
  const next: Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>> = {
    ...current,
    [slotId]: {
      id: slotId,
      label: labels[slotId],
      equippedAccessories: { ...(user.equippedAccessories || {}) },
      equippedPetId: user.equippedPetId || null,
      equippedCosmetics: { ...(user.equippedCosmetics || {}) },
      savedAt: new Date().toISOString(),
    },
  };
  try {
    window.localStorage.setItem(getLoadoutsKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export function replaceEquipmentLoadouts(
  username: string,
  loadouts: Partial<Record<LoadoutSlotId, SavedEquipmentLoadout>>
): void {
  if (!loadouts || typeof loadouts !== 'object') return;
  try {
    window.localStorage.setItem(
      getLoadoutsKey(username),
      JSON.stringify(loadouts)
    );
  } catch {
    // ignore storage errors
  }
}

// ============================================================
// 7. Bodega Recent Drops Log (isolated localStorage)
// ============================================================
export interface BodegaDropLogEntry {
  id: string;
  name: string;
  icon: string;
  rarity: string;
  kind: ChestRewardEntry['kind'];
  ts: string;
}

function getBodegaDropsKey(username: string): string {
  return `animefit_bodega_drops_v1_${(username || 'guest').toLowerCase()}`;
}

export function loadBodegaDropHistory(username: string): BodegaDropLogEntry[] {
  try {
    const raw = window.localStorage.getItem(getBodegaDropsKey(username));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BodegaDropLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function appendBodegaDropHistory(
  username: string,
  entries: ChestRewardEntry[]
): BodegaDropLogEntry[] {
  const current = loadBodegaDropHistory(username);
  const nowIso = new Date().toISOString();
  const mapped: BodegaDropLogEntry[] = entries.map((e, i) => ({
    id: `${e.id}_${Date.now()}_${i}`,
    name: e.name,
    icon: e.icon || '🎁',
    rarity: (e.rarity || (e.kind === 'character' ? 'personaje' : 'raro')).toLowerCase(),
    kind: e.kind,
    ts: nowIso,
  }));
  const next = [...mapped, ...current].slice(0, 30);
  try {
    window.localStorage.setItem(getBodegaDropsKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}
