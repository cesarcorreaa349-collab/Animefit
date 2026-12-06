import type {
  AccessorySetBonusTier,
  AccessorySetDef,
  AccessorySlot,
  AccessoryStats,
  AnimeAccessoryDef,
  EquippedAccessories,
  ShopItemRarity,
  UserProfile,
} from '../types/animefit';
import {
  ACCESSORY_SETS,
  GENERATED_ANIME_ACCESSORIES,
} from './accessoriesCatalogData';
import { toShopLocalDateKey } from './shopCatalog';

/**
 * Secondary anime-themed currency: Berries (One Piece), visually separated from
 * main gold coins (#FACC15) by its teal-cyan color (#2DD4BF) and distinct emblem.
 */
export const SECONDARY_CURRENCY_NAME = 'Berries';
export const SECONDARY_CURRENCY_SHORT = 'Berries';
export const SECONDARY_CURRENCY_COLOR = '#2DD4BF';
export const SECONDARY_CURRENCY_ICON = '🫐';

export const ACCESSORY_DAILY_SHOP_SIZE = 9;
export const ACCESSORY_HAS_DAILY_PURCHASE_LIMIT = false;
export const ACCESSORY_SUPPLY_CRATE_COST = 90;
export const ACCESSORY_MAX_MASTERY = 5;

export function getAccessoryReinforceCost(price: number): number {
  return Math.max(30, Math.round(price * 0.45));
}

export const ACCESSORY_SLOT_ORDER: AccessorySlot[] = [
  'helm',
  'armor',
  'ring',
  'amulet',
  'gloves',
  'boots',
  'weapon',
  'halo',
  'orb',
];

export const ACCESSORY_SLOT_LABELS: Record<AccessorySlot, string> = {
  helm: 'Casco / Frente',
  armor: 'Armadura / Capa',
  ring: 'Anillo / Sello',
  amulet: 'Amuleto / Reliquia',
  gloves: 'Guantes / Brazaletes',
  boots: 'Botas / Grebas',
  weapon: 'Arma / Hoja',
  halo: 'Aureola / Núcleo',
  orb: 'Orbes / Cristales / Consumibles de Sala',
};

export const ACCESSORY_SLOT_SHORT_LABELS: Record<AccessorySlot, string> = {
  helm: 'Casco',
  armor: 'Armadura',
  ring: 'Anillo',
  amulet: 'Amuleto',
  gloves: 'Guantes',
  boots: 'Botas',
  weapon: 'Arma',
  halo: 'Aureola',
  orb: 'Orbes / Sala',
};

export const ACCESSORY_SLOT_ROLES: Record<AccessorySlot, string> = {
  helm: 'HP, DEF, Ki y Crítico',
  armor: 'HP, DEF y Escudo',
  ring: 'ATK, Crítico y Ki',
  amulet: 'HP, Ki y Cura de Sala',
  gloves: 'Vel. Ataque, ATK y Crítico',
  boots: 'Vel. Mov. y -Enfriamiento Dash',
  weapon: 'ATK alto y Daño en Oleadas',
  halo: 'Energía/Ki, DEF y Regeneración',
  orb: 'Efecto rápido de Sala, Escudo y Ki',
};

export const ACCESSORY_SLOT_ICONS: Record<AccessorySlot, string> = {
  helm: '🪖',
  armor: '🥋',
  ring: '💍',
  amulet: '🔮',
  gloves: '🥊',
  boots: '🥾',
  weapon: '⚔️',
  halo: '😇',
  orb: '💠',
};

export { ACCESSORY_SETS };
export const ANIME_ACCESSORIES: AnimeAccessoryDef[] = GENERATED_ANIME_ACCESSORIES;

const ACCESSORY_BY_ID = new Map<string, AnimeAccessoryDef>(
  ANIME_ACCESSORIES.map((item) => [item.id, item])
);
const SET_BY_ID = new Map<string, AccessorySetDef>(
  ACCESSORY_SETS.map((s) => [s.id, s])
);

