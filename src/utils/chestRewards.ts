import {
  ACCESSORY_MAX_MASTERY,
  ANIME_ACCESSORIES,
  getAccessoryById,
  getOwnedAccessoryIds,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { CHARACTERS } from '../data/characters';
import { getOwnedPetIds, MINI_PETS_CATALOG } from '../data/petsCatalog';
import {
  getCharacterShopPrice,
  getResaleValue,
  getShopItemById,
  getUnlockedCharacterIds,
  isSingleOwnershipCosmetic,
  SHOP_ITEMS,
} from '../data/shopCatalog';
import {
  BODEGA_CHEST_META,
  createBodegaChestItem,
  resolveRoomMilestoneChestKind,
  resolveTowerRunChestKind,
} from '../data/bodegaCatalog';
import type {
  BodegaChestItem,
  BodegaChestKind,
  BossMilestoneDropResult,
  ChestRewardEntry,
  ChestRewardSummary,
  ChestRulesProgress,
  ModeChestProgress,
  NewContentIndicators,
  ShopItemRarity,
  UserInventoryEntry,
  UserProfile,
} from '../types/animefit';

const COMMON_ONLY_ITEMS = SHOP_ITEMS.filter((it) => it.rarity === 'común');
const BASIC_CHEST_ITEMS =
  COMMON_ONLY_ITEMS.length > 0
    ? COMMON_ONLY_ITEMS
    : SHOP_ITEMS.filter((it) => it.price <= 65);
const RARE_CHEST_ITEMS = SHOP_ITEMS.filter(
  (it) => it.rarity === 'raro' || it.rarity === 'épico'
);
const EPIC_PLUS_CHEST_ITEMS = SHOP_ITEMS.filter(
  (it) => it.rarity === 'épico' || it.rarity === 'legendario'
);

function pickRandom<T>(arr: readonly T[], rng: () => number): T {
  const idx = Math.min(arr.length - 1, Math.max(0, Math.floor(rng() * arr.length)));
  return arr[idx];
}

function getStandardChestTierInfo(distanceScore: number): {
  tierLabel: string;
  accentColor: string;
  bandNudge: number;
} {
  if (distanceScore >= 50) {
    return {
      tierLabel: 'Cofre Estándar · Rango Legendario',
      accentColor: '#FACC15',
      bandNudge: 0.35,
    };
  }
  if (distanceScore >= 20) {
    return {
      tierLabel: 'Cofre Estándar · Rango Oro',
      accentColor: '#F59E0B',
      bandNudge: 0.22,
    };
  }
  if (distanceScore >= 5) {
    return {
      tierLabel: 'Cofre Estándar · Rango Plata',
      accentColor: '#E2E8F0',
      bandNudge: 0.1,
    };
  }
  return {
    tierLabel: 'Cofre Estándar · Rango Bronce',
    accentColor: '#94A3B8',
    bandNudge: 0,
  };
}

/**
 * Coin roll strictly split into non-overlapping probability bands:
 * - [0.00, 0.75)   -> 75.0% : 10..70 coins
 * - [0.75, 0.875)  -> 12.5% : 71..100 coins
 * - [0.875, 1.00)  -> 12.5% : 101..150 coins
 */
export function rollStandardChestCoins(
  rng: () => number = Math.random,
  bandNudge = 0
): number {
  const r = rng();
  const rawInner = rng();
  const inner = Math.min(0.999999, rawInner + (1 - rawInner) * Math.max(0, Math.min(0.45, bandNudge)));

  if (r < 0.75) {
    return 8 + Math.floor(inner * 35); // 8..42 inclusive
  }
  if (r < 0.875) {
    return 43 + Math.floor(inner * 23); // 43..65 inclusive
  }
  return 66 + Math.floor(inner * 30); // 66..95 inclusive
}

function buildShopItemChestEntry(
  itemId: string,
  quantity: number,
  ownedSingleCosmetics: Set<string>
): ChestRewardEntry {
  const def = getShopItemById(itemId) || SHOP_ITEMS[0];
  const isSingle = isSingleOwnershipCosmetic(def.category);
  if (isSingle && ownedSingleCosmetics.has(def.id)) {
    const compCoins = Math.max(25, getResaleValue(def.price));
    return {
      kind: 'shop_item',
      id: def.id,
      name: def.name,
      icon: def.icon,
      anime: def.anime,
      rarity: def.rarity,
      quantity: 1,
      isDuplicateCompensation: true,
      compensationCoins: compCoins,
      compensationText: `Repetido → +${compCoins} monedas`,
    };
  }
  if (isSingle) {
    ownedSingleCosmetics.add(def.id);
  }
  return {
    kind: 'shop_item',
    id: def.id,
    name: def.name,
    icon: def.icon,
    anime: def.anime,
    rarity: def.rarity,
    quantity: isSingle ? 1 : Math.max(1, quantity),
  };
}

function buildCharacterChestEntry(
  charId: string,
  unlockedCharsSet: Set<string>
): ChestRewardEntry {
  const ch = CHARACTERS.find((c) => c.id === charId) || CHARACTERS[0];
  const phase1 = ch.stages[0]?.phase || 'Fase 1';
  if (unlockedCharsSet.has(ch.id)) {
    const basePrice = getCharacterShopPrice(ch.id);
    const compCoins = Math.min(180, Math.max(40, Math.round(basePrice * 0.035)));
    const compXp = Math.min(240, Math.max(55, Math.round(basePrice * 0.045)));
    return {
      kind: 'character',
      id: ch.id,
      name: `${ch.name} (${phase1})`,
      icon: ch.icon,
      anime: ch.anime,
      rarity: 'personaje',
      quantity: 1,
      isDuplicateCompensation: true,
      compensationCoins: compCoins,
      compensationXp: compXp,
      compensationText: `Guerrero repetido → +${compCoins} monedas · +${compXp} XP`,
    };
  }
  unlockedCharsSet.add(ch.id);
  return {
    kind: 'character',
    id: ch.id,
    name: `${ch.name} (${phase1})`,
    icon: ch.icon,
    anime: ch.anime,
    rarity: 'personaje',
    quantity: 1,
  };
}

function buildAccessoryChestEntry(
  accessoryId: string,
  ownedAccSet: Set<string>
): ChestRewardEntry {
  const acc = getAccessoryById(accessoryId) || ANIME_ACCESSORIES[0];
  if (ownedAccSet.has(acc.id)) {
    const compSec = Math.max(20, Math.round(acc.price * 0.65));
    return {
      kind: 'accessory',
      id: acc.id,
      name: acc.name,
      icon: acc.icon,
      anime: acc.anime,
      rarity: acc.rarity,
      quantity: 1,
      isDuplicateCompensation: true,
      compensationSecondary: compSec,
      compensationText: `Repetido → ${SECONDARY_CURRENCY_ICON} +${compSec} ${SECONDARY_CURRENCY_NAME} · ★ +1 Maestría`,
    };
  }
  ownedAccSet.add(acc.id);
  return {
    kind: 'accessory',
    id: acc.id,
    name: acc.name,
    icon: acc.icon,
    anime: acc.anime,
    rarity: acc.rarity,
    quantity: 1,
  };
}

function buildPetChestEntry(
  petId: string,
  ownedPetSet: Set<string>
): ChestRewardEntry {
  const pet = MINI_PETS_CATALOG.find((p) => p.id === petId) || MINI_PETS_CATALOG[0];
  if (ownedPetSet.has(pet.id)) {
    const compSec = Math.min(140, Math.max(35, Math.round(pet.priceSecondary * 0.06)));
    const compCoins = Math.min(200, Math.max(55, Math.round(pet.priceCoins * 0.025)));
    return {
      kind: 'mini_pet',
      id: pet.id,
      name: `${pet.name} (${pet.franchise})`,
      icon: '🐾',
      anime: pet.franchise,
      rarity: 'legendario',
      quantity: 1,
      isDuplicateCompensation: true,
      compensationSecondary: compSec,
      compensationCoins: compCoins,
      compensationText: `Mascota repetida → ${SECONDARY_CURRENCY_ICON} +${compSec} ${SECONDARY_CURRENCY_NAME} · 🪙 +${compCoins}`,
    };
  }
  ownedPetSet.add(pet.id);
  return {
    kind: 'mini_pet',
    id: pet.id,
    name: `${pet.name} (${pet.franchise})`,
    icon: '🐾',
    anime: pet.franchise,
    rarity: 'legendario',
    quantity: 1,
  };
}

/**
 * Standard Chest (Archero Tower run end/close OR Story stage victory):
 * - Always 3 items with non-overlapping probabilities:
 *     - [0.00, 0.75)  -> 75% basic/cheap item
 *     - [0.75, 0.95)  -> 20% rare item
 *     - [0.95, 1.00)  ->  5% character (Phase 1 unlock, or compensation if owned)
 * - Always Coins between 10 and 150 with exact 75% [10..70], 12.5% [71..100], 12.5% [101..150]
 */
export function rollStandardChest(
  opts: {
    source: 'tower_run' | 'story_stage';
    distanceScore: number;
    title?: string;
  },
  user: Pick<UserProfile, 'charId' | 'unlockedChars' | 'inventory'>,
  rng: () => number = Math.random
): ChestRewardSummary {
  const tier = getStandardChestTierInfo(opts.distanceScore);
  const coinsEarned = rollStandardChestCoins(rng, tier.bandNudge);

  const unlockedSet = new Set(getUnlockedCharacterIds(user));
  const ownedSingleCosmetics = new Set<string>();
  for (const inv of user.inventory || []) {
    if (!inv || Number(inv.quantity || 0) <= 0) continue;
    const def = getShopItemById(inv.itemId);
    if (def && isSingleOwnershipCosmetic(def.category)) {
      ownedSingleCosmetics.add(def.id);
    }
  }

  const items: ChestRewardEntry[] = [];
  const newlyUnlockedNames: string[] = [];

  for (let slot = 0; slot < 3; slot += 1) {
    const r = rng();
    if (r < 0.75) {
      const def = pickRandom(BASIC_CHEST_ITEMS, rng);
      const entry = buildShopItemChestEntry(def.id, 1, ownedSingleCosmetics);
      items.push(entry);
    } else if (r < 0.95) {
      const rarePool =
        opts.distanceScore >= 30 && RARE_CHEST_ITEMS.length > 0
          ? RARE_CHEST_ITEMS.filter((i) => i.rarity === 'épico').length > 0 && rng() < 0.4
            ? EPIC_PLUS_CHEST_ITEMS
            : RARE_CHEST_ITEMS
          : RARE_CHEST_ITEMS;
      const def = pickRandom(rarePool, rng);
      const entry = buildShopItemChestEntry(def.id, 1, ownedSingleCosmetics);
      items.push(entry);
    } else {
      const unownedChars = CHARACTERS.filter((c) => !unlockedSet.has(c.id));
      const pickedChar =
        unownedChars.length > 0 ? pickRandom(unownedChars, rng) : pickRandom(CHARACTERS, rng);
      const entry = buildCharacterChestEntry(pickedChar.id, unlockedSet);
      if (!entry.isDuplicateCompensation) {
        newlyUnlockedNames.push(entry.name);
      }
      items.push(entry);
    }
  }

  return {
    chestId: `std_${opts.source}_${Date.now()}_${Math.floor(rng() * 10000)}`,
    source: opts.source,
    title:
      opts.title ||
      (opts.source === 'tower_run'
        ? 'Cofre de Incursión en Salas'
        : 'Cofre de Victoria en Historia'),
    tierLabel: tier.tierLabel,
    accentColor: tier.accentColor,
    coinsEarned,
    secondaryEarned: 0,
    exclusivePrize: null,
    items,
    newlyUnlockedNames,
  };
}

/**
 * Special Story Saga Completion Chest (awarded once per Story Saga 1..10):
 * - 50% / 50% mutually exclusive: 1 Mini Pet (Archero) OR 1 Character (Main game) — NEVER both!
 * - Single currency ONLY: Coins OR Berries — NEVER both!
 * - 10 random items across main game (SHOP_ITEMS) & Archero (ANIME_ACCESSORIES).
 */
export function rollStorySagaChest(
  sagaIndex: number,
  sagaName: string,
  user: Pick<
    UserProfile,
    'charId' | 'unlockedChars' | 'inventory' | 'ownedAccessories' | 'ownedPets'
  >,
  rng: () => number = Math.random
): ChestRewardSummary {
  const unlockedSet = new Set(getUnlockedCharacterIds(user));
  const ownedAccSet = new Set(getOwnedAccessoryIds(user));
  const ownedPetSet = new Set(getOwnedPetIds(user));
  const ownedSingleCosmetics = new Set<string>();
  for (const inv of user.inventory || []) {
    if (!inv || Number(inv.quantity || 0) <= 0) continue;
    const def = getShopItemById(inv.itemId);
    if (def && isSingleOwnershipCosmetic(def.category)) {
      ownedSingleCosmetics.add(def.id);
    }
  }

  const newlyUnlockedNames: string[] = [];

  // 1. 50/50 mutually exclusive Grand Prize (Pet OR Character)
  let exclusivePrize: ChestRewardEntry;
  if (rng() < 0.5) {
    const unownedPets = MINI_PETS_CATALOG.filter((p) => !ownedPetSet.has(p.id));
    const pickedPet =
      unownedPets.length > 0
        ? pickRandom(unownedPets, rng)
        : pickRandom(MINI_PETS_CATALOG, rng);
    exclusivePrize = buildPetChestEntry(pickedPet.id, ownedPetSet);
  } else {
    const unownedChars = CHARACTERS.filter((c) => !unlockedSet.has(c.id));
    const pickedChar =
      unownedChars.length > 0
        ? pickRandom(unownedChars, rng)
        : pickRandom(CHARACTERS, rng);
    exclusivePrize = buildCharacterChestEntry(pickedChar.id, unlockedSet);
  }
  if (!exclusivePrize.isDuplicateCompensation) {
    newlyUnlockedNames.push(exclusivePrize.name);
  }

  // 2. Single Currency ONLY (either Coins OR Berries, balanced by sagaIndex)
  const sagaBonus = Math.max(0, sagaIndex - 1) * 9;
  const grantCoins = rng() < 0.5;
  const coinsEarned = grantCoins
    ? 130 + sagaBonus + Math.floor(rng() * 65)
    : 0;
  const secondaryEarned = grantCoins
    ? 0
    : 120 + Math.round(sagaBonus * 0.7) + Math.floor(rng() * 70);

  // 3. Exactly 10 random items from main game (SHOP_ITEMS) & Archero (ANIME_ACCESSORIES)
  const items: ChestRewardEntry[] = [];
  for (let i = 0; i < 10; i += 1) {
    const rollAccessory = rng() < 0.35;
    if (rollAccessory) {
      const unownedAcc = ANIME_ACCESSORIES.filter((a) => !ownedAccSet.has(a.id));
      const pool = unownedAcc.length > 0 && rng() < 0.8 ? unownedAcc : ANIME_ACCESSORIES;
      const pickedAcc = pickRandom(pool, rng);
      const entry = buildAccessoryChestEntry(pickedAcc.id, ownedAccSet);
      if (!entry.isDuplicateCompensation) {
        newlyUnlockedNames.push(entry.name);
      }
      items.push(entry);
    } else {
      const pool =
        rng() < 0.45 ? RARE_CHEST_ITEMS : SHOP_ITEMS;
      const pickedItem = pickRandom(pool, rng);
      const isSingle = isSingleOwnershipCosmetic(pickedItem.category);
      const qty = isSingle ? 1 : rng() < 0.35 ? 2 : 1;
      items.push(buildShopItemChestEntry(pickedItem.id, qty, ownedSingleCosmetics));
    }
  }

  return {
    chestId: `saga_${sagaIndex}_${Date.now()}_${Math.floor(rng() * 10000)}`,
    source: 'story_saga',
    title: `Cofre Especial de Saga Completada`,
    tierLabel: sagaName,
    accentColor: '#A855F7',
    coinsEarned,
    secondaryEarned,
    exclusivePrize,
    items,
    newlyUnlockedNames,
  };
}

/**
 * Generous special chest awarded every 25 levels completed in Modo Salas (25, 50, 75, 100).
 * Balances rich Coins, XP, exclusive unlock chance, accessories & rare items while respecting Berry progression.
 */
export function rollRoomMilestoneChest(
  milestoneWave: number,
  sagaName: string,
  user: UserProfile,
  rng: () => number = Math.random
): ChestRewardSummary {
  const wave = Math.max(25, Math.floor(milestoneWave));
  const tierIdx = Math.max(1, Math.min(4, Math.round(wave / 25)));
  const unlockedSet = new Set(getUnlockedCharacterIds(user));
  const ownedAccSet = new Set(getOwnedAccessoryIds(user));
  const ownedPetSet = new Set(getOwnedPetIds(user));
  const ownedSingleCosmetics = new Set<string>(
    (user.inventory || [])
      .filter((r) => {
        const def = getShopItemById(r.itemId);
        return Boolean(def && isSingleOwnershipCosmetic(def.category) && r.quantity > 0);
      })
      .map((r) => r.itemId)
  );

  const newlyUnlockedNames: string[] = [];

  // 1. Exclusive Milestone Prize (50% Mini Pet with higher rarity bias on later milestones, 50% Warrior)
  const unownedPets = MINI_PETS_CATALOG.filter((p) => !ownedPetSet.has(p.id));
  const unownedChars = CHARACTERS.filter((c) => !unlockedSet.has(c.id));
  const preferPet =
    unownedPets.length > 0 && (unownedChars.length === 0 || rng() < 0.55);

  let exclusivePrize: ChestRewardEntry;
  if (preferPet) {
    const highPets = unownedPets.filter((p) =>
      tierIdx >= 3
        ? p.rarity === 'épico' || p.rarity === 'legendario' || p.rarity === 'mítico'
        : p.rarity === 'raro' || p.rarity === 'épico' || p.rarity === 'legendario'
    );
    const pool = highPets.length > 0 ? highPets : unownedPets.length > 0 ? unownedPets : MINI_PETS_CATALOG;
    const pickedPet = pickRandom(pool, rng);
    exclusivePrize = buildPetChestEntry(pickedPet.id, ownedPetSet);
  } else {
    const pickedChar =
      unownedChars.length > 0
        ? pickRandom(unownedChars, rng)
        : pickRandom(CHARACTERS, rng);
    exclusivePrize = buildCharacterChestEntry(pickedChar.id, unlockedSet);
  }
  if (!exclusivePrize.isDuplicateCompensation) {
    newlyUnlockedNames.push(exclusivePrize.name);
  }

  // 2. Generous Coins + controlled Berry boost + XP milestone reward
  const coinsEarned = 115 + tierIdx * 55 + Math.floor(rng() * 45);
  const secondaryEarned = 18 + tierIdx * 10 + Math.floor(rng() * 8);
  const xpEarned = 65 + tierIdx * 40;

  // 3. Accessories + Rare/Epic Shop Items (6 to 9 rewards depending on 25/50/75/100 tier)
  const itemCount = 5 + tierIdx;
  const items: ChestRewardEntry[] = [];
  const accRolls = tierIdx >= 3 ? 3 : 2;

  for (let i = 0; i < itemCount; i += 1) {
    if (i < accRolls) {
      const unownedAcc = ANIME_ACCESSORIES.filter((a) => !ownedAccSet.has(a.id));
      const pool = unownedAcc.length > 0 ? unownedAcc : ANIME_ACCESSORIES;
      const pickedAcc = pickRandom(pool, rng);
      const entry = buildAccessoryChestEntry(pickedAcc.id, ownedAccSet);
      if (!entry.isDuplicateCompensation) {
        ownedAccSet.add(pickedAcc.id);
        newlyUnlockedNames.push(entry.name);
      }
      items.push(entry);
    } else {
      const pool =
        tierIdx >= 3 && EPIC_PLUS_CHEST_ITEMS.length > 0
          ? EPIC_PLUS_CHEST_ITEMS
          : RARE_CHEST_ITEMS.length > 0
          ? RARE_CHEST_ITEMS
          : SHOP_ITEMS;
      const pickedItem = pickRandom(pool, rng);
      const isSingle = isSingleOwnershipCosmetic(pickedItem.category);
      const qty = isSingle ? 1 : tierIdx >= 2 && rng() < 0.45 ? 2 : 1;
      items.push(buildShopItemChestEntry(pickedItem.id, qty, ownedSingleCosmetics));
    }
  }

  const tierAccents = ['#2DD4BF', '#F43F5E', '#A855F7', '#FACC15'];

  return {
    chestId: `tower_milestone_${wave}_${Date.now()}_${Math.floor(rng() * 10000)}`,
    source: 'tower_milestone',
    title: `Cofre Especial Hito Sala ${wave}`,
    tierLabel: `${sagaName} · Nivel ${wave}/100`,
    accentColor: tierAccents[tierIdx - 1] || '#FACC15',
    coinsEarned,
    secondaryEarned,
    xpEarned,
    exclusivePrize,
    items,
    newlyUnlockedNames,
  };
}

/**
 * Guaranteed Epic / Legendary / Mythic accessory drop for defeating a 25-wave Boss (waves 25, 50, 75, 100).
 * Filters strictly to ['épico', 'legendario', 'mítico'], weights higher tiers at higher 25-wave milestones,
 * prefers unowned accessories, and grants +1 mastery + 18 Berries on duplicate.
 */
export function rollTwentyFiveWaveBossDrop(
  wave: number,
  user: Pick<UserProfile, 'ownedAccessories' | 'accessoryDuplicates'>,
  rng: () => number = Math.random
): BossMilestoneDropResult {
  const safeWave = Math.max(25, Math.floor(Number(wave) || 25));
  const tier = safeWave >= 100 ? 4 : safeWave >= 75 ? 3 : safeWave >= 50 ? 2 : 1;
  const ownedSet = new Set(getOwnedAccessoryIds(user));

  const r = rng();
  const desiredRarity: ShopItemRarity =
    tier >= 4
      ? r < 0.35
        ? 'mítico'
        : r < 0.8
        ? 'legendario'
        : 'épico'
      : tier === 3
      ? r < 0.26
        ? 'mítico'
        : r < 0.72
        ? 'legendario'
        : 'épico'
      : tier === 2
      ? r < 0.18
        ? 'mítico'
        : r < 0.62
        ? 'legendario'
        : 'épico'
      : r < 0.12
      ? 'mítico'
      : r < 0.52
      ? 'legendario'
      : 'épico';

  const highRarityPool = ANIME_ACCESSORIES.filter(
    (a) => a.rarity === 'épico' || a.rarity === 'legendario' || a.rarity === 'mítico'
  );
  const exactPool = highRarityPool.filter((a) => a.rarity === desiredRarity);
  const unownedExact = exactPool.filter((a) => !ownedSet.has(a.id));
  const unownedHigh = highRarityPool.filter((a) => !ownedSet.has(a.id));

  const pool =
    unownedExact.length > 0
      ? unownedExact
      : exactPool.length > 0
      ? exactPool
      : unownedHigh.length > 0
      ? unownedHigh
      : highRarityPool;

  const accessory = pickRandom(pool, rng);
  const isDuplicate = ownedSet.has(accessory.id);
  const prevMastery = Math.max(
    0,
    Math.floor(Number(user.accessoryDuplicates?.[accessory.id] || 0))
  );
  const masteryLevel = isDuplicate
    ? Math.min(ACCESSORY_MAX_MASTERY, prevMastery + 1)
    : prevMastery;
  const bonusSecondary = isDuplicate ? 18 : 0;

  return {
    accessory,
    isDuplicate,
    masteryLevel,
    bonusSecondary,
  };
}

/**
 * Good Chest ("Cofre Bueno") awarded upon completing 2 consecutive training days (and every 2-day streak milestone).
 * Clearly superior to standard chests: generous coins, berries, bonus XP, 1 accessory, 2 rare/epic items,
 * plus a 25% exclusive unlock roll (Mini Pet or Warrior).
 */
export function rollStreakGoodChest(
  streakDays: number,
  user: Pick<
    UserProfile,
    'charId' | 'unlockedChars' | 'inventory' | 'ownedAccessories' | 'ownedPets'
  >,
  rng: () => number = Math.random
): ChestRewardSummary {
  const safeStreak = Math.max(2, Math.floor(streakDays));
  const unlockedSet = new Set(getUnlockedCharacterIds(user));
  const ownedAccSet = new Set(getOwnedAccessoryIds(user));
  const ownedPetSet = new Set(getOwnedPetIds(user));
  const ownedSingleCosmetics = new Set<string>(
    (user.inventory || [])
      .filter((r) => {
        const def = getShopItemById(r.itemId);
        return Boolean(def && isSingleOwnershipCosmetic(def.category) && r.quantity > 0);
      })
      .map((r) => r.itemId)
  );

  const newlyUnlockedNames: string[] = [];
  const coinsEarned = 85 + Math.floor(rng() * 50); // 85..134 coins
  const secondaryEarned = 14 + Math.floor(rng() * 13); // 14..26 berries
  const xpEarned = 55 + Math.min(45, Math.floor(safeStreak / 2) * 10);

  let exclusivePrize: ChestRewardEntry | null = null;
  if (rng() < 0.25) {
    const unownedPets = MINI_PETS_CATALOG.filter((p) => !ownedPetSet.has(p.id));
    const unownedChars = CHARACTERS.filter((c) => !unlockedSet.has(c.id));
    if (unownedPets.length > 0 && (unownedChars.length === 0 || rng() < 0.5)) {
      const pickedPet = pickRandom(unownedPets, rng);
      exclusivePrize = buildPetChestEntry(pickedPet.id, ownedPetSet);
    } else {
      const pickedChar =
        unownedChars.length > 0
          ? pickRandom(unownedChars, rng)
          : pickRandom(CHARACTERS, rng);
      exclusivePrize = buildCharacterChestEntry(pickedChar.id, unlockedSet);
    }
    if (!exclusivePrize.isDuplicateCompensation) {
      newlyUnlockedNames.push(exclusivePrize.name);
    }
  }

  const items: ChestRewardEntry[] = [];

  // 1. Guaranteed Anime Accessory
  const unownedAcc = ANIME_ACCESSORIES.filter((a) => !ownedAccSet.has(a.id));
  const accPool = unownedAcc.length > 0 ? unownedAcc : ANIME_ACCESSORIES;
  const pickedAcc = pickRandom(accPool, rng);
  const accEntry = buildAccessoryChestEntry(pickedAcc.id, ownedAccSet);
  if (!accEntry.isDuplicateCompensation) {
    newlyUnlockedNames.push(accEntry.name);
  }
  items.push(accEntry);

  // 2. Two Rare / Epic Shop Items + 1 Bonus Shop Item
  for (let i = 0; i < 3; i += 1) {
    const pool =
      i === 0 && EPIC_PLUS_CHEST_ITEMS.length > 0 && rng() < 0.45
        ? EPIC_PLUS_CHEST_ITEMS
        : RARE_CHEST_ITEMS.length > 0
        ? RARE_CHEST_ITEMS
        : SHOP_ITEMS;
    const pickedItem = pickRandom(pool, rng);
    const isSingle = isSingleOwnershipCosmetic(pickedItem.category);
    const qty = isSingle ? 1 : i === 2 && rng() < 0.35 ? 2 : 1;
    items.push(buildShopItemChestEntry(pickedItem.id, qty, ownedSingleCosmetics));
  }

  return {
    chestId: `streak_good_${safeStreak}_${Date.now()}_${Math.floor(rng() * 10000)}`,
    source: 'training_streak',
    title: 'Cofre Bueno de Constancia',
    tierLabel: `Racha de ${safeStreak} días seguidos`,
    accentColor: '#22C55E',
    coinsEarned,
    secondaryEarned,
    xpEarned,
    exclusivePrize,
    items,
    newlyUnlockedNames,
  };
}

// Note: legacy direct-apply helper preserved below alongside Bodega vault transactions
export function applyChestRewardsToUser(
  user: UserProfile,
  chests: ChestRewardSummary[]
): UserProfile {
  if (!chests || chests.length === 0) return user;

  let nextCoins = Math.max(0, Math.floor(Number(user.coins || 0)));
  let nextSecondary = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  let nextXp = Math.max(0, Math.floor(Number(user.xp || 0)));
  const unlockedCharsSet = new Set(getUnlockedCharacterIds(user));
  const nextCharOffsets: Record<string, number> = {
    ...(user.charXpOffsets || {}),
  };
  const ownedAccSet = new Set(getOwnedAccessoryIds(user));
  const nextAccDuplicates: Record<string, number> = {
    ...(user.accessoryDuplicates || {}),
  };
  const ownedPetsSet = new Set(getOwnedPetIds(user));
  const invMap = new Map<string, UserInventoryEntry>();
  for (const row of user.inventory || []) {
    if (row?.itemId && Number(row.quantity || 0) > 0) {
      invMap.set(row.itemId, { ...row });
    }
  }

  const prevIndicators: NewContentIndicators = user.newContentIndicators || {};
  const newChars = new Set<string>(prevIndicators.chars || []);
  const newPets = new Set<string>(prevIndicators.pets || []);
  const newAccessories = new Set<string>(prevIndicators.accessories || []);
  const newItems = new Set<string>(prevIndicators.items || []);
  const newlyUnlockedCharIdsInBatch = new Set<string>();

  const applyEntry = (entry: ChestRewardEntry | null | undefined) => {
    if (!entry) return;
    if (entry.compensationCoins) nextCoins += Math.max(0, Math.floor(entry.compensationCoins));
    if (entry.compensationSecondary) {
      nextSecondary += Math.max(0, Math.floor(entry.compensationSecondary));
    }
    if (entry.compensationXp) nextXp += Math.max(0, Math.floor(entry.compensationXp));

    if (entry.isDuplicateCompensation) {
      if (entry.kind === 'accessory' && entry.id) {
        const curLv = Math.max(0, Math.floor(Number(nextAccDuplicates[entry.id] || 0)));
        if (curLv < ACCESSORY_MAX_MASTERY) {
          nextAccDuplicates[entry.id] = curLv + 1;
        } else {
          nextSecondary += 12;
        }
      }
      return;
    }

    if (entry.kind === 'character') {
      if (!unlockedCharsSet.has(entry.id)) {
        unlockedCharsSet.add(entry.id);
        newlyUnlockedCharIdsInBatch.add(entry.id);
        newChars.add(entry.id);
      }
    } else if (entry.kind === 'mini_pet') {
      if (!ownedPetsSet.has(entry.id)) {
        ownedPetsSet.add(entry.id);
        newPets.add(entry.id);
      }
    } else if (entry.kind === 'accessory') {
      if (!ownedAccSet.has(entry.id)) {
        ownedAccSet.add(entry.id);
        newAccessories.add(entry.id);
      }
    } else if (entry.kind === 'shop_item') {
      const qty = Math.max(1, Math.floor(Number(entry.quantity || 1)));
      const def = getShopItemById(entry.id);
      const isSingle = def ? isSingleOwnershipCosmetic(def.category) : false;
      const prev = invMap.get(entry.id);
      if (isSingle && prev && prev.quantity > 0) {
        return;
      }
      invMap.set(entry.id, {
        itemId: entry.id,
        quantity: isSingle ? 1 : (prev?.quantity || 0) + qty,
        lastBuyPrice: def?.price || prev?.lastBuyPrice,
      });
      newItems.add(entry.id);
    }
  };

  for (const chest of chests) {
    nextCoins += Math.max(0, Math.floor(chest.coinsEarned || 0));
    nextSecondary += Math.max(0, Math.floor(chest.secondaryEarned || 0));
    nextXp += Math.max(0, Math.floor(chest.xpEarned || 0));
    applyEntry(chest.exclusivePrize);
    for (const item of chest.items) {
      applyEntry(item);
    }
  }

  for (const charId of newlyUnlockedCharIdsInBatch) {
    nextCharOffsets[charId] = nextXp; // Phase 1 initialization matching shop behavior
  }

  return {
    ...user,
    coins: nextCoins,
    secondaryCoins: nextSecondary,
    xp: nextXp,
    unlockedChars: Array.from(unlockedCharsSet),
    charXpOffsets: nextCharOffsets,
    ownedAccessories: Array.from(ownedAccSet),
    accessoryDuplicates: nextAccDuplicates,
    ownedPets: Array.from(ownedPetsSet),
    inventory: Array.from(invMap.values()),
    newContentIndicators: {
      chars: Array.from(newChars),
      pets: Array.from(newPets),
      accessories: Array.from(newAccessories),
      items: Array.from(newItems),
    },
  };
}

export function grantBodegaChestsToUser(
  user: UserProfile,
  newChests: BodegaChestItem[]
): UserProfile {
  if (!newChests || newChests.length === 0) return user;
  const current = Array.isArray(user.bodegaChests) ? user.bodegaChests : [];
  return {
    ...user,
    bodegaChests: [...newChests, ...current].slice(0, 120),
  };
}

function getLegacyModeBest(
  user: Pick<
    UserProfile,
    'roomBestFloor' | 'roomSagaProgress' | 'towerBestFloor' | 'survivalBestWave' | 'towerSagaProgress'
  >,
  mode: 'salas' | 'torre'
): number {
  if (mode === 'salas') {
    let best = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
    if (user.roomSagaProgress) {
      for (const entry of Object.values(user.roomSagaProgress)) {
        if (entry && Number(entry.bestWave || 0) > best) {
          best = Math.floor(Number(entry.bestWave || 0));
        }
      }
    }
    return best;
  }
  let best = Math.max(
    0,
    Math.floor(Number(user.towerBestFloor || 0)),
    Math.floor(Number(user.survivalBestWave || 0))
  );
  if (user.towerSagaProgress) {
    for (const entry of Object.values(user.towerSagaProgress)) {
      if (entry && Number(entry.bestWave || 0) > best) {
        best = Math.floor(Number(entry.bestWave || 0));
      }
    }
  }
  return best;
}

function normalizeModeChestProgress(
  stored: Partial<ModeChestProgress> | undefined,
  legacyBest: number
): ModeChestProgress {
  const safeLegacy = Math.max(0, Math.floor(Number(legacyBest || 0)));
  const storedBest = Math.max(0, Math.floor(Number(stored?.bestRecord || 0)));
  const bestRecord = Math.max(safeLegacy, storedBest);
  const firstRunClaimed =
    stored?.firstRunClaimed !== undefined
      ? Boolean(stored.firstRunClaimed)
      : bestRecord > 0;

  const claimedSet = new Set<number>();
  if (Array.isArray(stored?.claimed25Milestones)) {
    for (const m of stored.claimed25Milestones) {
      const n = Math.floor(Number(m));
      if (Number.isFinite(n) && n >= 25 && n % 25 === 0) {
        claimedSet.add(n);
      }
    }
  } else if (safeLegacy >= 25) {
    for (let m = 25; m <= safeLegacy; m += 25) {
      claimedSet.add(m);
    }
  }

  return {
    firstRunClaimed,
    bestRecord,
    claimed25Milestones: Array.from(claimedSet).sort((a, b) => a - b),
  };
}

export function getNormalizedChestRulesProgress(
  user: Pick<
    UserProfile,
    | 'chestRulesProgress'
    | 'roomBestFloor'
    | 'roomSagaProgress'
    | 'towerBestFloor'
    | 'survivalBestWave'
    | 'towerSagaProgress'
  >
): ChestRulesProgress {
  const salasLegacy = getLegacyModeBest(user, 'salas');
  const torreLegacy = getLegacyModeBest(user, 'torre');
  const raw = user.chestRulesProgress;
  const sessionIds = Array.isArray(raw?.awardedWorkoutSessionIds)
    ? Array.from(
        new Set(
          raw.awardedWorkoutSessionIds
            .map((id) => String(id || '').trim())
            .filter(Boolean)
        )
      ).slice(-50)
    : [];
  return {
    salas: normalizeModeChestProgress(raw?.salas, salasLegacy),
    torre: normalizeModeChestProgress(raw?.torre, torreLegacy),
    awardedWorkoutSessionIds: sessionIds,
  };
}

export function mergeChestRulesProgress(
  localUser: UserProfile,
  serverUser: UserProfile
): ChestRulesProgress {
  const l = getNormalizedChestRulesProgress(localUser);
  const s = getNormalizedChestRulesProgress(serverUser);
  const mergeMode = (a: ModeChestProgress, b: ModeChestProgress): ModeChestProgress => ({
    firstRunClaimed: Boolean(a.firstRunClaimed || b.firstRunClaimed),
    bestRecord: Math.max(a.bestRecord, b.bestRecord),
    claimed25Milestones: Array.from(
      new Set([...a.claimed25Milestones, ...b.claimed25Milestones])
    ).sort((x, y) => x - y),
  });
  return {
    salas: mergeMode(l.salas, s.salas),
    torre: mergeMode(l.torre, s.torre),
    awardedWorkoutSessionIds: Array.from(
      new Set([
        ...(s.awardedWorkoutSessionIds || []),
        ...(l.awardedWorkoutSessionIds || []),
      ])
    ).slice(-50),
  };
}

/**
 * Rule 1: Exactly 1 chest upon closing a workout session, guarded against duplicate awards
 * for the same closed session ID.
 */
export function claimWorkoutSessionChest(
  user: UserProfile,
  params: {
    sessionId: string;
    kind: BodegaChestKind;
    origin: string;
  }
): { user: UserProfile; chest: BodegaChestItem | null } {
  const cleanSessionId = String(params.sessionId || '').trim();
  const progress = getNormalizedChestRulesProgress(user);
  const prevIds = progress.awardedWorkoutSessionIds || [];
  if (cleanSessionId && prevIds.includes(cleanSessionId)) {
    return { user, chest: null };
  }

  const chest = createBodegaChestItem({
    kind: params.kind,
    origin: params.origin,
    sourceTag: 'training_streak',
  });
  const nextIds = cleanSessionId
    ? [...prevIds, cleanSessionId].slice(-50)
    : prevIds;
  const nextProgress: ChestRulesProgress = {
    ...progress,
    awardedWorkoutSessionIds: nextIds,
  };
  const nextUser = grantBodegaChestsToUser(
    {
      ...user,
      chestRulesProgress: nextProgress,
    },
    [chest]
  );
  return { user: nextUser, chest };
}

/**
 * Rule 2: First time playing Torre OR first time playing Salas grants 1 chest scaled by waves/floors cleared.
 * Subsequent runs in a mode that was already played return null (0 chests).
 */
export function claimFirstRunModeChest(
  user: UserProfile,
  params: {
    mode: 'salas' | 'torre';
    clearedRooms: number;
    sagaTitle: string;
  }
): { user: UserProfile; chest: BodegaChestItem | null } {
  const cleared = Math.max(0, Math.floor(Number(params.clearedRooms || 0)));
  if (cleared <= 0) return { user, chest: null };

  const progress = getNormalizedChestRulesProgress(user);
  const modeProgress = progress[params.mode];
  if (modeProgress.firstRunClaimed) {
    return { user, chest: null };
  }

  const kind = resolveTowerRunChestKind(cleared);
  const chest = createBodegaChestItem({
    kind,
    origin:
      params.mode === 'torre'
        ? `1.ª Partida Torre (${cleared} pisos · ${params.sagaTitle})`
        : `1.ª Partida Salas (${cleared} oleadas · ${params.sagaTitle})`,
    sagaName: params.sagaTitle,
    sourceTag: 'tower_run',
  });

  const nextProgress: ChestRulesProgress = {
    ...progress,
    [params.mode]: {
      ...modeProgress,
      firstRunClaimed: true,
      bestRecord: Math.max(modeProgress.bestRecord, cleared),
    },
  };

  const nextUser = grantBodegaChestsToUser(
    {
      ...user,
      chestRulesProgress: nextProgress,
    },
    [chest]
  );
  return { user: nextUser, chest };
}

/**
 * Rule 3: Every 25 waves (25, 50, 75, 100...) in Torre or Salas, award ONLY the chest
 * corresponding to the reached 25-wave milestone AND ONLY if the player beat their previous
 * record in that mode and hasn't claimed that milestone yet.
 */
export function claimRecord25MilestoneChest(
  user: UserProfile,
  params: {
    mode: 'salas' | 'torre';
    clearedWave: number;
    sagaTitle: string;
  }
): { user: UserProfile; chest: BodegaChestItem | null } {
  const wave = Math.max(0, Math.floor(Number(params.clearedWave || 0)));
  if (wave <= 0) return { user, chest: null };

  const progress = getNormalizedChestRulesProgress(user);
  const modeProgress = progress[params.mode];
  const prevBest = modeProgress.bestRecord;
  const nextBest = Math.max(prevBest, wave);

  const is25Milestone = wave >= 25 && wave % 25 === 0;
  const brokePrevRecord = wave > prevBest;
  const alreadyClaimed = modeProgress.claimed25Milestones.includes(wave);

  if (!is25Milestone || !brokePrevRecord || alreadyClaimed) {
    if (nextBest > prevBest) {
      return {
        user: {
          ...user,
          chestRulesProgress: {
            ...progress,
            [params.mode]: {
              ...modeProgress,
              bestRecord: nextBest,
            },
          },
        },
        chest: null,
      };
    }
    return { user, chest: null };
  }

  const kind = resolveRoomMilestoneChestKind(wave);
  const chest = createBodegaChestItem({
    kind,
    origin:
      params.mode === 'torre'
        ? `Récord Torre Piso ${wave}/100 · ${params.sagaTitle}`
        : `Récord Salas Ola ${wave}/100 · ${params.sagaTitle}`,
    milestoneValue: wave,
    sagaName: params.sagaTitle,
    sourceTag: 'tower_milestone',
  });

  const nextClaimed = Array.from(
    new Set([...modeProgress.claimed25Milestones, wave])
  ).sort((a, b) => a - b);

  const nextUser = grantBodegaChestsToUser(
    {
      ...user,
      chestRulesProgress: {
        ...progress,
        [params.mode]: {
          ...modeProgress,
          bestRecord: nextBest,
          claimed25Milestones: nextClaimed,
        },
      },
    },
    [chest]
  );

  return { user: nextUser, chest };
}

export function rollBodegaChestByItem(
  chest: BodegaChestItem,
  user: UserProfile,
  rng: () => number = Math.random
): ChestRewardSummary {
  const meta = BODEGA_CHEST_META[chest.kind] || BODEGA_CHEST_META.dojo;
  const unlockedSet = new Set(getUnlockedCharacterIds(user));
  const ownedAccSet = new Set(getOwnedAccessoryIds(user));
  const ownedPetSet = new Set(getOwnedPetIds(user));
  const ownedSingleCosmetics = new Set<string>(
    (user.inventory || [])
      .filter((r) => {
        const def = getShopItemById(r.itemId);
        return Boolean(def && isSingleOwnershipCosmetic(def.category) && r.quantity > 0);
      })
      .map((r) => r.itemId)
  );

  const newlyUnlockedNames: string[] = [];
  const items: ChestRewardEntry[] = [];
  let exclusivePrize: ChestRewardEntry | null = null;

  let coinsEarned = 22;
  let secondaryEarned = 2;
  let xpEarned = 25;
  let totalItems = 3;
  let accCount = meta.accessoryGuaranteed;
  const exclusiveRollChance = meta.warriorChancePct / 100;
  const isMilestone100Plus = Math.floor(Number(chest.milestoneValue || 0)) >= 100;

  if (chest.kind === 'dojo') {
    coinsEarned = 18 + Math.floor(rng() * 34);
    secondaryEarned = 2 + Math.floor(rng() * 4);
    xpEarned = 25;
    totalItems = 3;
    if (rng() < 0.28) accCount = 1;
  } else if (chest.kind === 'ki') {
    coinsEarned = 48 + Math.floor(rng() * 48);
    secondaryEarned = 7 + Math.floor(rng() * 8);
    xpEarned = 45;
    totalItems = 4;
  } else if (chest.kind === 'arena') {
    coinsEarned = 82 + Math.floor(rng() * 65);
    secondaryEarned = 15 + Math.floor(rng() * 14);
    xpEarned = 70;
    totalItems = 5;
  } else if (chest.kind === 'racha') {
    coinsEarned = 90 + Math.floor(rng() * 55);
    secondaryEarned = 16 + Math.floor(rng() * 14);
    xpEarned = 65;
    totalItems = 4;
  } else if (chest.kind === 'despertar') {
    coinsEarned = 130 + Math.floor(rng() * 85);
    secondaryEarned = 24 + Math.floor(rng() * 20);
    xpEarned = 115;
    totalItems = 6;
  } else if (chest.kind === 'legendario') {
    coinsEarned =
      (isMilestone100Plus ? 250 : 200) + Math.floor(rng() * 105);
    secondaryEarned =
      (isMilestone100Plus ? 52 : 42) + Math.floor(rng() * 28);
    xpEarned = isMilestone100Plus ? 235 : 190;
    totalItems = isMilestone100Plus ? 9 : 8;
  }

  // Roll exclusive prize (Warrior or Mini Pet)
  if (rng() < exclusiveRollChance) {
    const unownedChars = CHARACTERS.filter((c) => !unlockedSet.has(c.id));
    const unownedPets = MINI_PETS_CATALOG.filter((p) => !ownedPetSet.has(p.id));
    const preferChar =
      unownedChars.length > 0 &&
      (chest.kind === 'dojo' ||
        chest.kind === 'ki' ||
        unownedPets.length === 0 ||
        rng() < 0.62);

    if (preferChar) {
      const pickedChar =
        unownedChars.length > 0
          ? pickRandom(unownedChars, rng)
          : pickRandom(CHARACTERS, rng);
      exclusivePrize = buildCharacterChestEntry(pickedChar.id, unlockedSet);
    } else if (unownedPets.length > 0 || chest.kind !== 'dojo') {
      const pool = unownedPets.length > 0 ? unownedPets : MINI_PETS_CATALOG;
      const pickedPet = pickRandom(pool, rng);
      exclusivePrize = buildPetChestEntry(pickedPet.id, ownedPetSet);
    } else {
      const pickedChar = pickRandom(CHARACTERS, rng);
      exclusivePrize = buildCharacterChestEntry(pickedChar.id, unlockedSet);
    }

    if (exclusivePrize && !exclusivePrize.isDuplicateCompensation) {
      newlyUnlockedNames.push(exclusivePrize.name);
    }
  }

  for (let i = 0; i < totalItems; i += 1) {
    if (i < accCount) {
      const unownedAcc = ANIME_ACCESSORIES.filter((a) => !ownedAccSet.has(a.id));
      const pool = unownedAcc.length > 0 && rng() < 0.85 ? unownedAcc : ANIME_ACCESSORIES;
      const pickedAcc = pickRandom(pool, rng);
      const entry = buildAccessoryChestEntry(pickedAcc.id, ownedAccSet);
      if (!entry.isDuplicateCompensation) {
        newlyUnlockedNames.push(entry.name);
      }
      items.push(entry);
    } else {
      const pool =
        chest.kind === 'legendario' || (chest.kind === 'despertar' && rng() < 0.55)
          ? EPIC_PLUS_CHEST_ITEMS.length > 0
            ? EPIC_PLUS_CHEST_ITEMS
            : RARE_CHEST_ITEMS
          : chest.kind === 'arena' || chest.kind === 'racha' || (chest.kind === 'ki' && rng() < 0.6)
          ? RARE_CHEST_ITEMS.length > 0
            ? RARE_CHEST_ITEMS
            : SHOP_ITEMS
          : rng() < 0.3
          ? RARE_CHEST_ITEMS
          : BASIC_CHEST_ITEMS;

      const pickedItem = pickRandom(pool, rng);
      const isSingle = isSingleOwnershipCosmetic(pickedItem.category);
      const qty =
        isSingle || chest.kind === 'dojo'
          ? 1
          : chest.kind === 'legendario' && rng() < 0.45
          ? 2
          : 1;
      const entry = buildShopItemChestEntry(pickedItem.id, qty, ownedSingleCosmetics);
      if (!entry.isDuplicateCompensation) {
        newlyUnlockedNames.push(entry.name);
      }
      items.push(entry);
    }
  }

  return {
    chestId: chest.uid,
    source: chest.sourceTag || 'tower_run',
    bodegaKind: chest.kind,
    title: meta.name,
    tierLabel: chest.origin || meta.rarityLabel,
    accentColor: chest.accentColor || meta.accentColor,
    coinsEarned,
    secondaryEarned,
    xpEarned,
    exclusivePrize,
    items,
    newlyUnlockedNames,
  };
}

export interface OpenBodegaChestResult {
  ok: true;
  chest: BodegaChestItem;
  summary: ChestRewardSummary;
  nextUser: UserProfile;
  unlockedWarriorId: string | null;
  unlockedAccessoryIds: string[];
  unlockedPetId: string | null;
}

export function openBodegaChestTransaction(
  user: UserProfile,
  chestUid: string,
  rng: () => number = Math.random
): OpenBodegaChestResult | { ok: false; error: string } {
  const queue = Array.isArray(user.bodegaChests) ? user.bodegaChests : [];
  const idx = queue.findIndex((c) => c.uid === chestUid);
  if (idx < 0) {
    return { ok: false, error: 'Este cofre ya no está disponible en tu Bodega.' };
  }
  const chest = queue[idx];
  const prevChars = new Set(getUnlockedCharacterIds(user));
  const prevAcc = new Set(getOwnedAccessoryIds(user));
  const prevPets = new Set(getOwnedPetIds(user));

  const summary = rollBodegaChestByItem(chest, user, rng);
  const remaining = [...queue.slice(0, idx), ...queue.slice(idx + 1)];

  const baseAfterRemove: UserProfile = {
    ...user,
    bodegaChests: remaining,
    bodegaOpenedCount: Math.max(0, Math.floor(Number(user.bodegaOpenedCount || 0))) + 1,
  };
  const nextUser = applyChestRewardsToUser(baseAfterRemove, [summary]);

  const unlockedWarriorId =
    getUnlockedCharacterIds(nextUser).find((id) => !prevChars.has(id)) || null;
  const unlockedAccessoryIds = getOwnedAccessoryIds(nextUser).filter(
    (id) => !prevAcc.has(id)
  );
  const unlockedPetId =
    getOwnedPetIds(nextUser).find((id) => !prevPets.has(id)) || null;

  return {
    ok: true,
    chest,
    summary,
    nextUser,
    unlockedWarriorId,
    unlockedAccessoryIds,
    unlockedPetId,
  };
}

