import type { BattlePassState, BodegaChestKind, UserProfile } from '../types/animefit.ts';

export const BATTLE_PASS_TOKEN_NAME = 'Zeni';
export const BATTLE_PASS_TOKEN_LABEL = 'Fichas Zeni';
export const BATTLE_PASS_TOKEN_ICON = '💠';
export const BATTLE_PASS_XP_PER_TIER = 100;
export const BATTLE_PASS_MAX_TIER = 20;
export const BATTLE_PASS_SEASON_DAYS = 14;
export const BATTLE_PASS_DURATION_MS = BATTLE_PASS_SEASON_DAYS * 24 * 60 * 60 * 1000;

// Monday 2026-12-21 00:00 UTC anchor -> rotates every 14 days automatically
const BATTLE_PASS_EPOCH_MS = Date.UTC(2026, 11, 21, 0, 0, 0);

const SEASON_THEMES = [
  { name: 'Ascenso del Coliseo', accent: '#FACC15' },
  { name: 'Ecos del Infinito', accent: '#38BDF8' },
  { name: 'Tormenta Carmesí', accent: '#EF4444' },
  { name: 'Eclipse de los Pilares', accent: '#A855F7' },
  { name: 'Legado de las Sombras', accent: '#2DD4BF' },
  { name: 'Cumbre de los Emperadores', accent: '#F97316' },
];

interface CharPoolEntry {
  id: string;
  label: string;
  icon: string;
  accentColor: string;
}

const CHAR_REWARD_POOL: CharPoolEntry[] = [
  { id: 'hit', label: 'Hit (Asesino U6)', icon: '⏱️', accentColor: '#A855F7' },
  { id: 'madara', label: 'Madara Uchiha', icon: '🪭', accentColor: '#EF4444' },
  { id: 'shanks', label: 'Shanks (Yonko)', icon: '🦁', accentColor: '#EF4444' },
  { id: 'sukuna', label: 'Ryomen Sukuna', icon: '⛩️', accentColor: '#EF4444' },
  { id: 'aizen', label: 'Sosuke Aizen', icon: '🦋', accentColor: '#A855F7' },
  { id: 'broly', label: 'Broly', icon: '💥', accentColor: '#22C55E' },
  { id: 'gojo', label: 'Satoru Gojo', icon: '♾️', accentColor: '#38BDF8' },
  { id: 'minato', label: 'Minato Namikaze', icon: '⚡', accentColor: '#FACC15' },
  { id: 'hisoka', label: 'Hisoka Morow', icon: '🃏', accentColor: '#EC4899' },
  { id: 'garou', label: 'Garou', icon: '🐺', accentColor: '#EF4444' },
  { id: 'byakuya', label: 'Byakuya Kuchiki', icon: '🌸', accentColor: '#EC4899' },
  { id: 'netero', label: 'Isaac Netero', icon: '🙏', accentColor: '#FACC15' },
];

export const BATTLE_PASS_EXCLUSIVE_CHAR_IDS = new Set<string>(
  CHAR_REWARD_POOL.map((c) => c.id)
);

interface RewardPoolItem {
  id: string;
  label: string;
  icon: string;
  accentColor: string;
}

