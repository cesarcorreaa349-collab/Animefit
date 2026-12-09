import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  PackageOpen,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Store,
  Swords,
  X,
} from 'lucide-react';
import {
  ACCESSORY_SLOT_LABELS,
  formatAccessoryStatChips,
  getAccessoryById,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import {
  BODEGA_CHEST_META,
  BODEGA_CHEST_ORDER,
  BODEGA_RARITY_LABELS,
} from '../data/bodegaCatalog';
import { getMiniPetById } from '../data/petsCatalog';
import { getShopItemById } from '../data/shopCatalog';
import {
  BodegaChestItem,
  BodegaChestKind,
  ChestRewardEntry,
  UserProfile,
} from '../types/animefit';
import type { BodegaRelicShape, BodegaThreePhase } from '../three/bodegaRevealScene3D';
import {
  computePlayerCombatScaling,
  formatFuryCountdown,
  playBodegaChestSound,
} from '../utils/animefit';
import type { OpenBodegaChestResult } from '../utils/chestRewards';
import { BodegaThreeReveal } from './BodegaThreeReveal';
import { WarriorUnlockRevealCard } from './WarriorUnlockRevealModal';

interface BodegaTabProps {
  user: UserProfile;
  onOpenChest: (
    chestUid: string
  ) => OpenBodegaChestResult | { ok: false; error: string };
  onEquipWarrior: (charId: string) => void;
  onEquipAccessory: (accessoryId: string) => void;
  onEquipPet: (petId: string) => void;
  onNavigateTab: (tab: 'personaje' | 'tienda' | 'historia' | 'entrenar') => void;
}

interface ChestStackGroup {
  key: string;
  kind: BodegaChestKind;
  origin: string;
  representative: BodegaChestItem;
  items: BodegaChestItem[];
  count: number;
}

const RARITY_COLOR_MAP: Record<string, string> = {
  común: '#94A3B8',
  raro: '#38BDF8',
  épico: '#A855F7',
  legendario: '#FACC15',
  mítico: '#FB7185',
  personaje: '#FACC15',
};

function resolveRelicShapeForSummary(
  res: OpenBodegaChestResult | null
): { shape: BodegaRelicShape; accent: string; secondary: string } {
  if (!res) {
    return { shape: 'crystal', accent: '#FACC15', secondary: '#38BDF8' };
  }
  const allEntries: ChestRewardEntry[] = [
    ...(res.summary.exclusivePrize ? [res.summary.exclusivePrize] : []),
    ...res.summary.items,
  ];
  const accEntry = allEntries.find((e) => e.kind === 'accessory');
  if (accEntry) {
    const acc = getAccessoryById(accEntry.id);
    const col = RARITY_COLOR_MAP[acc?.rarity || 'raro'] || '#38BDF8';
    if (acc?.slot === 'weapon') return { shape: 'blade', accent: col, secondary: '#FACC15' };
    if (acc?.slot === 'halo' || acc?.slot === 'amulet') {
      return { shape: 'halo', accent: col, secondary: '#F8FAFC' };
    }
    return { shape: 'crystal', accent: col, secondary: '#A855F7' };
  }
  const petEntry = allEntries.find((e) => e.kind === 'mini_pet');
  if (petEntry) {
    return { shape: 'crown', accent: '#FACC15', secondary: '#FB7185' };
  }
  const shopEntry = allEntries.find((e) => e.kind === 'shop_item');
  const rarityCol =
    RARITY_COLOR_MAP[shopEntry?.rarity || ''] || res.summary.accentColor || '#FACC15';
  return {
    shape:
      shopEntry?.rarity === 'mítico' ||
      shopEntry?.rarity === 'legendario' ||
      shopEntry?.rarity === 'épico'
        ? 'halo'
        : 'crown',
    accent: rarityCol,
    secondary: '#38BDF8',
  };
}

function getRewardEntryDetails(entry: ChestRewardEntry): {
  typeLabel: string;
  rarityLabel: string;
  rarityColor: string;
  statsDesc: string;
  canQuickEquip: boolean;
} {
  if (entry.kind === 'character') {
    return {
      typeLabel: 'Guerrero Jugable',
      rarityLabel: 'Guerrero',
      rarityColor: '#FACC15',
      statsDesc: entry.isDuplicateCompensation
        ? entry.compensationText || 'Compensación en monedas y XP'
        : `Desbloquea a ${entry.name} (${entry.anime || 'Anime'})`,
      canQuickEquip: !entry.isDuplicateCompensation,
    };
  }
  if (entry.kind === 'mini_pet') {
    const pet = getMiniPetById(entry.id);
    return {
      typeLabel: 'Mini Mascota · Salas',
      rarityLabel: pet?.rarity ? pet.rarity.toUpperCase() : 'LEGENDARIO',
      rarityColor: RARITY_COLOR_MAP[pet?.rarity || 'legendario'] || '#FACC15',
        statsDesc: entry.isDuplicateCompensation
        ? entry.compensationText || 'Compensación por mascota repetida'
        : pet?.abilityLabel || pet?.description || 'Acompañante de Salas con aura pasiva',
      canQuickEquip: !entry.isDuplicateCompensation,
    };
  }
  if (entry.kind === 'accessory') {
    const acc = getAccessoryById(entry.id);
    const chips = acc ? formatAccessoryStatChips(acc.stats) : [];
    const slotName = acc ? ACCESSORY_SLOT_LABELS[acc.slot] : 'Accesorio';
    return {
      typeLabel: `Accesorio · ${slotName}`,
      rarityLabel: (acc?.rarity || entry.rarity || 'raro').toUpperCase(),
      rarityColor: RARITY_COLOR_MAP[acc?.rarity || entry.rarity || 'raro'] || '#38BDF8',
      statsDesc: entry.isDuplicateCompensation
        ? `${entry.compensationText || '★ +1 Maestría'} (${chips.join(' · ')})`
        : chips.join(' · ') || acc?.description || 'Equipable en Salas',
      canQuickEquip: !entry.isDuplicateCompensation,
    };
  }
  const shopItem = getShopItemById(entry.id);
  const rarityKey = shopItem?.rarity || entry.rarity || 'común';
  return {
    typeLabel: `Ítem · ${shopItem?.category || 'Tienda'}`,
    rarityLabel: rarityKey.toUpperCase(),
    rarityColor: RARITY_COLOR_MAP[rarityKey] || '#94A3B8',
    statsDesc: entry.isDuplicateCompensation
      ? entry.compensationText || 'Compensación en monedas'
      : shopItem?.description || 'Objeto listo en tu mochila',
    canQuickEquip: false,
  };
}

export function BodegaTab({
  user,
  onOpenChest,
  onEquipWarrior,
  onEquipAccessory,
  onEquipPet,
  onNavigateTab,
}: BodegaTabProps) {
  const chests = useMemo(
    () => (Array.isArray(user.bodegaChests) ? user.bodegaChests : []),
    [user.bodegaChests]
  );

  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);

  const combatScaling = useMemo(
    () => computePlayerCombatScaling(user, nowTick),
    [user, nowTick]
  );

  const groupedChests = useMemo<ChestStackGroup[]>(() => {
    const map = new Map<string, ChestStackGroup>();
    for (const c of chests) {
      const key = `${c.kind}::${c.origin}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(c);
        existing.count += 1;
      } else {
        map.set(key, {
          key,
          kind: c.kind,
          origin: c.origin,
          representative: c,
          items: [c],
          count: 1,
        });
      }
    }
    const orderRank = new Map(BODEGA_CHEST_ORDER.map((k, idx) => [k, idx]));
    return Array.from(map.values()).sort(
      (a, b) => (orderRank.get(a.kind) ?? 99) - (orderRank.get(b.kind) ?? 99)
    );
  }, [chests]);

  // 4-phase chest opening modal state
  const [openingChest, setOpeningChest] = useState<BodegaChestItem | null>(null);
  const [openPhase, setOpenPhase] = useState<BodegaThreePhase>('focus');
  const [openResult, setOpenResult] = useState<OpenBodegaChestResult | null>(null);
  const [showWarriorSpotlight, setShowWarriorSpotlight] = useState(false);
  const [equippedInModalIds, setEquippedInModalIds] = useState<Set<string>>(new Set());
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const startOpeningSequence = (chest: BodegaChestItem) => {
    clearTimers();
    setOpeningChest(chest);
    setOpenPhase('focus');
    setOpenResult(null);
    setShowWarriorSpotlight(false);
    setEquippedInModalIds(new Set());
    playBodegaChestSound('focus');

    const t1 = window.setTimeout(() => {
      setOpenPhase('shake');
      playBodegaChestSound('shake');
    }, 520);

    const t2 = window.setTimeout(() => {
      setOpenPhase('burst');
      playBodegaChestSound('burst');
    }, 1560);

    const t3 = window.setTimeout(() => {
      const res = onOpenChest(chest.uid);
      if (!res.ok) {
        setOpeningChest(null);
        return;
      }
      setOpenResult(res);
      setOpenPhase('reveal');
      const featuredWarriorId =
        res.unlockedWarriorId ||
        (res.summary.exclusivePrize?.kind === 'character' &&
        !res.summary.exclusivePrize.isDuplicateCompensation
          ? res.summary.exclusivePrize.id
          : null);
      if (featuredWarriorId) {
        setShowWarriorSpotlight(true);
        playBodegaChestSound('warrior');
      } else {
        playBodegaChestSound('reveal');
      }
    }, 2120);

    timersRef.current = [t1, t2, t3];
  };

  const closeOpeningModal = () => {
    clearTimers();
    setOpeningChest(null);
    setOpenResult(null);
    setShowWarriorSpotlight(false);
  };

  const handleOpenAnother = () => {
    if (!openingChest) return;
    const sameKind = chests.find((c) => c.kind === openingChest.kind);
    const next = sameKind || chests[0];
    if (next) {
      startOpeningSequence(next);
    } else {
      closeOpeningModal();
    }
  };

  const relicInfo = resolveRelicShapeForSummary(openResult);
  const openingMeta = openingChest
    ? BODEGA_CHEST_META[openingChest.kind] || BODEGA_CHEST_META.dojo
    : null;

  const unlockedWarriorId =
    openResult?.unlockedWarriorId ||
    (openResult?.summary.exclusivePrize?.kind === 'character' &&
    !openResult.summary.exclusivePrize.isDuplicateCompensation
      ? openResult.summary.exclusivePrize.id
      : null);

  return (
    <div className="flex flex-col gap-5">
      {/* Bodega Header */}
      <section className="rounded-2xl border border-[#FACC15]/40 bg-[radial-gradient(circle_at_15%_10%,rgba(250,204,21,0.08),#0A0B0F_70%)] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#FACC15]">
              <PackageOpen className="w-4 h-4" />
              <span>Bóveda del Guerrero · Bodega</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-[#F8FAFC] mt-0.5">
              Bodega de Cofres
            </h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Abre tus cofres obtenidos en Salas (hitos 25, 50, 75, 100), Torre (bloques y pisos), rachas diarias de entrenamiento e Historia con revelación 3D.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                Disponibles
              </div>
              <div className="text-lg font-black text-[#FACC15] tabular-nums">
                {chests.length}
              </div>
            </div>
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-3 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-[#8A92A2]">
                Abiertos
              </div>
              <div className="text-lg font-black text-[#38BDF8] tabular-nums">
                {Math.max(0, Number(user.bodegaOpenedCount || 0))}
              </div>
            </div>
          </div>
        </div>

        {/* Active Modo Furia Banner */}
        {combatScaling.furyActive && (
          <div className="mt-3 rounded-xl border border-[#F97316]/60 bg-gradient-to-r from-[#2A1205] via-[#170D06] to-[#0A0B0F] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span className="text-xs font-black text-[#FDBA74]">
                MODO FURIA ACTIVO (+{combatScaling.furyAtkBonusPct}% ATK en combate)
              </span>
            </div>
            <span className="text-xs font-black text-[#FACC15] tabular-nums">
              ⏱️ {formatFuryCountdown(combatScaling.furyRemainingMs)}
            </span>
          </div>
        )}
      </section>

      {/* Available Chests Grid */}
      {groupedChests.length === 0 ? (
        <section className="rounded-2xl border border-[#1B1E26] bg-[#0A0B0F] p-6 text-center space-y-3">
          <div className="text-4xl">🧰</div>
          <h3 className="text-base font-black text-[#F1F5F9]">
            Tu Bodega está vacía por ahora
          </h3>
          <p className="text-xs text-[#94A3B8] max-w-md mx-auto">
            Completa entrenamientos en <strong>Entrenar</strong>, mantén rachas de 2+ días seguidos, avanza en <strong>Modo Historia</strong> o conquista hitos en <strong>Salas</strong> (25, 50, 75, 100) para conseguir nuevos cofres.
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigateTab('entrenar')}
              className="min-h-[40px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-xs font-black text-[#F1F5F9]"
            >
              Ir a Entrenar
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('historia')}
              className="min-h-[40px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-black text-[#FACC15]"
            >
              Ir a Salas / Historia
            </button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {groupedChests.map((group) => {
            const meta = BODEGA_CHEST_META[group.kind] || BODEGA_CHEST_META.dojo;
            return (
              <article
                key={group.key}
                className="rounded-2xl border bg-[#0A0B0F] p-4 flex flex-col justify-between gap-3 transition hover:brightness-110"
                style={{
                  borderColor: `${meta.accentColor}66`,
                  boxShadow: `0 8px 24px -12px ${meta.glowRgba}`,
                }}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl border flex items-center justify-center text-2xl shrink-0"
                        style={{
                          backgroundColor: `${meta.accentColor}16`,
                          borderColor: `${meta.accentColor}66`,
                        }}
                      >
                        {meta.badgeIcon}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-black text-[#F8FAFC] truncate">
                          {meta.name}
                        </h3>
                        <span
                          className="inline-block text-[10px] font-black uppercase tracking-wider mt-0.5"
                          style={{ color: meta.accentColor }}
                        >
                          {BODEGA_RARITY_LABELS[meta.rarity]}
                        </span>
                      </div>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-lg border text-xs font-black tabular-nums shrink-0"
                      style={{
                        backgroundColor: `${meta.accentColor}22`,
                        borderColor: `${meta.accentColor}77`,
                        color: meta.accentColor,
                      }}
                    >
                      ×{group.count}
                    </span>
                  </div>

                  <p className="text-xs text-[#94A3B8] mt-2.5 leading-snug">
                    {meta.shortDesc}
                  </p>

                  <div className="mt-2.5 rounded-lg bg-[#07080B] border border-[#1B1E26] px-2.5 py-1.5 text-[11px] text-[#CBD5E1]">
                    <span className="text-[#8A92A2] font-bold">Origen: </span>
                    <span className="font-semibold">{group.origin}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => startOpeningSequence(group.representative)}
                  className="min-h-[42px] w-full rounded-xl font-black text-xs text-[#030406] inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                  style={{
                    background: `linear-gradient(135deg, ${meta.accentColor}, ${meta.secondaryColor})`,
                  }}
                >
                  <Sparkles className="w-4 h-4" />
                  Abrir Cofre
                </button>
              </article>
            );
          })}
        </section>
      )}

      {/* Catalog Guide of the 6 Anime Chests */}
      <section className="rounded-2xl border border-[#1B1E26] bg-[#0A0B0F] p-4">
        <h3 className="text-xs font-black uppercase tracking-wider text-[#94A3B8] mb-3">
          Tipos de Cofres Anime en Bodega
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {BODEGA_CHEST_ORDER.map((kind) => {
            const meta = BODEGA_CHEST_META[kind];
            return (
              <div
                key={kind}
                className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 flex items-start gap-2.5"
              >
                <span className="text-xl shrink-0">{meta.badgeIcon}</span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span
                      className="text-xs font-black"
                      style={{ color: meta.accentColor }}
                    >
                      {meta.name}
                    </span>
                    <span className="text-[10px] font-bold text-[#8A92A2]">
                      · {meta.rarityLabel}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                    {meta.typicalOrigin}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4-Phase Chest Opening Modal */}
      {openingChest && openingMeta && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#030406]/92 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
        >
          <div
            className="w-full max-w-lg rounded-2xl border bg-[#0A0B0F] p-4 sm:p-5 space-y-4 shadow-2xl my-auto"
            style={{ borderColor: `${openingMeta.accentColor}88` }}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="text-[11px] font-black uppercase tracking-wider"
                  style={{ color: openingMeta.accentColor }}
                >
                  {openPhase === 'focus' && 'Fase 1 · Enfoque del Cofre'}
                  {openPhase === 'shake' && 'Fase 2 · Acumulando Energía'}
                  {openPhase === 'burst' && 'Fase 3 · ¡Apertura Explosiva!'}
                  {openPhase === 'reveal' && 'Fase 4 · Recompensa Revelada'}
                </div>
                <h3 className="text-base sm:text-lg font-black text-[#F8FAFC] truncate">
                  {openingMeta.badgeIcon} {openingMeta.name}
                </h3>
              </div>
              {openPhase === 'reveal' && (
                <button
                  type="button"
                  onClick={closeOpeningModal}
                  aria-label="Cerrar apertura"
                  className="min-h-[34px] min-w-[34px] rounded-lg bg-[#101218] border border-[#1B1E26] text-[#94A3B8] hover:text-[#F1F5F9] inline-flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Dedicated Real-Image Warrior Reveal OR Real Three.js WebGLRenderer 3D Stage */}
            {openPhase === 'reveal' && showWarriorSpotlight && unlockedWarriorId ? (
              <WarriorUnlockRevealCard
                charId={unlockedWarriorId}
                isNewUnlock
                onEquipWarrior={(id) => {
                  onEquipWarrior(id);
                  setEquippedInModalIds((prev) => new Set([...prev, `char:${id}`]));
                }}
                onContinue={() => setShowWarriorSpotlight(false)}
                continueLabel="Ver botín completo del cofre"
              />
            ) : (
              <>
                <div className="relative">
                  <BodegaThreeReveal
                    phase={openPhase}
                    accentColor={
                      openPhase === 'reveal'
                        ? relicInfo.accent
                        : openingMeta.accentColor
                    }
                    secondaryColor={
                      openPhase === 'reveal'
                        ? relicInfo.secondary
                        : openingMeta.secondaryColor
                    }
                    relicShape={relicInfo.shape}
                  />
                  {openPhase === 'burst' && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-2xl bodega-burst-flash"
                      style={{
                        background: `radial-gradient(circle at 50% 50%, #FFFFFFCC, ${openingMeta.accentColor}88, transparent 72%)`,
                      }}
                    />
                  )}
                </div>

                {/* Phase Progress Message before Reveal */}
                {openPhase !== 'reveal' && (
                  <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 text-center">
                    <div className="text-xs font-black text-[#F1F5F9]">
                      {openPhase === 'focus' &&
                        `Preparando ${openingMeta.name} (${openingChest.origin})...`}
                      {openPhase === 'shake' &&
                        '¡El sello del cofre vibra con energía creciente!'}
                      {openPhase === 'burst' &&
                        '✨ ¡Liberando recompensas del tesoro!'}
                    </div>
                  </div>
                )}

                {/* Phase 4 Full Reward Summary */}
                {openPhase === 'reveal' && openResult && (
                  <div className="space-y-3">
                    {unlockedWarriorId && (
                      <button
                        type="button"
                        onClick={() => setShowWarriorSpotlight(true)}
                        className="w-full rounded-xl border border-[#FACC15]/60 bg-[#FACC15]/12 px-3 py-2 text-xs font-black text-[#FACC15] flex items-center justify-center gap-1.5"
                      >
                        <Sparkles className="w-4 h-4" />
                        Ver animación de Guerrero desbloqueado
                      </button>
                    )}

                    {/* Currencies Won */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {openResult.summary.coinsEarned > 0 && (
                        <span className="px-3 py-1 rounded-lg bg-[#07080B] border border-amber-400/50 text-xs font-black text-amber-300 tabular-nums">
                          🪙 +{openResult.summary.coinsEarned} monedas
                        </span>
                      )}
                      {openResult.summary.secondaryEarned > 0 && (
                        <span className="px-3 py-1 rounded-lg bg-[#07080B] border border-teal-400/50 text-xs font-black text-teal-300 tabular-nums">
                          {SECONDARY_CURRENCY_ICON} +{openResult.summary.secondaryEarned}{' '}
                          {SECONDARY_CURRENCY_NAME}
                        </span>
                      )}
                      {(openResult.summary.xpEarned || 0) > 0 && (
                        <span className="px-3 py-1 rounded-lg bg-[#07080B] border border-sky-400/50 text-xs font-black text-sky-300 tabular-nums">
                          ⚡ +{openResult.summary.xpEarned} XP
                        </span>
                      )}
                    </div>

                    {/* Items & Exclusive Rewards List */}
                    <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                      {[
                        ...(openResult.summary.exclusivePrize
                          ? [{ entry: openResult.summary.exclusivePrize, featured: true }]
                          : []),
                        ...openResult.summary.items.map((entry) => ({
                          entry,
                          featured: false,
                        })),
                      ].map(({ entry, featured }, idx) => {
                        const details = getRewardEntryDetails(entry);
                        const itemKey = `${entry.kind}:${entry.id}:${idx}`;
                        const wasEquipped = equippedInModalIds.has(
                          `${entry.kind}:${entry.id}`
                        );
                        return (
                          <div
                            key={itemKey}
                            className={`rounded-xl border p-2.5 flex items-center justify-between gap-2.5 ${
                              featured
                                ? 'bg-gradient-to-r from-[#171326] to-[#0B0F17]'
                                : 'bg-[#07080B]'
                            }`}
                            style={{ borderColor: `${details.rarityColor}55` }}
                          >
                            <div className="flex items-start gap-2.5 min-w-0">
                              <span className="text-xl shrink-0 leading-none mt-0.5">
                                {entry.icon}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-black text-[#F8FAFC] truncate">
                                    {entry.name}
                                    {(entry.quantity || 1) > 1
                                      ? ` ×${entry.quantity}`
                                      : ''}
                                  </span>
                                  {!entry.isDuplicateCompensation ? (
                                    <span className="px-1.5 py-0.5 rounded bg-[#22C55E]/20 border border-[#22C55E]/50 text-[9px] font-black text-[#4ADE80]">
                                      NUEVO
                                    </span>
                                  ) : (
                                    <span className="px-1.5 py-0.5 rounded bg-[#38BDF8]/15 border border-[#38BDF8]/40 text-[9px] font-black text-[#38BDF8]">
                                      {entry.kind === 'accessory' ? '★ MAESTRÍA' : 'REPETIDO'}
                                    </span>
                                  )}
                                </div>
                                <div
                                  className="text-[10px] font-extrabold mt-0.5"
                                  style={{ color: details.rarityColor }}
                                >
                                  {details.typeLabel} · {details.rarityLabel}
                                </div>
                                <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">
                                  {details.statsDesc}
                                </div>
                              </div>
                            </div>

                            {details.canQuickEquip && (
                              <button
                                type="button"
                                onClick={() => {
                                  const key = `${entry.kind}:${entry.id}`;
                                  if (entry.kind === 'character') {
                                    onEquipWarrior(entry.id);
                                  } else if (entry.kind === 'accessory') {
                                    onEquipAccessory(entry.id);
                                  } else if (entry.kind === 'mini_pet') {
                                    onEquipPet(entry.id);
                                  }
                                  setEquippedInModalIds((prev) => new Set([...prev, key]));
                                }}
                                disabled={wasEquipped}
                                className={`shrink-0 min-h-[32px] px-2.5 rounded-lg text-[11px] font-black inline-flex items-center gap-1 transition ${
                                  wasEquipped
                                    ? 'bg-[#22C55E]/20 border border-[#22C55E]/50 text-[#4ADE80]'
                                    : 'bg-[#101218] border border-[#FACC15]/60 text-[#FACC15] hover:bg-[#FACC15]/15'
                                }`}
                              >
                                {wasEquipped ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    Equipado
                                  </>
                                ) : (
                                  'Equipar'
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Footer Buttons: Continuar / Abrir otro / Equipar o Ver */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          const hadAccOrChar =
                            openResult.unlockedAccessoryIds.length > 0 ||
                            Boolean(openResult.unlockedWarriorId);
                          closeOpeningModal();
                          onNavigateTab(hadAccOrChar ? 'personaje' : 'tienda');
                        }}
                        className="min-h-[42px] px-3 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-black text-[#38BDF8] inline-flex items-center justify-center gap-1.5"
                      >
                        {openResult.unlockedAccessoryIds.length > 0 ||
                        openResult.unlockedWarriorId ? (
                          <>
                            <ShieldCheck className="w-4 h-4" />
                            Equipar / Ver
                          </>
                        ) : (
                          <>
                            <Store className="w-4 h-4" />
                            Ver Inventario
                          </>
                        )}
                      </button>

                      {chests.length > 0 && (
                        <button
                          type="button"
                          onClick={handleOpenAnother}
                          className="min-h-[42px] px-3 rounded-xl bg-gradient-to-br from-[#FACC15] to-[#D97706] text-[#030406] text-xs font-black inline-flex items-center justify-center gap-1.5"
                        >
                          <RotateCw className="w-4 h-4" />
                          Abrir otro ({chests.length})
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={closeOpeningModal}
                        className={`min-h-[42px] px-3 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                          chests.length === 0 ? 'sm:col-span-2' : ''
                        }`}
                      >
                        <Swords className="w-4 h-4" />
                        Continuar
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
