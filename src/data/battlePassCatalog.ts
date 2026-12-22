import type { BattlePassState, BodegaChestKind, UserProfile } from '../types/animefit.ts';

export const BATTLE_PASS_SEASON_ID = 's1_coliseo';
export const BATTLE_PASS_SEASON_NAME = 'Temporada 1 · Ascenso del Coliseo';
export const BATTLE_PASS_TOKEN_NAME = 'Zeni';
export const BATTLE_PASS_TOKEN_LABEL = 'Fichas Zeni';
export const BATTLE_PASS_TOKEN_ICON = '💠';
export const BATTLE_PASS_XP_PER_TIER = 100;
export const BATTLE_PASS_MAX_TIER = 20;

export const BATTLE_PASS_EXCLUSIVE_CHAR_IDS = new Set<string>([
  'hit',
  'madara',
  'shanks',
  'sukuna',
]);

export const BATTLE_PASS_CHAR_TIER_BY_ID: Record<string, number> = {
  hit: 5,
  madara: 10,
  shanks: 15,
  sukuna: 20,
};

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

export const BATTLE_PASS_TIERS: BattlePassTierDef[] = [
  {
    tier: 1,
    zeniRequired: 100,
    isMilestone: false,
    headline: 'Kit de Inicio',
    rewards: [
      { kind: 'item', id: 'xp_ichiraku_ramen', qty: 2, label: 'Ramen Ichiraku ×2', icon: '🍜', accentColor: '#F97316' },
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
      { kind: 'item', id: 'tac_senzu_bean', qty: 2, label: 'Semilla Senzu ×2', icon: '🫘', accentColor: '#22C55E' },
      { kind: 'coins', qty: 160, label: '+160 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 4,
    zeniRequired: 400,
    isMilestone: true,
    headline: 'Mascota Chibi',
    rewards: [
      { kind: 'pet', id: 'pet_voltchu', qty: 1, label: 'Voltchu (Mascota)', icon: '⚡', accentColor: '#FACC15' },
      { kind: 'berries', qty: 80, label: '+80 Berries', icon: '🫐', accentColor: '#C084FC' },
    ],
  },
  {
    tier: 5,
    zeniRequired: 500,
    isMilestone: true,
    headline: 'Guerrero Exclusivo',
    rewards: [
      { kind: 'character', id: 'hit', qty: 1, label: 'Hit (Asesino U6)', icon: '⏱️', accentColor: '#A855F7' },
      { kind: 'coins', qty: 220, label: '+220 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 6,
    zeniRequired: 600,
    isMilestone: false,
    headline: 'Reliquia y Gravedad',
    rewards: [
      { kind: 'accessory', id: 'acc_amulet_4star_ball', qty: 1, label: 'Esfera de 4 Estrellas', icon: '🟠', accentColor: '#F59E0B' },
      { kind: 'item', id: 'xp_capsule_gravity', qty: 2, label: 'Cápsula Gravedad ×2', icon: '💊', accentColor: '#38BDF8' },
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
      { kind: 'item', id: 'surv_slayer_ration', qty: 2, label: 'Ración Cazadores ×2', icon: '🍙', accentColor: '#22C55E' },
      { kind: 'coins', qty: 250, label: '+250 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 9,
    zeniRequired: 900,
    isMilestone: true,
    headline: 'Mascota Ninja',
    rewards: [
      { kind: 'pet', id: 'pet_greninshuri', qty: 1, label: 'Greninshuri (Mascota)', icon: '🌊', accentColor: '#38BDF8' },
      { kind: 'berries', qty: 120, label: '+120 Berries', icon: '🫐', accentColor: '#C084FC' },
    ],
  },
  {
    tier: 10,
    zeniRequired: 1000,
    isMilestone: true,
    headline: 'Leyenda Uchiha',
    rewards: [
      { kind: 'character', id: 'madara', qty: 1, label: 'Madara Uchiha', icon: '🪭', accentColor: '#EF4444' },
      { kind: 'coins', qty: 320, label: '+320 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 11,
    zeniRequired: 1100,
    isMilestone: false,
    headline: 'Manto y Poder',
    rewards: [
      { kind: 'accessory', id: 'acc_armor_akatsuki_cloak', qty: 1, label: 'Capa Akatsuki', icon: '☁️', accentColor: '#EF4444' },
      { kind: 'item', id: 'tac_plus_ultra_boost', qty: 2, label: 'One For All ×2', icon: '⚡', accentColor: '#22C55E' },
    ],
  },
  {
    tier: 12,
    zeniRequired: 1200,
    isMilestone: false,
    headline: 'Cofre de la Arena',
    rewards: [
      { kind: 'chest', id: 'arena', qty: 1, label: 'Cofre de la Arena', icon: '⚔️', accentColor: '#A855F7' },
      { kind: 'berries', qty: 150, label: '+150 Berries', icon: '🫐', accentColor: '#C084FC' },
    ],
  },
  {
    tier: 13,
    zeniRequired: 1300,
    isMilestone: false,
    headline: 'Impulso Alquímico',
    rewards: [
      { kind: 'item', id: 'xp_philosopher_drop', qty: 2, label: 'Fragmento Alquímico ×2', icon: '⚗️', accentColor: '#FACC15' },
      { kind: 'coins', qty: 380, label: '+380 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 14,
    zeniRequired: 1400,
    isMilestone: true,
    headline: 'Mascota Campeona',
    rewards: [
      { kind: 'pet', id: 'pet_wargrey_mini', qty: 1, label: 'WarGrey Mini (Mascota)', icon: '🛡️', accentColor: '#F97316' },
      { kind: 'berries', qty: 180, label: '+180 Berries', icon: '🫐', accentColor: '#C084FC' },
    ],
  },
  {
    tier: 15,
    zeniRequired: 1500,
    isMilestone: true,
    headline: 'Emperador del Mar',
    rewards: [
      { kind: 'character', id: 'shanks', qty: 1, label: 'Shanks (Yonko)', icon: '🦁', accentColor: '#EF4444' },
      { kind: 'coins', qty: 450, label: '+450 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 16,
    zeniRequired: 1600,
    isMilestone: false,
    headline: 'Anillo Monarca y Fénix',
    rewards: [
      { kind: 'accessory', id: 'acc_ring_shadow_monarch', qty: 1, label: 'Anillo Monarca Sombrío', icon: '💍', accentColor: '#A855F7' },
      { kind: 'item', id: 'tac_phoenix_autorevive', qty: 1, label: 'Tótem Fénix ×1', icon: '🔥', accentColor: '#FACC15' },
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
    headline: 'Esencia del Sistema',
    rewards: [
      { kind: 'item', id: 'xp_system_essence', qty: 1, label: 'Cristal del Sistema ×1', icon: '💠', accentColor: '#A855F7' },
      { kind: 'coins', qty: 550, label: '+550 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
  {
    tier: 19,
    zeniRequired: 1900,
    isMilestone: true,
    headline: 'Mascota Mítica',
    rewards: [
      { kind: 'pet', id: 'pet_omnimon_royal', qty: 1, label: 'Omnimon Royal (Mascota)', icon: '👑', accentColor: '#FDE047' },
      { kind: 'berries', qty: 280, label: '+280 Berries', icon: '🫐', accentColor: '#C084FC' },
    ],
  },
  {
    tier: 20,
    zeniRequired: 2000,
    isMilestone: true,
    headline: 'Gran Premio Final',
    rewards: [
      { kind: 'character', id: 'sukuna', qty: 1, label: 'Ryomen Sukuna', icon: '⛩️', accentColor: '#EF4444' },
      { kind: 'chest', id: 'legendario', qty: 1, label: 'Cofre Legendario', icon: '👑', accentColor: '#FB7185' },
      { kind: 'coins', qty: 800, label: '+800 Monedas', icon: '🪙', accentColor: '#FACC15' },
    ],
  },
];

export function normalizeBattlePassState(
  raw?: BattlePassState | null
): BattlePassState {
  if (!raw || raw.seasonId !== BATTLE_PASS_SEASON_ID) {
    return {
      seasonId: BATTLE_PASS_SEASON_ID,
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
    seasonId: BATTLE_PASS_SEASON_ID,
    zeniXp,
    zeniTotalEarned: Math.max(zeniXp, Math.floor(Number(raw.zeniTotalEarned || 0))),
    claimedTiers: claimed,
    lastUpdatedAt: raw.lastUpdatedAt,
  };
}

export function getBattlePassProgress(user?: Pick<UserProfile, 'battlePass'> | null) {
  const state = normalizeBattlePassState(user?.battlePass);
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
  const unclaimedTiers = BATTLE_PASS_TIERS.filter(
    (t) => state.zeniXp >= t.zeniRequired && !claimedSet.has(t.tier)
  );

  return {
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
  amount: number
): { nextState: BattlePassState; gained: number; unlockedNewTier: boolean } {
  const cur = normalizeBattlePassState(user.battlePass);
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
      lastUpdatedAt: new Date().toISOString(),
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