const PET_REWARD_POOL: RewardPoolItem[] = [
  { id: 'pet_voltchu', label: 'Voltchu (Mascota)', icon: '⚡', accentColor: '#FACC15' },
  { id: 'pet_ignisaur', label: 'Ignisaur (Mascota)', icon: '🔥', accentColor: '#F97316' },
  { id: 'pet_agurex', label: 'AguRex (Mascota)', icon: '🦖', accentColor: '#FB923C' },
  { id: 'pet_gabuwolf', label: 'GabuWolf (Mascota)', icon: '🐺', accentColor: '#38BDF8' },
  { id: 'pet_drago_orb', label: 'Drago Orb (Mascota)', icon: '🔴', accentColor: '#EF4444' },
  { id: 'pet_hydra_orb', label: 'Hydra Orb (Mascota)', icon: '🟣', accentColor: '#A855F7' },
  { id: 'pet_aquatle', label: 'Aquatle (Mascota)', icon: '🐢', accentColor: '#38BDF8' },
  { id: 'pet_eevolux', label: 'Eevolux (Mascota)', icon: '✨', accentColor: '#F59E0B' },
  { id: 'pet_gengashadow', label: 'GengaShadow (Mascota)', icon: '👻', accentColor: '#A855F7' },
  { id: 'pet_lucaaura', label: 'LucaAura (Mascota)', icon: '💠', accentColor: '#38BDF8' },
  { id: 'pet_greninshuri', label: 'Greninshuri (Mascota)', icon: '🌊', accentColor: '#38BDF8' },
  { id: 'pet_charizrex', label: 'CharizRex (Mascota)', icon: '🐉', accentColor: '#F97316' },
  { id: 'pet_rayquazel', label: 'Rayquazel (Mascota)', icon: '🟢', accentColor: '#22C55E' },
  { id: 'pet_wargrey_mini', label: 'WarGrey Mini (Mascota)', icon: '🛡️', accentColor: '#F97316' },
  { id: 'pet_metalgaru_x', label: 'MetalGaru X (Mascota)', icon: '❄️', accentColor: '#38BDF8' },
  { id: 'pet_omnimon_royal', label: 'Omnimon Royal (Mascota)', icon: '👑', accentColor: '#FDE047' },
];

const ACCESSORY_REWARD_POOL: RewardPoolItem[] = [
  { id: 'acc_amulet_4star_ball', label: 'Esfera de 4 Estrellas', icon: '🟠', accentColor: '#F59E0B' },
  { id: 'acc_armor_akatsuki_cloak', label: 'Capa Akatsuki', icon: '☁️', accentColor: '#EF4444' },
  { id: 'acc_ring_shadow_monarch', label: 'Anillo Monarca Sombrío', icon: '💍', accentColor: '#A855F7' },
  { id: 'acc_helm_saiyan_scouter', label: 'Scouter Saiyajin', icon: '📡', accentColor: '#22C55E' },
  { id: 'acc_helm_gojo_blindfold', label: 'Venda de Gojo', icon: '♾️', accentColor: '#38BDF8' },
  { id: 'acc_helm_ichigo_mask', label: 'Máscara Hollow', icon: '🎭', accentColor: '#F1F5F9' },
  { id: 'acc_armor_saiyan_plate', label: 'Armadura Saiyajin', icon: '🛡️', accentColor: '#FACC15' },
  { id: 'acc_armor_tanjiro_haori', label: 'Haori de Tanjiro', icon: '🟩', accentColor: '#22C55E' },
  { id: 'acc_armor_shanks_coat', label: 'Abrigo de Shanks', icon: '🧥', accentColor: '#EF4444' },
  { id: 'acc_ring_sukuna_curse', label: 'Anillo Maldito Sukuna', icon: '🔥', accentColor: '#EF4444' },
  { id: 'acc_amulet_hanafuda', label: 'Pendientes Hanafuda', icon: '☀️', accentColor: '#F97316' },
  { id: 'acc_amulet_grimoire5', label: 'Grimorio 5 Hojas', icon: '🍀', accentColor: '#22C55E' },
];

const BASIC_ITEM_POOL: RewardPoolItem[] = [
  { id: 'xp_ichiraku_ramen', label: 'Ramen Ichiraku', icon: '🍜', accentColor: '#F97316' },
  { id: 'tac_akimichi_pill', label: 'Píldora Akimichi', icon: '🟠', accentColor: '#F97316' },
  { id: 'tac_senzu_bean', label: 'Semilla Senzu', icon: '🫘', accentColor: '#22C55E' },
  { id: 'tac_titan_hardening', label: 'Coraza Titán', icon: '🧱', accentColor: '#F59E0B' },
  { id: 'tac_six_eyes_focus', label: 'Seis Ojos', icon: '👁️', accentColor: '#FACC15' },
];

const ADVANCED_ITEM_POOL: RewardPoolItem[] = [
  { id: 'xp_capsule_gravity', label: 'Cápsula Gravedad', icon: '💊', accentColor: '#38BDF8' },
  { id: 'surv_slayer_ration', label: 'Ración Cazadores', icon: '🍙', accentColor: '#22C55E' },
  { id: 'tac_plus_ultra_boost', label: 'One For All', icon: '⚡', accentColor: '#22C55E' },
  { id: 'tac_shunpo_step', label: 'Paso Shunpo', icon: '💨', accentColor: '#E62129' },
  { id: 'xp_philosopher_drop', label: 'Fragmento Alquímico', icon: '⚗️', accentColor: '#FACC15' },
  { id: 'surv_mazoku_elixir', label: 'Elixir Mazoku', icon: '🧪', accentColor: '#A855F7' },
];

