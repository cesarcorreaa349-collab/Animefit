import { useEffect, useMemo, useState } from 'react';
import { AnimatedCounter } from './AnimatedCounter';
import { CHARACTERS } from '../data/characters';
import {
  BATTLE_PASS_EXCLUSIVE_CHAR_IDS,
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_NAME,
  formatBattlePassCountdown,
  getActiveBattlePassSeason,
} from '../data/battlePassCatalog';
import { getCharacterEnergyProfile } from '../data/movesets';
import {
  DAILY_PVP_XP_CAP,
  getCategoryLabel,
  getCharacterPhaseTierInfo,
  getCharacterShopPrice,
  getDailyShopRotation,
  getResaleValue,
  getShopItemById,
  getUnlockedCharacterIds,
  getUserDailyShopPurchasesCount,
  getUserPvpDailyXpEarned,
  isSingleOwnershipCosmetic,
  RESALE_RATE,
  toShopLocalDateKey,
} from '../data/shopCatalog';
import {
  AccessorySlot,
  EquippedCosmetics,
  NewContentIndicators,
  ShopItemDef,
  ShopItemRarity,
  UserProfile,
} from '../types/animefit';
import {
  getAccessoryMasteryLevel,
  getOwnedAccessoryIds,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { type PetPackId } from '../data/petsCatalog';
import {
  getActiveCharacterStage,
  getLevelCombatScalars,
  type AccessoryTransactionResult,
} from '../utils/animefit';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { CharacterAvatar } from './CharacterAvatar';
import { FighterPodium3D } from './FighterPodium3D';
import { Modal } from './Modal';
import { PetPackOpenerSection, type PetPackOpenResult } from './PetPackOpenerSection';

export type ShopSubTab = 'sobres' | 'personajes' | 'equipamiento' | 'ofertas';
type EquipmentInnerTab = 'accessories' | 'consumables' | 'backpack';

interface ShopTabProps {
  user: UserProfile;
  initialSubTab?: ShopSubTab;
  onSubTabChange?: (tab: ShopSubTab) => void;
  onBuyItem: (itemId: string) => void;
  onBuyCharacter: (charId: string) => void;
  onSellItem: (itemId: string) => void;
  onUseXpCapsule: (itemId: string) => void;
  onEquipCosmetic: (slot: keyof EquippedCosmetics, itemId: string | undefined) => void;
  onSwitchCharacter: (charId: string) => void;
  onBuyAccessory: (accessoryId: string, opts?: { fromCatalog?: boolean }) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onOpenAccessorySupplyBox?: () => AccessoryTransactionResult | null | void;
  onOpenPetPack?: (packId: PetPackId) => PetPackOpenResult | null | void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onExchangeCurrency?: (
    direction: 'coins_to_berries' | 'berries_to_coins',
    packs: 1 | 5
  ) => void;
  onAcknowledgeNewContent?: (kind: keyof NewContentIndicators) => void;
}

function getRarityLabel(rarity: ShopItemRarity): { label: string; colorClass: string } {
  switch (rarity) {
    case 'mítico':
      return { label: 'Mítico', colorClass: 'text-rose-300' };
    case 'legendario':
      return { label: 'Legendario', colorClass: 'text-amber-300' };
    case 'épico':
      return { label: 'Épico', colorClass: 'text-violet-300' };
    case 'raro':
      return { label: 'Raro', colorClass: 'text-emerald-300' };
    default:
      return { label: 'Común', colorClass: 'text-slate-300' };
  }
}

function getRarityAccent(rarity: ShopItemRarity): string {
  switch (rarity) {
    case 'mítico':
      return '#FB7185';
    case 'legendario':
      return '#F59E0B';
    case 'épico':
      return '#A855F7';
    case 'raro':
      return '#34D399';
    default:
      return '#94A3B8';
  }
}

function getCosmeticSlotForItem(item: ShopItemDef): keyof EquippedCosmetics | null {
  switch (item.category) {
    case 'cosmetic_aura':
      return 'auraId';
    case 'cosmetic_title':
      return 'titleId';
    case 'cosmetic_emblem':
      return 'emblemId';
    case 'pvp_intro':
      return 'pvpIntroId';
    case 'pvp_finisher':
      return 'pvpFinisherId';
    default:
      return null;
  }
}

function formatCountdownToLocalMidnight(now: Date): string {
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((tomorrow.getTime() - now.getTime()) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ShopTab({
  user,
  initialSubTab = 'sobres',
  onSubTabChange,
  onBuyItem,
  onBuyCharacter,
  onSellItem,
  onUseXpCapsule,
  onEquipCosmetic,
  onSwitchCharacter,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  onOpenPetPack,
  onEquipPet,
  onToggleFavoritePet,
  onExchangeCurrency,
  onAcknowledgeNewContent,
}: ShopTabProps) {
  const [subTab, setSubTab] = useState<ShopSubTab>(initialSubTab);
  const [equipInnerTab, setEquipInnerTab] = useState<EquipmentInnerTab>('accessories');
  const [now, setNow] = useState(() => new Date());
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ShopItemRarity>('all');
  const [onlyUnowned, setOnlyUnowned] = useState<boolean>(false);
  const [previewTarget, setPreviewTarget] = useState<
    | { kind: 'character'; charId: string; title: string; subtitle: string }
    | { kind: 'item'; item: ShopItemDef }
    | null
  >(null);
  const [charFilter, setCharFilter] = useState<'daily' | 'pass' | 'unlocked'>('daily');
  const [charSearch, setCharSearch] = useState('');
  const [expandedCharId, setExpandedCharId] = useState<string | null>(null);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (subTab === 'equipamiento' && equipInnerTab === 'accessories') {
      onAcknowledgeNewContent?.('accessories');
    }
  }, [subTab, equipInnerTab, onAcknowledgeNewContent]);

  const selectSubTab = (next: ShopSubTab) => {
    setSubTab(next);
    onSubTabChange?.(next);
  };

  const todayKey = toShopLocalDateKey(now);
  const unlockedCharIds = useMemo(() => getUnlockedCharacterIds(user), [user]);
  const rotation = useMemo(
    () => getDailyShopRotation(todayKey, unlockedCharIds),
    [todayKey, unlockedCharIds]
  );
  const unlockedSet = useMemo(() => new Set(unlockedCharIds), [unlockedCharIds]);
  const dailyFeaturedCharIds = useMemo(
    () => new Set(rotation.characters.map((c) => c.id)),
    [rotation.characters]
  );

  const coins = Math.max(0, Math.floor(Number(user.coins || 0)));
  const berries = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const boughtTodayCount = getUserDailyShopPurchasesCount(user, todayKey);
  const dailyPvpXpEarned = getUserPvpDailyXpEarned(user, todayKey);
  const countdown = formatCountdownToLocalMidnight(now);

  const ownedQuantityById = useMemo(() => {
    const map = new Map<string, number>();
    for (const entry of user.inventory || []) {
      if (entry && entry.quantity > 0) {
        map.set(entry.itemId, entry.quantity);
      }
    }
    return map;
  }, [user.inventory]);

  const inventoryItems = useMemo(() => {
    const list: Array<{
      item: ShopItemDef;
      quantity: number;
      lastBuyPrice: number;
      resaleValue: number;
    }> = [];
    for (const entry of user.inventory || []) {
      if (!entry || entry.quantity <= 0) continue;
      const def = getShopItemById(entry.itemId);
      if (!def) continue;
      const buyPrice = entry.lastBuyPrice || def.price;
      list.push({
        item: def,
        quantity: entry.quantity,
        lastBuyPrice: buyPrice,
        resaleValue: getResaleValue(buyPrice),
      });
    }
    return list;
  }, [user.inventory]);

  const filteredRotationItems = useMemo(() => {
    return rotation.items.filter((i) => {
      if (categoryFilter === 'xp_capsule' && i.category !== 'xp_capsule') {
        return false;
      }
      if (
        categoryFilter === 'combat_consumable' &&
        i.category !== 'combat_consumable' &&
        i.category !== 'survival_support'
      ) {
        return false;
      }
      if (
        categoryFilter === 'cosmetic' &&
        (i.category === 'xp_capsule' ||
          i.category === 'combat_consumable' ||
          i.category === 'survival_support')
      ) {
        return false;
      }
      if (rarityFilter !== 'all' && i.rarity !== rarityFilter) return false;
      if (onlyUnowned && (ownedQuantityById.get(i.id) || 0) > 0) return false;
      return true;
    });
  }, [categoryFilter, rarityFilter, onlyUnowned, ownedQuantityById, rotation.items]);

  const activeBpSeason = useMemo(
    () => getActiveBattlePassSeason(now.getTime()),
    [now]
  );
  const activeBpCountdown = formatBattlePassCountdown(
    activeBpSeason.endsAtMs,
    now.getTime()
  );

  const battlePassChars = useMemo(
    () =>
      CHARACTERS.filter((c) => BATTLE_PASS_EXCLUSIVE_CHAR_IDS.has(c.id)).sort(
        (a, b) =>
          (activeBpSeason.charTierById[a.id] || 99) -
          (activeBpSeason.charTierById[b.id] || 99)
      ),
    [activeBpSeason.charTierById]
  );

  const filteredRosterCharacters = useMemo(() => {
    const q = charSearch.trim().toLowerCase();
    const baseList =
      charFilter === 'daily'
        ? rotation.characters
        : charFilter === 'pass'
          ? battlePassChars
          : CHARACTERS.filter((c) => unlockedSet.has(c.id));

    return baseList
      .filter((c) => {
        if (!q || charFilter === 'daily') return true;
        const hay = `${c.name} ${c.anime} ${c.id}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (charFilter === 'pass') {
          return (
            (activeBpSeason.charTierById[a.id] || 99) -
            (activeBpSeason.charTierById[b.id] || 99)
          );
        }
        if (charFilter === 'daily') return 0;
        const aCurrent = user.charId === a.id ? 1 : 0;
        const bCurrent = user.charId === b.id ? 1 : 0;
        if (aCurrent !== bCurrent) return bCurrent - aCurrent;
        return a.name.localeCompare(b.name, 'es');
      });
  }, [activeBpSeason.charTierById, battlePassChars, charFilter, charSearch, rotation.characters, unlockedSet, user.charId]);

  const ownedAccessoriesCount = getOwnedAccessoryIds(user).length;
  const totalPetsCount = (user.ownedPets || []).length;

  return (
    <div className="space-y-4 af-tab-enter">
      {/* Cabecera unificada de Tienda con Monedas + Berries + 4 Pestañas */}
      <div className="af-card-hero rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F87171]">
              Mercado del Multiverso
            </p>
            <h2 className="text-lg sm:text-xl font-black text-[#F8FAFC] leading-tight">
              🛒 Tienda AnimeFit
            </h2>
            <p className="text-[11px] text-[#94A3B8]">
              Sobres chibi, guerreros reclutables, equipo de 9 slots, consumibles y canjes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="af-shonen-shimmer px-3 py-1.5 rounded-xl bg-[#07080B] border border-[#FACC15]/40 text-right">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                Monedas
              </div>
              <div className="text-sm font-black text-[#FACC15] tabular-nums">
                🪙 <AnimatedCounter value={coins} format={(n) => n.toLocaleString('es-AR')} />
              </div>
            </div>
            <div className="af-shonen-shimmer px-3 py-1.5 rounded-xl bg-[#07080B] border border-purple-500/40 text-right">
              <div className="text-[9px] font-extrabold uppercase tracking-wider text-[#94A3B8]">
                {SECONDARY_CURRENCY_NAME}
              </div>
              <div className="text-sm font-black text-purple-300 tabular-nums">
                {SECONDARY_CURRENCY_ICON}{' '}
                <AnimatedCounter value={berries} format={(n) => n.toLocaleString('es-AR')} />
              </div>
            </div>
          </div>
        </div>

        {/* Barra de resumen rápido */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B]/90 border border-[#1B1E26] flex items-center justify-between text-[11px]">
            <span className="text-[#94A3B8]">Rotación diaria</span>
            <span className="font-mono font-bold text-emerald-300 tabular-nums">{countdown}</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B]/90 border border-[#1B1E26] flex items-center justify-between text-[11px]">
            <span className="text-[#94A3B8]">Compras hoy</span>
            <span className="font-bold text-[#F1F5F9] tabular-nums">{boughtTodayCount}</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B]/90 border border-[#1B1E26] flex items-center justify-between text-[11px]">
            <span className="text-[#94A3B8]">XP PvP hoy</span>
            <span
              className={`font-bold tabular-nums ${
                dailyPvpXpEarned >= DAILY_PVP_XP_CAP ? 'text-amber-300' : 'text-emerald-300'
              }`}
            >
              {dailyPvpXpEarned}/{DAILY_PVP_XP_CAP}
            </span>
          </div>
        </div>

        {/* Navegación interna de 4 pestañas claras */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
          {[
            {
              id: 'sobres' as const,
              label: `Sobres y Mascotas (${totalPetsCount})`,
              icon: '🎁',
            },
            {
              id: 'personajes' as const,
              label: `Personajes (${unlockedCharIds.length}/${CHARACTERS.length})`,
              icon: '🥷',
            },
            {
              id: 'equipamiento' as const,
              label: `Ítems y Equipo (${ownedAccessoriesCount})`,
              icon: '🛡️',
            },
            {
              id: 'ofertas' as const,
              label: 'Ofertas y Canjes',
              icon: '🔥',
            },
          ].map((tab) => {
            const active = subTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-active={active ? 'true' : 'false'}
                onClick={() => selectSubTab(tab.id)}
                className="af-tab-btn min-h-[42px] px-3 py-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <span>{tab.icon}</span>
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. SOBRES Y MASCOTAS */}
      {subTab === 'sobres' && (
        <PetPackOpenerSection
          user={user}
          title="Sobres y Mascotas Chibi 3D"
          subtitle="Compra sobres con Monedas o Berries, inspecciona el pool de mascotas y probabilidades, o gestiona tus favoritas."
          onOpenPetPack={onOpenPetPack}
          onEquipPet={onEquipPet}
          onToggleFavoritePet={onToggleFavoritePet}
          showCollectionGrid={true}
        />
      )}

      {/* 2. PERSONAJES */}
      {subTab === 'personajes' && (
        <div className="space-y-4 af-tab-enter">
          {/* Podio 3D interactivo del guerrero activo */}
          {(() => {
            const activeStage = getActiveCharacterStage(user, user.charId);
            const activeChar = activeStage.char;
            return (
              <div className="af-glass-card rounded-2xl p-3 sm:p-4 space-y-2.5">
                <FighterPodium3D
                  charId={activeChar.id}
                  stageIndex={activeStage.stageIndex}
                  stageName={activeStage.stageName}
                  level={activeStage.effectiveLevel}
                  auraColor={activeChar.auraColor}
                  label={`${activeChar.icon} ${activeChar.name}`}
                  subtitle={`${activeChar.anime} · ${activeStage.stageName} (Nv.${activeStage.effectiveLevel})`}
                  height={232}
                />
              </div>
            );
          })()}

          <div className="af-glass-card rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-[#F1F5F9]">
                  {charFilter === 'daily'
                    ? `Rotación diaria · Solo 2 guerreros hoy (${countdown})`
                    : charFilter === 'pass'
                      ? `Exclusivos del Pase de Batalla (${battlePassChars.length})`
                      : `Tus Guerreros (${unlockedCharIds.length}/${CHARACTERS.length})`}
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  {charFilter === 'daily'
                    ? 'Cada día aparecen solo 2 guerreros a la venta. Los exclusivos se desbloquean en el Pase de Batalla de Torre y Salas.'
                    : charFilter === 'pass'
                      ? `${activeBpSeason.seasonName} · Cambia cada 14 días (en ${activeBpCountdown}). Gana ${BATTLE_PASS_TOKEN_ICON} ${BATTLE_PASS_TOKEN_NAME} en Torre y Salas.`
                      : 'Cambia tu guerrero activo o revisa sus fases evolutivas.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'daily' as const, label: 'Hoy (2)' },
                  { id: 'pass' as const, label: `Pase (${battlePassChars.length})` },
                  { id: 'unlocked' as const, label: `Tuyos (${unlockedCharIds.length})` },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setCharFilter(f.id)}
                    className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold border transition-colors ${
                      charFilter === f.id
                        ? 'bg-[#E62129] border-[#E62129] text-white'
                        : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {charFilter === 'unlocked' && (
              <input
                type="search"
                value={charSearch}
                onChange={(e) => setCharSearch(e.target.value)}
                placeholder="Buscar entre tus guerreros..."
                className="w-full min-h-[40px] px-3.5 rounded-xl bg-[#07080B] border border-[#1B1E26] focus:border-[#E62129]/70 focus:outline-none text-xs text-[#F1F5F9] placeholder-[#64748B]"
              />
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredRosterCharacters.map((char) => {
              const isUnlocked = unlockedSet.has(char.id);
              const isCurrent = user.charId === char.id;
              const isDailyFeatured = dailyFeaturedCharIds.has(char.id);
              const price = getCharacterShopPrice(char);
              const tierInfo = getCharacterPhaseTierInfo(char);
              const canAfford = coins >= price;
              const energyProfile = getCharacterEnergyProfile(char.id);
              const charStage = isUnlocked
                ? getActiveCharacterStage(user, char.id)
                : null;
              const maxStage = char.stages[char.stages.length - 1];
              const lv1Stats = getLevelCombatScalars(1);
              const maxStats = getLevelCombatScalars(maxStage?.levelReq || 1);
              const stagesExpanded = expandedCharId === char.id;

              return (
                <div
                  key={char.id}
                  className={`bg-[#0A0B0F] border rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all ${
                    isCurrent
                      ? 'border-emerald-500/60 shadow-[0_0_20px_rgba(34,197,94,0.14)]'
                      : isDailyFeatured
                        ? 'border-[#E62129]/60 shadow-[0_0_20px_rgba(230,33,41,0.12)]'
                        : 'border-[#1B1E26]'
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <CharacterAvatar
                          charId={char.id}
                          stageName={charStage?.stageName || char.stages[0]?.phase}
                          level={charStage?.effectiveLevel || 1}
                          size="md"
                          className="shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#07080B] border border-[#1B1E26] text-[#94A3B8]">
                              {char.anime}
                            </span>
                            <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#15120A] border border-amber-400/35 text-amber-300">
                              {char.stages.length} fases · {tierInfo.tierLabel}
                            </span>
                            {isDailyFeatured && (
                              <span className="text-[10px] font-black uppercase px-1.5 py-0.5 rounded bg-[#E62129]/20 border border-[#E62129]/50 text-[#FCA5A5]">
                                ★ Destacado hoy
                              </span>
                            )}
                          </div>
                          <h4 className="text-base font-black text-[#F1F5F9] truncate mt-0.5">
                            {char.icon} {char.name}
                          </h4>
                          <p className="text-[11px] text-[#94A3B8]">
                            Energía: <strong className="text-[#F1F5F9]">{energyProfile.barLabel}</strong> ·{' '}
                            {char.stages.length} fases ({tierInfo.tierLabel})
                          </p>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-[#07080B] border border-[#1B1E26] text-xs font-black text-[#FACC15] shrink-0 tabular-nums">
                        🪙 {price.toLocaleString('es-AR')}
                      </span>
                    </div>

                    {/* Estadísticas base y potencial */}
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26]">
                        <div className="text-[#94A3B8]">Nv.1 Base</div>
                        <div className="font-black text-[#F1F5F9] tabular-nums">
                          ❤️ {lv1Stats.baseHp} · ⚔️ {lv1Stats.baseAtk}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26]">
                        <div className="text-[#94A3B8]">Potencial Nv.{maxStage?.levelReq || 50}</div>
                        <div className="font-black text-amber-300 tabular-nums">
                          ❤️ {maxStats.baseHp} · ⚔️ {maxStats.baseAtk}
                        </div>
                      </div>
                      <div className="px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26]">
                        <div className="text-[#94A3B8]">Fase máx.</div>
                        <div className="font-black text-[#FCA5A5] truncate">
                          {maxStage?.phase || 'Base'}
                        </div>
                      </div>
                    </div>

                    {/* Acordeón de fases */}
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCharId(stagesExpanded ? null : char.id)
                        }
                        className="text-[11px] font-bold text-[#94A3B8] hover:text-[#F1F5F9] flex items-center gap-1"
                      >
                        <span>{stagesExpanded ? '▾' : '▸'}</span>
                        <span>
                          {stagesExpanded
                            ? 'Ocultar fases evolutivas'
                            : `Ver ${char.stages.length} fases evolutivas`}
                        </span>
                      </button>
                      {stagesExpanded && (
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {char.stages.map((st, idx) => (
                            <div
                              key={`${char.id}-${st.levelReq}-${st.phase}`}
                              className="px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26] flex items-center justify-between gap-2 text-[10px]"
                            >
                              <span className="font-bold text-[#F1F5F9] truncate">
                                F{idx + 1}. {st.phase}
                              </span>
                              <span className="text-[#FACC15] font-bold shrink-0">
                                Nv.{st.levelReq}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Acción */}
                  {isUnlocked ? (
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1B1E26]">
                      <span className="text-[11px] font-bold text-emerald-300">
                        {isCurrent ? '✅ Guerrero equipado' : '✓ En tu plantilla'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTarget({
                              kind: 'character',
                              charId: char.id,
                              title: `${char.icon} ${char.name}`,
                              subtitle: `${char.anime} · ${char.stages.length} fases`,
                            })
                          }
                          className="min-h-[38px] px-2.5 rounded-xl bg-[#0D111A] border border-[#242C3F] text-[11px] font-bold text-slate-200 hover:border-amber-400/50"
                        >
                          Vista previa
                        </button>
                        {!isCurrent && (
                          <button
                            type="button"
                            onClick={() => onSwitchCharacter(char.id)}
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#180B0E] border border-[#E62129]/60 hover:bg-[#E62129]/20 text-xs font-extrabold text-white transition-colors"
                          >
                            Equipar ahora
                          </button>
                        )}
                      </div>
                    </div>
                  ) : BATTLE_PASS_EXCLUSIVE_CHAR_IDS.has(char.id) ? (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTarget({
                            kind: 'character',
                            charId: char.id,
                            title: `${char.icon} ${char.name}`,
                            subtitle: `${char.anime} · Exclusivo Pase de Batalla`,
                          })
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-[#0D111A] border border-[#242C3F] text-[11px] font-black text-slate-200 hover:border-amber-400/50 shrink-0"
                      >
                        Previa
                      </button>
                      <div className="min-h-[42px] flex-1 px-3 rounded-xl bg-[#131022] border border-purple-500/45 text-[11px] font-black text-purple-200 flex items-center justify-center gap-1.5 text-center">
                        <span>{BATTLE_PASS_TOKEN_ICON}</span>
                        <span>
                          {activeBpSeason.charTierById[char.id]
                            ? `Pase Temp. ${activeBpSeason.seasonNumber} · Nv.${activeBpSeason.charTierById[char.id]}`
                            : 'Próxima temporada del Pase'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewTarget({
                            kind: 'character',
                            charId: char.id,
                            title: `${char.icon} ${char.name}`,
                            subtitle: `${char.anime} · ${char.stages.length} fases`,
                          })
                        }
                        className="min-h-[42px] px-3 rounded-xl bg-[#0D111A] border border-[#242C3F] text-[11px] font-black text-slate-200 hover:border-amber-400/50 shrink-0"
                      >
                        Previa
                      </button>
                      <button
                        type="button"
                        onClick={() => onBuyCharacter(char.id)}
                        disabled={!canAfford}
                        className={`min-h-[42px] flex-1 rounded-xl text-xs font-black transition-all ${
                          canAfford
                            ? 'af-crimson-btn text-white active:scale-[0.98]'
                            : 'bg-[#07080B] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        {canAfford
                          ? `Reclutar · 🪙 ${price.toLocaleString('es-AR')}`
                          : `Faltan 🪙 ${(price - coins).toLocaleString('es-AR')}`}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3. ÍTEMS Y EQUIPAMIENTO */}
      {subTab === 'equipamiento' && (
        <div className="space-y-4">
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-2 flex flex-wrap gap-1.5">
            {[
              {
                id: 'accessories' as const,
                label: `🛡️ Equipo 9 Slots (${SECONDARY_CURRENCY_ICON} ${berries})`,
              },
              {
                id: 'consumables' as const,
                label: `⚡ Consumibles y Tácticos (${rotation.items.length})`,
              },
              {
                id: 'backpack' as const,
                label: `🎒 Mi Mochila (${inventoryItems.length})`,
              },
            ].map((item) => {
              const active = equipInnerTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setEquipInnerTab(item.id)}
                  className={`flex-1 min-w-[150px] min-h-[40px] px-3 rounded-xl text-xs font-extrabold transition-colors border ${
                    active
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {equipInnerTab === 'accessories' && (
            <AccessoryShopPanel
              user={user}
              onBuyAccessory={onBuyAccessory}
              onEquipAccessory={onEquipAccessory}
              onEquipBestAccessories={onEquipBestAccessories}
              onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
            />
          )}

          {equipInnerTab === 'consumables' && (
            <div className="space-y-3">
              <div className="space-y-2.5 bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'Todos' },
                      { id: 'xp_capsule', label: 'Cápsulas XP' },
                      { id: 'combat_consumable', label: 'Tácticos Salas/Torre' },
                      { id: 'cosmetic', label: 'Estética & PvP' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setCategoryFilter(f.id)}
                        className={`min-h-[34px] px-3 rounded-lg text-[11px] font-bold border transition-colors ${
                          categoryFilter === f.id
                            ? 'bg-[#E62129] border-[#E62129] text-white'
                            : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] text-[#94A3B8]">
                    Reventa garantizada al {Math.round(RESALE_RATE * 100)}%
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#151A26]">
                  <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
                    Rareza:
                  </span>
                  {([
                    { id: 'all', label: 'Todas' },
                    { id: 'común', label: 'Común' },
                    { id: 'raro', label: 'Raro' },
                    { id: 'épico', label: 'Épico' },
                    { id: 'legendario', label: 'Legendario' },
                    { id: 'mítico', label: 'Mítico' },
                  ] as const).map((rf) => (
                    <button
                      key={rf.id}
                      type="button"
                      onClick={() => setRarityFilter(rf.id)}
                      className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold border transition ${
                        rarityFilter === rf.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-[#07080B] border-[#1B1E26] text-slate-400 hover:text-white'
                      }`}
                    >
                      {rf.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOnlyUnowned((v) => !v)}
                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-black border transition ml-auto ${
                      onlyUnowned
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#07080B] border-[#1B1E26] text-slate-400 hover:text-white'
                    }`}
                  >
                    {onlyUnowned ? '✓ Solo no tengo' : 'Solo no tengo'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredRotationItems.map((item) => {
                  const rarity = getRarityLabel(item.rarity);
                  const accent = getRarityAccent(item.rarity);
                  const ownedQty = ownedQuantityById.get(item.id) || 0;
                  const cosmeticOwned =
                    isSingleOwnershipCosmetic(item.category) && ownedQty > 0;
                  const canAfford = coins >= item.price;

                  return (
                    <div
                      key={item.id}
                      className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col justify-between gap-3"
                      style={{ borderColor: `${accent}44` }}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl border shrink-0 bg-[#07080B]"
                              style={{ borderColor: `${accent}55` }}
                            >
                              {item.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`text-[10px] font-extrabold uppercase ${rarity.colorClass}`}
                                >
                                  {rarity.label}
                                </span>
                                <span className="text-[10px] text-[#94A3B8]">
                                  · {getCategoryLabel(item.category)}
                                </span>
                              </div>
                              <h4 className="text-sm font-black text-[#F1F5F9] leading-tight">
                                {item.name}
                              </h4>
                            </div>
                          </div>

                          <span className="px-2 py-0.5 rounded-lg bg-[#07080B] border border-[#1B1E26] text-xs font-black text-[#FACC15] shrink-0 tabular-nums">
                            🪙 {item.price}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                          {item.description}
                        </p>

                        {ownedQty > 0 && (
                          <div className="text-[10px] font-bold text-emerald-300">
                            En tu mochila: x{ownedQty}
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {isSingleOwnershipCosmetic(item.category) && (
                          <button
                            type="button"
                            onClick={() => setPreviewTarget({ kind: 'item', item })}
                            className="min-h-[40px] px-3 rounded-xl bg-[#0D111A] border border-[#242C3F] text-[11px] font-black text-slate-200 hover:border-amber-400/50 shrink-0"
                          >
                            Previa
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onBuyItem(item.id)}
                          disabled={cosmeticOwned || !canAfford}
                          className={`min-h-[40px] flex-1 rounded-xl text-xs font-black transition-all ${
                            cosmeticOwned
                              ? 'bg-emerald-950/35 border border-emerald-500/40 text-emerald-300 cursor-default'
                              : canAfford
                                ? 'af-crimson-btn text-white active:scale-[0.98]'
                                : 'bg-[#07080B] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                          }`}
                        >
                          {cosmeticOwned
                            ? '✓ Ya adquirido'
                            : canAfford
                              ? `Comprar · 🪙 ${item.price}`
                              : `Faltan 🪙 ${item.price - coins}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {equipInnerTab === 'backpack' && (
            <div className="space-y-3">
              {inventoryItems.length === 0 ? (
                <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-6 text-center space-y-2">
                  <div className="text-3xl">🎒</div>
                  <h3 className="text-sm font-extrabold text-[#F1F5F9]">
                    Tu mochila está vacía
                  </h3>
                  <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
                    Compra cápsulas de XP, consumibles tácticos o cosméticos PvP en la pestaña de consumibles y adminístralos desde aquí.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {inventoryItems.map(({ item, quantity, resaleValue }) => {
                    const rarity = getRarityLabel(item.rarity);
                    const slot = getCosmeticSlotForItem(item);
                    const isEquipped =
                      slot !== null && user.equippedCosmetics?.[slot] === item.id;

                    return (
                      <div
                        key={item.id}
                        className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="w-10 h-10 rounded-xl bg-[#07080B] border border-[#1B1E26] flex items-center justify-center text-xl shrink-0">
                              {item.icon}
                            </span>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-[10px] font-extrabold uppercase ${rarity.colorClass}`}
                                >
                                  {rarity.label}
                                </span>
                                <span className="text-[10px] text-[#94A3B8]">
                                  · {getCategoryLabel(item.category)}
                                </span>
                              </div>
                              <h4 className="text-sm font-black text-[#F1F5F9]">
                                {item.name}
                              </h4>
                            </div>
                          </div>

                          <span className="px-2 py-0.5 rounded bg-[#07080B] border border-[#1B1E26] text-[10px] font-bold text-[#FCA5A5] tabular-nums">
                            x{quantity}
                          </span>
                        </div>

                        <p className="text-[11px] text-[#94A3B8]">{item.description}</p>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1B1E26]">
                          {item.category === 'xp_capsule' && (
                            <button
                              type="button"
                              onClick={() => onUseXpCapsule(item.id)}
                              className="min-h-[38px] px-3 rounded-xl af-crimson-btn text-xs font-extrabold text-white"
                            >
                              Usar cápsula (+{item.effectValue || 0} XP)
                            </button>
                          )}

                          {slot && (
                            <button
                              type="button"
                              onClick={() =>
                                onEquipCosmetic(slot, isEquipped ? undefined : item.id)
                              }
                              className={`min-h-[38px] px-3 rounded-xl text-xs font-extrabold border ${
                                isEquipped
                                  ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-300'
                                  : 'bg-[#180B0E] border-[#E62129]/60 text-white hover:bg-[#E62129]/25'
                              }`}
                            >
                              {isEquipped ? '✓ Equipado (Quitar)' : 'Equipar estilo'}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onSellItem(item.id)}
                            className="min-h-[38px] px-3 rounded-xl bg-[#07080B] border border-amber-500/35 hover:border-amber-400 text-xs font-bold text-amber-300 ml-auto"
                          >
                            Vender · +🪙 {resaleValue}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. OFERTAS Y CANJES */}
      {subTab === 'ofertas' && (
        <div className="space-y-4">
          {/* Casa de Canje Monedas <-> Berries */}
          <div className="bg-[#0A0B0F] border border-[#E62129]/40 rounded-2xl p-4 space-y-3 bg-[radial-gradient(circle_at_85%_15%,rgba(168,85,247,0.12),transparent_48%)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-[#F87171]">
                  Casa de Canje Directo
                </p>
                <h3 className="text-base font-black text-[#F1F5F9]">
                  💱 Conversión Monedas 🪙 ↔ {SECONDARY_CURRENCY_NAME} {SECONDARY_CURRENCY_ICON}
                </h3>
                <p className="text-[11px] text-[#94A3B8]">
                  Convierte tu reserva al instante para abrir sobres, comprar equipo de 9 slots o reclutar guerreros.
                </p>
              </div>
              <div className="text-right text-xs font-bold text-[#F1F5F9]">
                <div>🪙 {coins.toLocaleString('es-AR')} Monedas</div>
                <div className="text-purple-300">
                  {SECONDARY_CURRENCY_ICON} {berries.toLocaleString('es-AR')} {SECONDARY_CURRENCY_NAME}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Monedas -> Berries */}
              <div className="p-3.5 rounded-xl bg-[#07080B] border border-[#1B1E26] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#F1F5F9]">
                    🪙 Monedas → {SECONDARY_CURRENCY_ICON} {SECONDARY_CURRENCY_NAME}
                  </span>
                  <span className="text-[10px] font-bold text-purple-300">
                    100 🪙 = 75 {SECONDARY_CURRENCY_ICON}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!onExchangeCurrency || coins < 100}
                    onClick={() => onExchangeCurrency?.('coins_to_berries', 1)}
                    className={`min-h-[40px] rounded-xl text-xs font-black transition-all ${
                      onExchangeCurrency && coins >= 100
                        ? 'af-crimson-btn text-white'
                        : 'bg-[#101218] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    100 🪙 → 75 {SECONDARY_CURRENCY_ICON}
                  </button>
                  <button
                    type="button"
                    disabled={!onExchangeCurrency || coins < 500}
                    onClick={() => onExchangeCurrency?.('coins_to_berries', 5)}
                    className={`min-h-[40px] rounded-xl text-xs font-black transition-all ${
                      onExchangeCurrency && coins >= 500
                        ? 'af-crimson-btn text-white'
                        : 'bg-[#101218] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    500 🪙 → 375 {SECONDARY_CURRENCY_ICON}
                  </button>
                </div>
              </div>

              {/* Berries -> Monedas */}
              <div className="p-3.5 rounded-xl bg-[#07080B] border border-[#1B1E26] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-[#F1F5F9]">
                    {SECONDARY_CURRENCY_ICON} {SECONDARY_CURRENCY_NAME} → 🪙 Monedas
                  </span>
                  <span className="text-[10px] font-bold text-[#FACC15]">
                    100 {SECONDARY_CURRENCY_ICON} = 115 🪙
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!onExchangeCurrency || berries < 100}
                    onClick={() => onExchangeCurrency?.('berries_to_coins', 1)}
                    className={`min-h-[40px] rounded-xl text-xs font-black border transition-all ${
                      onExchangeCurrency && berries >= 100
                        ? 'bg-[#180B0E] border-[#E62129]/70 text-white hover:bg-[#E62129]/25'
                        : 'bg-[#101218] border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    100 {SECONDARY_CURRENCY_ICON} → 115 🪙
                  </button>
                  <button
                    type="button"
                    disabled={!onExchangeCurrency || berries < 500}
                    onClick={() => onExchangeCurrency?.('berries_to_coins', 5)}
                    className={`min-h-[40px] rounded-xl text-xs font-black border transition-all ${
                      onExchangeCurrency && berries >= 500
                        ? 'bg-[#180B0E] border-[#E62129]/70 text-white hover:bg-[#E62129]/25'
                        : 'bg-[#101218] border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                    }`}
                  >
                    500 {SECONDARY_CURRENCY_ICON} → 575 🪙
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Destacados Diarios de Guerreros */}
          <div className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Destacados Diarios · {countdown}
                </p>
                <h3 className="text-sm font-black text-[#F1F5F9]">
                  🔥 Guerreros en rotación destacada hoy
                </h3>
              </div>
              <button
                type="button"
                onClick={() => selectSubTab('personajes')}
                className="text-xs font-extrabold text-[#FCA5A5] hover:text-white"
              >
                Ver rotación de hoy →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {rotation.characters.map((char) => {
                const unlocked = unlockedSet.has(char.id);
                const charStage = unlocked
                  ? getActiveCharacterStage(user, char.id)
                  : null;
                const price = getCharacterShopPrice(char);
                const tierInfo = getCharacterPhaseTierInfo(char);
                return (
                  <div
                    key={char.id}
                    className="p-3.5 rounded-xl bg-[#07080B] border border-[#E62129]/40 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CharacterAvatar
                        charId={char.id}
                        stageName={charStage?.stageName || char.stages[0]?.phase}
                        level={charStage?.effectiveLevel || 1}
                        size="sm"
                        className="shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#94A3B8]">
                          {char.anime} · {char.stages.length} fases ({tierInfo.tierLabel})
                        </div>
                        <div className="text-sm font-black text-[#F1F5F9] truncate">
                          {char.icon} {char.name}
                        </div>
                        <div className="text-[11px] font-bold text-[#FACC15] tabular-nums">
                          🪙 {price.toLocaleString('es-AR')}
                        </div>
                      </div>
                    </div>

                    {unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSwitchCharacter(char.id)}
                        className="min-h-[36px] px-3 rounded-xl bg-[#180B0E] border border-emerald-500/50 text-xs font-extrabold text-emerald-300 shrink-0"
                      >
                        {user.charId === char.id ? 'Activo' : 'Equipar'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={coins < price}
                        onClick={() => onBuyCharacter(char.id)}
                        className={`min-h-[36px] px-3.5 rounded-xl text-xs font-black shrink-0 ${
                          coins >= price
                            ? 'af-crimson-btn text-white'
                            : 'bg-[#101218] border border-[#1B1E26] text-[#64748B] cursor-not-allowed'
                        }`}
                      >
                        Reclutar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Accesos directos a Sobres y Caja de Equipo */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-[#0A0B0F] border border-[#1B1E26] flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-[#F1F5F9]">🎁 Sobres de Mascotas 3D</h4>
                <p className="text-[11px] text-[#94A3B8]">
                  Consigue mascotas de hostigamiento, apoyo o control con duplicados automáticos.
                </p>
              </div>
              <button
                type="button"
                onClick={() => selectSubTab('sobres')}
                className="min-h-[38px] px-3.5 rounded-xl af-crimson-btn text-xs font-black text-white shrink-0"
              >
                Abrir sobres
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-[#0A0B0F] border border-[#1B1E26] flex items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-black text-[#F1F5F9]">
                  🛡️ Suministros de Equipo 9 Slots
                </h4>
                <p className="text-[11px] text-[#94A3B8]">
                  Sube tu maestría de equipo y equipa mejores piezas por slot con {SECONDARY_CURRENCY_NAME}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  selectSubTab('equipamiento');
                  setEquipInnerTab('accessories');
                }}
                className="min-h-[38px] px-3.5 rounded-xl bg-[#180B0E] border border-[#E62129]/70 hover:bg-[#E62129]/25 text-xs font-black text-white shrink-0"
              >
                Ver equipo ({getAccessoryMasteryLevel(user)}★)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Preview Modal before buying characters or cosmetics */}
      <Modal
        open={previewTarget !== null}
        title={
          previewTarget?.kind === 'character'
            ? previewTarget.title
            : previewTarget?.item.name || 'Vista previa'
        }
        onClose={() => setPreviewTarget(null)}
        maxWidthClass="max-w-sm"
      >
        {previewTarget && (
          <div className="flex flex-col items-center text-center gap-3 py-2">
            {previewTarget.kind === 'character' ? (
              <>
                <FighterPodium3D
                  charId={previewTarget.charId}
                  stageName={CHARACTERS.find((c) => c.id === previewTarget.charId)?.stages[0]?.phase}
                  auraColor={CHARACTERS.find((c) => c.id === previewTarget.charId)?.auraColor}
                  label={previewTarget.title}
                  subtitle={previewTarget.subtitle}
                  height={250}
                  compact
                />
                <div className="text-xs text-slate-300 font-bold">
                  {previewTarget.subtitle}
                </div>
              </>
            ) : (
              <>
                <div
                  className="p-4 rounded-2xl border bg-[#07090F]"
                  style={{
                    borderColor: `${previewTarget.item.accentColor || '#FACC15'}66`,
                    boxShadow: `0 0 28px ${previewTarget.item.accentColor || '#FACC15'}28`,
                  }}
                >
                  <CharacterAvatar
                    charId={user.charId}
                    size="lg"
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-black text-white">
                    {previewTarget.item.icon} {previewTarget.item.name}
                  </div>
                  <p className="text-xs text-slate-400">
                    {previewTarget.item.description}
                  </p>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() => setPreviewTarget(null)}
              className="min-h-[38px] w-full rounded-xl bg-[#111520] border border-[#242C3F] text-xs font-black text-white"
            >
              Cerrar vista previa
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}