export function getAccessoryById(
  id?: string | null
): AnimeAccessoryDef | undefined {
  if (!id) return undefined;
  return ACCESSORY_BY_ID.get(id);
}

export function getAccessorySetById(
  setId?: string | null
): AccessorySetDef | undefined {
  if (!setId) return undefined;
  return SET_BY_ID.get(setId);
}

export function getAccessoryMasteryLevel(
  user?: Pick<UserProfile, 'accessoryDuplicates'> | null,
  accessoryId?: string | null
): number {
  if (!user || !accessoryId || !user.accessoryDuplicates) return 0;
  const raw = Number(user.accessoryDuplicates[accessoryId] || 0);
  if (!Number.isFinite(raw) || raw <= 0) return 0;
  return Math.min(ACCESSORY_MAX_MASTERY, Math.floor(raw));
}

export function getEffectiveAccessoryStats(
  acc: AnimeAccessoryDef,
  masteryLevel = 0
): AccessoryStats {
  const safeLv = Math.max(0, Math.min(ACCESSORY_MAX_MASTERY, Math.floor(masteryLevel)));
  const mult = 1 + safeLv * 0.08;
  const src = acc.stats || {};
  const scaleInt = (v?: number) =>
    typeof v === 'number' && Number.isFinite(v) && v > 0
      ? Math.max(1, Math.round(v * mult))
      : undefined;

  return {
    atk: scaleInt(src.atk),
    hp: scaleInt(src.hp),
    def: scaleInt(src.def),
    moveSpeedPct: scaleInt(src.moveSpeedPct),
    atkSpeedPct: scaleInt(src.atkSpeedPct),
    critPct: scaleInt(src.critPct),
    cooldownPct: scaleInt(src.cooldownPct),
    kiBonus: scaleInt(src.kiBonus),
    roomShield: src.roomShield && src.roomShield > 0 ? src.roomShield : undefined,
    roomHealPct: src.roomHealPct && src.roomHealPct > 0 ? src.roomHealPct : undefined,
    roomWaveDmgPct: scaleInt(src.roomWaveDmgPct),
  };
}

export function formatAccessoryStatChips(
  stats: AccessoryStats,
  maxChips = 6
): string[] {
  const chips: string[] = [];
  if (stats.atk) chips.push(`+${stats.atk} ATK`);
  if (stats.hp) chips.push(`+${stats.hp} HP`);
  if (stats.def) chips.push(`+${stats.def}% DEF`);
  if (stats.atkSpeedPct) chips.push(`+${stats.atkSpeedPct}% Vel. Atq.`);
  if (stats.moveSpeedPct) chips.push(`+${stats.moveSpeedPct}% Vel. Mov.`);
  if (stats.critPct) chips.push(`+${stats.critPct}% Crítico`);
  if (stats.cooldownPct) chips.push(`-${stats.cooldownPct}% Enfr.`);
  if (stats.kiBonus) chips.push(`+${stats.kiBonus} Ki`);
  if (stats.roomWaveDmgPct) chips.push(`+${stats.roomWaveDmgPct}% Daño Salas`);
  if (stats.roomShield) chips.push(`+${stats.roomShield} Escudo Sala`);
  if (stats.roomHealPct) chips.push(`+${stats.roomHealPct}% Cura/Sala`);
  return chips.slice(0, maxChips);
}

export function addAccessoryStats(
  target: Required<AccessoryStats>,
  addition?: AccessoryStats | null
): void {
  if (!addition) return;
  target.atk += Number(addition.atk || 0);
  target.hp += Number(addition.hp || 0);
  target.def += Number(addition.def || 0);
  target.moveSpeedPct += Number(addition.moveSpeedPct || 0);
  target.atkSpeedPct += Number(addition.atkSpeedPct || 0);
  target.critPct += Number(addition.critPct || 0);
  target.cooldownPct += Number(addition.cooldownPct || 0);
  target.kiBonus += Number(addition.kiBonus || 0);
  target.roomShield += Number(addition.roomShield || 0);
  target.roomHealPct += Number(addition.roomHealPct || 0);
  target.roomWaveDmgPct += Number(addition.roomWaveDmgPct || 0);
}