const HIGH_ITEM_POOL: RewardPoolItem[] = [
  { id: 'tac_phoenix_autorevive', label: 'Tótem Fénix', icon: '🔥', accentColor: '#FACC15' },
  { id: 'xp_system_essence', label: 'Cristal del Sistema', icon: '💠', accentColor: '#A855F7' },
];

export interface BattlePassRewardEntry {
  kind: 'item' | 'pet' | 'character' | 'accessory' | 'chest' | 'coins' | 'berries';
  id?: string;
  qty?: number;
  label: string;
  icon: string;
  accentColor: string;
}

export interface BattlePassTierDef {
  tier: number;
  zeniRequired: number;
  isMilestone: boolean;
  headline: string;
  rewards: BattlePassRewardEntry[];
}

export interface BattlePassSeasonInfo {
  seasonIndex: number; // 0-based
  seasonNumber: number; // 1-based
  seasonId: string;
  seasonName: string;
  themeAccent: string;
  startsAtMs: number;
  endsAtMs: number;
  tiers: BattlePassTierDef[];
  activeCharIds: string[];
  charTierById: Record<string, number>;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rand: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

const SEASON_CACHE = new Map<number, BattlePassSeasonInfo>();

export function getBattlePassSeasonIndex(nowMs: number = Date.now()): number {
  const delta = nowMs - BATTLE_PASS_EPOCH_MS;
  if (delta < 0) return 0;
  return Math.floor(delta / BATTLE_PASS_DURATION_MS);
}

export function buildBattlePassSeason(seasonIndex: number): BattlePassSeasonInfo {
  const safeIdx = Math.max(0, Math.floor(seasonIndex));
  const cached = SEASON_CACHE.get(safeIdx);
  if (cached) return cached;

  const seasonNumber = safeIdx + 1;
  const seasonId = `bp_s_${seasonNumber}`;
  const theme = SEASON_THEMES[safeIdx % SEASON_THEMES.length];
  const seasonName = `Temporada ${seasonNumber} · ${theme.name}`;
  const startsAtMs = BATTLE_PASS_EPOCH_MS + safeIdx * BATTLE_PASS_DURATION_MS;
  const endsAtMs = startsAtMs + BATTLE_PASS_DURATION_MS;

  const rand = mulberry32(hashSeed(`animefit_bp_biweekly_v1:${safeIdx}`));

  // Pick 4 non-overlapping exclusive characters (deterministic block cycle + shuffle)
  const charBlockOffset = (safeIdx * 4) % CHAR_REWARD_POOL.length;
  const seasonChars: CharPoolEntry[] = [];
  for (let i = 0; i < 4; i++) {
    seasonChars.push(CHAR_REWARD_POOL[(charBlockOffset + i) % CHAR_REWARD_POOL.length]);
  }
  const orderedChars = seededShuffle(seasonChars, rand);

  const pets = seededShuffle(PET_REWARD_POOL, rand).slice(0, 4);
  const accs = seededShuffle(ACCESSORY_REWARD_POOL, rand).slice(0, 3);
  const basics = seededShuffle(BASIC_ITEM_POOL, rand);
  const advs = seededShuffle(ADVANCED_ITEM_POOL, rand);
  const highs = seededShuffle(HIGH_ITEM_POOL, rand);
  const midChestKind: BodegaChestKind = safeIdx % 2 === 0 ? 'arena' : 'racha';

  const mkItem = (item: RewardPoolItem, qty: number): BattlePassRewardEntry => ({
    kind: 'item',
    id: item.id,
    qty,
    label: `${item.label} ×${qty}`,
    icon: item.icon,
    accentColor: item.accentColor,
  });

  const tiers: BattlePassTierDef[] = [
    {
      tier: 1,
      zeniRequired: 100,
      isMilestone: false,
      headline: 'Kit de Inicio',
      rewards: [
        mkItem(basics[0], 2),
        { kind: 'coins', qty: 120, label: '+120 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 2,
      zeniRequired: 200,
      isMilestone: false,
      headline: 'Botín del Dojo',
      rewards: [
        { kind: 'chest', id: 'dojo', qty: 1, label: 'Cofre del Dojo', icon: '🥋', accentColor: '#E2E8F0' },
        { kind: 'berries', qty: 60, label: '+60 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 3,
      zeniRequired: 300,
      isMilestone: false,
      headline: 'Supervivencia',
      rewards: [
        mkItem(basics[1], 2),
        { kind: 'coins', qty: 160, label: '+160 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 4,
      zeniRequired: 400,
      isMilestone: true,
      headline: 'Mascota Chibi',
      rewards: [
        { kind: 'pet', id: pets[0].id, qty: 1, label: pets[0].label, icon: pets[0].icon, accentColor: pets[0].accentColor },
        { kind: 'berries', qty: 80, label: '+80 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 5,
      zeniRequired: 500,
      isMilestone: true,
      headline: 'Guerrero de Temporada',
      rewards: [
        { kind: 'character', id: orderedChars[0].id, qty: 1, label: orderedChars[0].label, icon: orderedChars[0].icon, accentColor: orderedChars[0].accentColor },
        { kind: 'coins', qty: 220, label: '+220 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 6,
      zeniRequired: 600,
      isMilestone: false,
      headline: 'Reliquia y Apoyo',
      rewards: [
        { kind: 'accessory', id: accs[0].id, qty: 1, label: accs[0].label, icon: accs[0].icon, accentColor: accs[0].accentColor },
        mkItem(advs[0], 2),
      ],
    },
    {
      tier: 7,
      zeniRequired: 700,
      isMilestone: false,
      headline: 'Cofre del Ki',
      rewards: [
        { kind: 'chest', id: 'ki', qty: 1, label: 'Cofre del Ki', icon: '🌀', accentColor: '#2DD4BF' },
        { kind: 'berries', qty: 100, label: '+100 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 8,
      zeniRequired: 800,
      isMilestone: false,
      headline: 'Provisiones Torre',
      rewards: [
        mkItem(advs[1], 2),
        { kind: 'coins', qty: 250, label: '+250 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 9,
      zeniRequired: 900,
      isMilestone: true,
      headline: 'Mascota de Temporada',
      rewards: [
        { kind: 'pet', id: pets[1].id, qty: 1, label: pets[1].label, icon: pets[1].icon, accentColor: pets[1].accentColor },
        { kind: 'berries', qty: 120, label: '+120 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 10,
      zeniRequired: 1000,
      isMilestone: true,
      headline: 'Guerrero Élite',
      rewards: [
        { kind: 'character', id: orderedChars[1].id, qty: 1, label: orderedChars[1].label, icon: orderedChars[1].icon, accentColor: orderedChars[1].accentColor },
        { kind: 'coins', qty: 320, label: '+320 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 11,
      zeniRequired: 1100,
      isMilestone: false,
      headline: 'Equipo y Energía',
      rewards: [
        { kind: 'accessory', id: accs[1].id, qty: 1, label: accs[1].label, icon: accs[1].icon, accentColor: accs[1].accentColor },
        mkItem(advs[2], 2),
      ],
    },
    {
      tier: 12,
      zeniRequired: 1200,
      isMilestone: false,
      headline: midChestKind === 'arena' ? 'Cofre de la Arena' : 'Cofre de Racha',
      rewards: [
        {
          kind: 'chest',
          id: midChestKind,
          qty: 1,
          label: midChestKind === 'arena' ? 'Cofre de la Arena' : 'Cofre de Racha',
          icon: midChestKind === 'arena' ? '⚔️' : '🔥',
          accentColor: midChestKind === 'arena' ? '#A855F7' : '#22C55E',
        },
        { kind: 'berries', qty: 150, label: '+150 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 13,
      zeniRequired: 1300,
      isMilestone: false,
      headline: 'Impulso Superior',
      rewards: [
        mkItem(advs[3], 2),
        { kind: 'coins', qty: 380, label: '+380 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 14,
      zeniRequired: 1400,
      isMilestone: true,
      headline: 'Mascota Campeona',
      rewards: [
        { kind: 'pet', id: pets[2].id, qty: 1, label: pets[2].label, icon: pets[2].icon, accentColor: pets[2].accentColor },
        { kind: 'berries', qty: 180, label: '+180 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 15,
      zeniRequired: 1500,
      isMilestone: true,
      headline: 'Leyenda de Temporada',
      rewards: [
        { kind: 'character', id: orderedChars[2].id, qty: 1, label: orderedChars[2].label, icon: orderedChars[2].icon, accentColor: orderedChars[2].accentColor },
        { kind: 'coins', qty: 450, label: '+450 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 16,
      zeniRequired: 1600,
      isMilestone: false,
      headline: 'Reliquia Suprema',
      rewards: [
        { kind: 'accessory', id: accs[2].id, qty: 1, label: accs[2].label, icon: accs[2].icon, accentColor: accs[2].accentColor },
        mkItem(highs[0], 1),
      ],
    },
    {
      tier: 17,
      zeniRequired: 1700,
      isMilestone: false,
      headline: 'Cofre del Despertar',
      rewards: [
        { kind: 'chest', id: 'despertar', qty: 1, label: 'Cofre del Despertar', icon: '⚡', accentColor: '#FACC15' },
        { kind: 'berries', qty: 220, label: '+220 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 18,
      zeniRequired: 1800,
      isMilestone: false,
      headline: 'Botín Místico',
      rewards: [
        mkItem(highs[1], 1),
        { kind: 'coins', qty: 550, label: '+550 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
    {
      tier: 19,
      zeniRequired: 1900,
      isMilestone: true,
      headline: 'Mascota Mítica',
      rewards: [
        { kind: 'pet', id: pets[3].id, qty: 1, label: pets[3].label, icon: pets[3].icon, accentColor: pets[3].accentColor },
        { kind: 'berries', qty: 280, label: '+280 Berries', icon: '🫐', accentColor: '#C084FC' },
      ],
    },
    {
      tier: 20,
      zeniRequired: 2000,
      isMilestone: true,
      headline: 'Gran Premio Final',
      rewards: [
        { kind: 'character', id: orderedChars[3].id, qty: 1, label: orderedChars[3].label, icon: orderedChars[3].icon, accentColor: orderedChars[3].accentColor },
        { kind: 'chest', id: 'legendario', qty: 1, label: 'Cofre Legendario', icon: '👑', accentColor: '#FB7185' },
        { kind: 'coins', qty: 800, label: '+800 Monedas', icon: '🪙', accentColor: '#FACC15' },
      ],
    },
  ];

  const charTierById: Record<string, number> = {
    [orderedChars[0].id]: 5,
    [orderedChars[1].id]: 10,
    [orderedChars[2].id]: 15,
    [orderedChars[3].id]: 20,
  };

  const info: BattlePassSeasonInfo = {
    seasonIndex: safeIdx,
    seasonNumber,
    seasonId,
    seasonName,
    themeAccent: theme.accent,
    startsAtMs,
    endsAtMs,
    tiers,
    activeCharIds: orderedChars.map((c) => c.id),
    charTierById,
  };

  SEASON_CACHE.set(safeIdx, info);
  return info;
}

export function getActiveBattlePassSeason(
  nowMs: number = Date.now()
): BattlePassSeasonInfo {
  return buildBattlePassSeason(getBattlePassSeasonIndex(nowMs));
}

export function formatBattlePassCountdown(
  endsAtMs: number,
  nowMs: number = Date.now()
): string {
  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const totalMinutes = Math.floor(remainingMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function normalizeBattlePassState(
  raw?: BattlePassState | null,
  nowMs: number = Date.now()
): BattlePassState {
  const active = getActiveBattlePassSeason(nowMs);
  if (!raw || raw.seasonId !== active.seasonId) {
    return {
      seasonId: active.seasonId,
      zeniXp: 0,
      zeniTotalEarned: 0,
      claimedTiers: [],
    };
  }
  const claimed = Array.isArray(raw.claimedTiers)
    ? Array.from(
        new Set(
          raw.claimedTiers
            .map((t) => Math.floor(Number(t)))
            .filter((t) => t >= 1 && t <= BATTLE_PASS_MAX_TIER)
        )
      ).sort((a, b) => a - b)
    : [];
  const zeniXp = Math.max(0, Math.floor(Number(raw.zeniXp || 0)));
  return {
    seasonId: active.seasonId,
    zeniXp,
    zeniTotalEarned: Math.max(zeniXp, Math.floor(Number(raw.zeniTotalEarned || 0))),
    claimedTiers: claimed,
    lastUpdatedAt: raw.lastUpdatedAt,
  };
}

export function getBattlePassProgress(
  user?: Pick<UserProfile, 'battlePass'> | null,
  nowMs: number = Date.now()
) {
  const season = getActiveBattlePassSeason(nowMs);
  const state = normalizeBattlePassState(user?.battlePass, nowMs);
  const maxXp = BATTLE_PASS_MAX_TIER * BATTLE_PASS_XP_PER_TIER;
  const clampedXp = Math.min(maxXp, state.zeniXp);
  const unlockedTier = Math.min(
    BATTLE_PASS_MAX_TIER,
    Math.floor(state.zeniXp / BATTLE_PASS_XP_PER_TIER)
  );
  const nextTier = Math.min(BATTLE_PASS_MAX_TIER, unlockedTier + 1);
  const xpInCurrentLevel =
    unlockedTier >= BATTLE_PASS_MAX_TIER
      ? BATTLE_PASS_XP_PER_TIER
      : state.zeniXp - unlockedTier * BATTLE_PASS_XP_PER_TIER;
  const progressPct = Math.round(
    (xpInCurrentLevel / BATTLE_PASS_XP_PER_TIER) * 100
  );
  const claimedSet = new Set(state.claimedTiers);
  const unclaimedTiers = season.tiers.filter(
    (t) => state.zeniXp >= t.zeniRequired && !claimedSet.has(t.tier)
  );

  return {
    season,
    countdown: formatBattlePassCountdown(season.endsAtMs, nowMs),
    state,
    zeniXp: state.zeniXp,
    clampedXp,
    maxXp,
    unlockedTier,
    nextTier,
    xpInCurrentLevel,
    progressPct,
    claimedSet,
    unclaimedTiers,
    unclaimedCount: unclaimedTiers.length,
    isMaxed: unlockedTier >= BATTLE_PASS_MAX_TIER,
  };
}

export function computeBattlePassZeniReward(params: {
  clearedFloorOrRoom: number;
  mode: 'torre' | 'salas';
  rewardMult?: number;
}): number {
  const lvl = Math.max(1, Math.floor(Number(params.clearedFloorOrRoom || 1)));
  const mult = Math.max(1, Number(params.rewardMult || 1));
  let base = params.mode === 'torre' ? 14 : 12;
  if (lvl >= 10) base += 3;
  if (lvl >= 25) base += 4;
  if (lvl % 25 === 0) {
    base += 30;
  } else if (lvl % 10 === 0) {
    base += 16;
  } else if (lvl % 5 === 0) {
    base += 10;
  }
  return Math.max(5, Math.round(base * mult));
}

export function addBattlePassZeni(
  user: UserProfile,
  amount: number,
  nowMs: number = Date.now()
): { nextState: BattlePassState; gained: number; unlockedNewTier: boolean } {
  const cur = normalizeBattlePassState(user.battlePass, nowMs);
  const gained = Math.max(0, Math.floor(Number(amount || 0)));
  const prevTier = Math.min(
    BATTLE_PASS_MAX_TIER,
    Math.floor(cur.zeniXp / BATTLE_PASS_XP_PER_TIER)
  );
  const nextXp = cur.zeniXp + gained;
  const nextTier = Math.min(
    BATTLE_PASS_MAX_TIER,
    Math.floor(nextXp / BATTLE_PASS_XP_PER_TIER)
  );
  return {
    nextState: {
      ...cur,
      zeniXp: nextXp,
      zeniTotalEarned: (cur.zeniTotalEarned || 0) + gained,
      lastUpdatedAt: new Date(nowMs).toISOString(),
    },
    gained,
    unlockedNewTier: nextTier > prevTier,
  };
}

export function isValidBodegaChestKind(id?: string): id is BodegaChestKind {
  return (
    id === 'dojo' ||
    id === 'ki' ||
    id === 'arena' ||
    id === 'racha' ||
    id === 'despertar' ||
    id === 'legendario'
  );
}