export interface AccessorySetProgressEntry {
  set: AccessorySetDef;
  count: number;
  activeTiers: AccessorySetBonusTier[];
  nextTier: AccessorySetBonusTier | null;
}

export interface AccessoryLoadoutSummary {
  equippedList: AnimeAccessoryDef[];
  totalStats: Required<AccessoryStats>;
  setProgress: AccessorySetProgressEntry[];
  activeSynergiesCount: number;
  powerScore: number;
}

export function computeStatsPowerScore(stats: AccessoryStats): number {
  return (
    Number(stats.atk || 0) * 3.4 +
    Number(stats.hp || 0) * 0.42 +
    Number(stats.def || 0) * 3.1 +
    Number(stats.atkSpeedPct || 0) * 2.8 +
    Number(stats.moveSpeedPct || 0) * 2.4 +
    Number(stats.critPct || 0) * 3.2 +
    Number(stats.cooldownPct || 0) * 2.9 +
    Number(stats.kiBonus || 0) * 1.4 +
    Number(stats.roomWaveDmgPct || 0) * 2.6 +
    Number(stats.roomShield || 0) * 26 +
    Number(stats.roomHealPct || 0) * 5.2
  );
}

export function computeAccessoryLoadoutSummary(
  equipped?: EquippedAccessories | null,
  user?: Pick<UserProfile, 'accessoryDuplicates'> | null
): AccessoryLoadoutSummary {
  const equippedList = getEquippedAccessoriesList(equipped);
  const totalStats: Required<AccessoryStats> = {
    atk: 0,
    hp: 0,
    def: 0,
    moveSpeedPct: 0,
    atkSpeedPct: 0,
    critPct: 0,
    cooldownPct: 0,
    kiBonus: 0,
    roomShield: 0,
    roomHealPct: 0,
    roomWaveDmgPct: 0,
  };

  const setCountMap = new Map<string, number>();
  for (const item of equippedList) {
    const mastery = getAccessoryMasteryLevel(user, item.id);
    const eff = getEffectiveAccessoryStats(item, mastery);
    addAccessoryStats(totalStats, eff);
    if (item.setId) {
      setCountMap.set(item.setId, (setCountMap.get(item.setId) || 0) + 1);
    }
  }

  const setProgress: AccessorySetProgressEntry[] = [];
  let activeSynergiesCount = 0;

  for (const [setId, count] of setCountMap.entries()) {
    const setDef = SET_BY_ID.get(setId);
    if (!setDef) continue;
    const activeTiers = setDef.tiers.filter((t) => count >= t.piecesRequired);
    const nextTier =
      setDef.tiers.find((t) => count < t.piecesRequired) || null;
    for (const tier of activeTiers) {
      addAccessoryStats(totalStats, tier.stats);
      activeSynergiesCount += 1;
    }
    setProgress.push({
      set: setDef,
      count,
      activeTiers,
      nextTier,
    });
  }

  setProgress.sort((a, b) => {
    if (b.activeTiers.length !== a.activeTiers.length) {
      return b.activeTiers.length - a.activeTiers.length;
    }
    return b.count - a.count;
  });

  const powerScore = Math.round(computeStatsPowerScore(totalStats));

  return {
    equippedList,
    totalStats,
    setProgress,
    activeSynergiesCount,
    powerScore,
  };
}

const RARITY_WEIGHT: Record<ShopItemRarity, number> = {
  común: 10,
  raro: 24,
  épico: 45,
  legendario: 75,
  mítico: 110,
};

export function scoreSingleAccessory(
  acc: AnimeAccessoryDef,
  user?: Pick<UserProfile, 'accessoryDuplicates'> | null,
  activeSetCounts?: Map<string, number>
): number {
  const mastery = getAccessoryMasteryLevel(user, acc.id);
  const effStats = getEffectiveAccessoryStats(acc, mastery);
  let score = RARITY_WEIGHT[acc.rarity] + computeStatsPowerScore(effStats);

  if (acc.setId && activeSetCounts) {
    const currentInOtherSlots = activeSetCounts.get(acc.setId) || 0;
    const setDef = SET_BY_ID.get(acc.setId);
    if (setDef) {
      for (const tier of setDef.tiers) {
        if (currentInOtherSlots + 1 === tier.piecesRequired) {
          score += computeStatsPowerScore(tier.stats) * 0.95;
        } else if (currentInOtherSlots + 1 > tier.piecesRequired) {
          score += 6;
        }
      }
      if (currentInOtherSlots > 0) {
        score += 10;
      }
    }
  }
  return score;
}

export function findBestAccessoryForSlot(
  user: Pick<
    UserProfile,
    'ownedAccessories' | 'equippedAccessories' | 'accessoryDuplicates'
  >,
  slot: AccessorySlot
): AnimeAccessoryDef | undefined {
  const ownedIds = getOwnedAccessoryIds(user);
  const candidates = ownedIds
    .map((id) => getAccessoryById(id))
    .filter((a): a is AnimeAccessoryDef => Boolean(a && a.slot === slot));

  if (candidates.length === 0) return undefined;

  const currentEq = user.equippedAccessories || {};
  const otherSetCounts = new Map<string, number>();
  for (const s of ACCESSORY_SLOT_ORDER) {
    if (s === slot) continue;
    const eq = getAccessoryById(currentEq[getAccessorySlotKey(s)]);
    if (eq?.setId) {
      otherSetCounts.set(eq.setId, (otherSetCounts.get(eq.setId) || 0) + 1);
    }
  }

  let best = candidates[0];
  let bestScore = scoreSingleAccessory(best, user, otherSetCounts);
  for (let i = 1; i < candidates.length; i += 1) {
    const cand = candidates[i];
    const sc = scoreSingleAccessory(cand, user, otherSetCounts);
    if (sc > bestScore) {
      best = cand;
      bestScore = sc;
    }
  }
  return best;
}

export function computeBestAccessoryLoadout(
  user: Pick<
    UserProfile,
    'ownedAccessories' | 'equippedAccessories' | 'accessoryDuplicates'
  >
): {
  equippedAccessories: EquippedAccessories;
  changedSlots: AccessorySlot[];
  equippedItems: AnimeAccessoryDef[];
  summary: AccessoryLoadoutSummary;
} {
  const ownedIds = getOwnedAccessoryIds(user);
  const bySlot = new Map<AccessorySlot, AnimeAccessoryDef[]>();
  for (const slot of ACCESSORY_SLOT_ORDER) {
    bySlot.set(slot, []);
  }
  for (const id of ownedIds) {
    const def = getAccessoryById(id);
    if (def) {
      bySlot.get(def.slot)?.push(def);
    }
  }

  // Pass 1: Pure individual power + rarity pick per slot
  const chosen: Partial<Record<AccessorySlot, AnimeAccessoryDef>> = {};
  for (const slot of ACCESSORY_SLOT_ORDER) {
    const list = bySlot.get(slot) || [];
    if (list.length === 0) continue;
    let best = list[0];
    let bestSc = scoreSingleAccessory(best, user);
    for (let i = 1; i < list.length; i += 1) {
      const sc = scoreSingleAccessory(list[i], user);
      if (sc > bestSc) {
        best = list[i];
        bestSc = sc;
      }
    }
    chosen[slot] = best;
  }

  // Pass 2 & 3: Coordinate-descent synergy optimization across all 9 slots
  for (let pass = 0; pass < 2; pass += 1) {
    for (const slot of ACCESSORY_SLOT_ORDER) {
      const list = bySlot.get(slot) || [];
      if (list.length <= 1) continue;

      const otherCounts = new Map<string, number>();
      for (const s of ACCESSORY_SLOT_ORDER) {
        if (s === slot) continue;
        const picked = chosen[s];
        if (picked?.setId) {
          otherCounts.set(picked.setId, (otherCounts.get(picked.setId) || 0) + 1);
        }
      }

      let best = chosen[slot] || list[0];
      let bestSc = scoreSingleAccessory(best, user, otherCounts);
      for (const cand of list) {
        const sc = scoreSingleAccessory(cand, user, otherCounts);
        if (sc > bestSc) {
          best = cand;
          bestSc = sc;
        }
      }
      chosen[slot] = best;
    }
  }

  const prevEq = user.equippedAccessories || {};
  const nextEq: EquippedAccessories = { ...prevEq };
  const changedSlots: AccessorySlot[] = [];
  const equippedItems: AnimeAccessoryDef[] = [];

  for (const slot of ACCESSORY_SLOT_ORDER) {
    const slotKey = getAccessorySlotKey(slot);
    const picked = chosen[slot];
    if (picked) {
      if (prevEq[slotKey] !== picked.id) {
        changedSlots.push(slot);
      }
      nextEq[slotKey] = picked.id;
      equippedItems.push(picked);
    }
  }

  const summary = computeAccessoryLoadoutSummary(nextEq, user);
  return {
    equippedAccessories: nextEq,
    changedSlots,
    equippedItems,
    summary,
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0 || 1;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Deterministic daily rotation of 9 anime accessories keyed by local calendar date YYYY-MM-DD.
 * Guarantees exactly 1 piece from each of the 9 slots every day.
 */
export function getDailyAccessoryShopRotation(
  dateKey: string = toShopLocalDateKey(new Date())
): {
  dateKey: string;
  items: AnimeAccessoryDef[];
} {
  const safeKey = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    ? dateKey
    : toShopLocalDateKey(new Date());
  const rng = seededRandom(hashSeed(`animefit_accessories_9slots_v3:${safeKey}`));
  const chosen: AnimeAccessoryDef[] = [];

  for (const slot of ACCESSORY_SLOT_ORDER) {
    const pool = shuffleWithRng(
      ANIME_ACCESSORIES.filter((a) => a.slot === slot),
      rng
    );
    if (pool[0]) {
      chosen.push(pool[0]);
    }
  }

  return {
    dateKey: safeKey,
    items: chosen.slice(0, ACCESSORY_DAILY_SHOP_SIZE),
  };
}

export function getUserAccessoryDailyPurchasesCount(
  user: Pick<UserProfile, 'accessoryShopDailyPurchases'>,
  dateKey: string = toShopLocalDateKey(new Date())
): number {
  const tracker = user.accessoryShopDailyPurchases;
  if (!tracker || tracker.dateKey !== dateKey) return 0;
  return Math.max(0, Math.floor(Number(tracker.itemsBought || 0)));
}

export function getOwnedAccessoryIds(
  user: Pick<UserProfile, 'ownedAccessories'>
): string[] {
  if (!Array.isArray(user.ownedAccessories)) return [];
  return Array.from(
    new Set(
      user.ownedAccessories
        .map(String)
        .filter((id) => ACCESSORY_BY_ID.has(id))
    )
  );
}

export function getEquippedAccessoriesList(
  equipped?: EquippedAccessories | null
): AnimeAccessoryDef[] {
  if (!equipped) return [];
  const out: AnimeAccessoryDef[] = [];
  for (const slot of ACCESSORY_SLOT_ORDER) {
    const id = equipped[getAccessorySlotKey(slot)];
    const def = getAccessoryById(id);
    if (def) out.push(def);
  }
  return out;
}

export function getAccessorySlotKey(
  slot: AccessorySlot
): keyof EquippedAccessories {
  switch (slot) {
    case 'helm':
      return 'helmId';
    case 'armor':
      return 'armorId';
    case 'ring':
      return 'ringId';
    case 'amulet':
      return 'amuletId';
    case 'gloves':
      return 'glovesId';
    case 'boots':
      return 'bootsId';
    case 'weapon':
      return 'weaponId';
    case 'halo':
      return 'haloId';
    case 'orb':
      return 'orbId';
  }
}
