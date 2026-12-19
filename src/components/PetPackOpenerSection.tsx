import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Eye,
  Lock,
  PackageOpen,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { SECONDARY_CURRENCY_ICON } from '../data/accessoriesCatalog';
import {
  getEquippedPet,
  getFavoritePetIds,
  getMiniPetById,
  getOwnedPetIds,
  getPetDuplicateCount,
  getPetMasteryBonus,
  getPetTacticalRole,
  MINI_PETS_CATALOG,
  PET_PACK_DEFINITIONS,
  PET_TACTICAL_ROLE_META,
  PET_WAVE_2_IDS,
  type MiniPetDef,
  type PetFranchise,
  type PetPackDefinition,
  type PetPackId,
  type PetTacticalRole,
} from '../data/petsCatalog';
import type { UserProfile } from '../types/animefit';
import { Modal } from './Modal';
import { PetAvatar } from './PetAvatar';

export type PetPackOption = PetPackDefinition;
export const PET_PACK_OPTIONS: PetPackOption[] = PET_PACK_DEFINITIONS;

const INITIAL_VISIBLE_COUNT = 18;
const LOAD_MORE_STEP = 18;

const RARITY_COLOR_MAP: Record<string, string> = {
  Común: '#94A3B8',
  Rara: '#38BDF8',
  Épica: '#C084FC',
  Legendaria: '#FACC15',
  Mítica: '#FB7185',
};

// Shared precomputed catalog metadata index so filtering never recalculates roles/search strings.
const PRECOMPUTED_PET_INDEX = MINI_PETS_CATALOG.map((pet) => {
  const role = getPetTacticalRole(pet);
  const roleMeta = PET_TACTICAL_ROLE_META[role];
  const isWave2 = PET_WAVE_2_IDS.has(pet.id);
  const searchKey = `${pet.name} ${pet.title} ${pet.franchise} ${pet.rarity} ${pet.abilityLabel} ${roleMeta.label}`.toLowerCase();
  return {
    pet,
    role,
    roleMeta,
    isWave2,
    searchKey,
  };
});

export interface PetPackOpenResult {
  ok: boolean;
  error?: string;
  pet?: MiniPetDef;
  isDuplicate?: boolean;
  refundCoins?: number;
  refundSecondary?: number;
  shardsEarned?: number;
  masteryLevel?: number;
  maxedOut?: boolean;
}

interface PetPackOpenerSectionProps {
  user: UserProfile;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackId) => PetPackOpenResult | null | void;
  showCollectionGrid?: boolean;
  title?: string;
  subtitle?: string;
}

export function PetPackOpenerSection({
  user,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  showCollectionGrid = true,
  title = 'Mascotas y Sobres de Compañeros',
  subtitle = 'Abre sobres para coleccionar las 100 mascotas Chibi 3D, subirlas de vínculo y equiparlas en Salas y Torre.',
}: PetPackOpenerSectionProps) {
  const [franchiseFilter, setFranchiseFilter] = useState<'all' | PetFranchise>(
    'all'
  );
  const [roleFilter, setRoleFilter] = useState<'all' | PetTacticalRole>('all');
  const [ownershipFilter, setOwnershipFilter] = useState<
    'all' | 'owned' | 'favorites' | 'new_wave'
  >('all');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [expandedPackId, setExpandedPackId] = useState<PetPackId | null>(null);
  const [lastRoll, setLastRoll] = useState<PetPackOpenResult | null>(null);
  const [detailPet, setDetailPet] = useState<MiniPetDef | null>(null);
  const [isPending, startTransition] = useTransition();
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      startTransition(() => {
        setDebouncedQuery(searchInput.trim().toLowerCase());
        setVisibleCount(INITIAL_VISIBLE_COUNT);
      });
    }, 150);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  const coins = Math.max(0, Math.floor(Number(user.coins || 0)));
  const berries = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const shards = Math.max(0, Math.floor(Number(user.petShards || 0)));
  const ownedIds = useMemo(() => getOwnedPetIds(user), [user]);
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);
  const favoriteIds = useMemo(() => getFavoritePetIds(user), [user]);
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const equippedPet = useMemo(() => getEquippedPet(user), [user]);

  const applyFranchise = useCallback((fr: 'all' | PetFranchise) => {
    startTransition(() => {
      setFranchiseFilter(fr);
      setVisibleCount(INITIAL_VISIBLE_COUNT);
    });
  }, []);

  const applyOwnership = useCallback(
    (own: 'all' | 'owned' | 'favorites' | 'new_wave') => {
      startTransition(() => {
        setOwnershipFilter(own);
        setVisibleCount(INITIAL_VISIBLE_COUNT);
      });
    },
    []
  );

  const applyRole = useCallback((role: 'all' | PetTacticalRole) => {
    startTransition(() => {
      setRoleFilter(role);
      setVisibleCount(INITIAL_VISIBLE_COUNT);
    });
  }, []);

  const filteredEntries = useMemo(() => {
    const list = PRECOMPUTED_PET_INDEX.filter((entry) => {
      const { pet, role, isWave2, searchKey } = entry;
      if (franchiseFilter !== 'all' && pet.franchise !== franchiseFilter) {
        return false;
      }
      if (roleFilter !== 'all' && role !== roleFilter) {
        return false;
      }
      if (ownershipFilter === 'owned' && !ownedSet.has(pet.id)) {
        return false;
      }
      if (ownershipFilter === 'favorites' && !favoriteSet.has(pet.id)) {
        return false;
      }
      if (ownershipFilter === 'new_wave' && !isWave2) {
        return false;
      }
      if (debouncedQuery && !searchKey.includes(debouncedQuery)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const aFav = favoriteSet.has(a.pet.id) ? 1 : 0;
      const bFav = favoriteSet.has(b.pet.id) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      const aOwn = ownedSet.has(a.pet.id) ? 1 : 0;
      const bOwn = ownedSet.has(b.pet.id) ? 1 : 0;
      if (aOwn !== bOwn) return bOwn - aOwn;
      return 0;
    });
  }, [
    franchiseFilter,
    roleFilter,
    ownershipFilter,
    debouncedQuery,
    ownedSet,
    favoriteSet,
  ]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleCount),
    [filteredEntries, visibleCount]
  );

  const hasMore = visibleCount < filteredEntries.length;

  useEffect(() => {
    if (!hasMore || !showCollectionGrid) return;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(prev + LOAD_MORE_STEP, filteredEntries.length)
          );
        }
      },
      { rootMargin: '220px 0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, showCollectionGrid, filteredEntries.length]);

  const handleOpenPack = useCallback(
    (packId: PetPackId) => {
      if (!onOpenPetPack) return;
      const res = onOpenPetPack(packId);
      if (res && typeof res === 'object') {
        setLastRoll(res);
      }
    },
    [onOpenPetPack]
  );

  const detailMeta = useMemo(() => {
    if (!detailPet) return null;
    const role = getPetTacticalRole(detailPet);
    const roleMeta = PET_TACTICAL_ROLE_META[role];
    const isOwned = ownedSet.has(detailPet.id);
    const isFav = favoriteSet.has(detailPet.id);
    const isEq = user.equippedPetId === detailPet.id;
    const isWave2 = PET_WAVE_2_IDS.has(detailPet.id);
    const dupCount = getPetDuplicateCount(user, detailPet.id);
    const mastery = getPetMasteryBonus(dupCount);
    const rarityColor = RARITY_COLOR_MAP[detailPet.rarity] || '#94A3B8';
    return {
      roleMeta,
      isOwned,
      isFav,
      isEq,
      isWave2,
      dupCount,
      mastery,
      rarityColor,
    };
  }, [detailPet, ownedSet, favoriteSet, user]);

  return (
    <div className="space-y-4">
      {/* Header + Equipped Pet Showcase */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-black text-[#F1F5F9]">{title}</h3>
          <p className="text-xs text-[#94A3B8] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0 tabular-nums">
          <span className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-[#1B2230] text-xs font-black text-[#CBD5E1]">
            {ownedIds.length}/{MINI_PETS_CATALOG.length} mascotas
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-[#E62129]/45 text-xs font-black text-rose-200">
            ✨ {shards.toLocaleString('es-ES')} frag.
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-purple-500/40 text-xs font-black text-purple-300 inline-flex items-center gap-1">
            {SECONDARY_CURRENCY_ICON} {berries.toLocaleString('es-ES')}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-[#07090F] border border-[#FACC15]/40 text-xs font-black text-[#FACC15] inline-flex items-center gap-1">
            <Coins className="w-3.5 h-3.5" />
            {coins.toLocaleString('es-ES')}
          </span>
        </div>
      </div>

      {/* Currently Equipped Companion */}
      <div className="af-forge-surface rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {equippedPet ? (
          <>
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-16 h-16 rounded-2xl border bg-[#030508] flex items-center justify-center shrink-0"
                style={{ borderColor: `${equippedPet.accentColor}77` }}
              >
                <PetAvatar pet={equippedPet} size="md" force3DOnly />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-300">
                    EQUIPADA
                  </span>
                  <span className="text-[#CBD5E1]">{equippedPet.franchise}</span>
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#0F1624] border border-white/10"
                    style={{
                      color:
                        PET_TACTICAL_ROLE_META[getPetTacticalRole(equippedPet)].color,
                    }}
                  >
                    {PET_TACTICAL_ROLE_META[getPetTacticalRole(equippedPet)].label}
                  </span>
                  {getPetDuplicateCount(user, equippedPet.id) > 0 && (
                    <span className="text-amber-300 tabular-nums">
                      Nv.{getPetMasteryBonus(getPetDuplicateCount(user, equippedPet.id)).level}
                    </span>
                  )}
                </div>
                <div className="text-sm font-black text-white truncate mt-0.5">
                  {equippedPet.name}{' '}
                  <span className="text-xs font-bold text-[#94A3B8]">
                    · {equippedPet.title}
                  </span>
                </div>
                <div className="text-[11px] text-[#94A3B8] truncate tabular-nums">
                  {equippedPet.abilityLabel} · CD {equippedPet.cooldownSec}s
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDetailPet(equippedPet)}
                className="min-h-[40px] px-3 rounded-xl af-energy-btn text-xs font-bold text-slate-200 inline-flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Detalle</span>
              </button>
              {onEquipPet && (
                <button
                  type="button"
                  onClick={() => onEquipPet(null)}
                  className="min-h-[40px] px-3 rounded-xl bg-[#10141E] border border-[#1E2636] text-xs font-bold text-slate-300"
                >
                  Guardar
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between gap-2 w-full">
            <div className="text-xs text-[#94A3B8]">
              No tienes ninguna mascota equipada actualmente. Abre un sobre o selecciona una de tu colección.
            </div>
            {ownedIds.length > 0 && onEquipPet && (
              <button
                type="button"
                onClick={() => onEquipPet(ownedIds[0])}
                className="af-crimson-btn min-h-[40px] px-3.5 rounded-xl text-white text-xs font-black shrink-0"
              >
                Equipar 1.ª
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pack Openers */}
      {onOpenPetPack && (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-[#F1F5F9] flex items-center gap-1.5">
              <PackageOpen className="w-3.5 h-3.5 text-[#F97316]" />
              Sobres de Mascotas (Pools y Probabilidades)
            </span>
            <span className="text-[10.5px] text-[#94A3B8]">
              Las 50 mascotas nuevas están repartidas en los 5 sobres
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {PET_PACK_OPTIONS.map((pack) => {
              const useBerries =
                (pack.costSecondary || 0) > 0 && pack.costCoins <= 0;
              const canAfford = useBerries
                ? berries >= (pack.costSecondary || 0)
                : coins >= pack.costCoins;
              const isExpanded = expandedPackId === pack.id;
              const eligiblePets = isExpanded
                ? pack.eligiblePetIds
                    .map((id) => getMiniPetById(id))
                    .filter((p): p is MiniPetDef => Boolean(p))
                : [];

              return (
                <div
                  key={pack.id}
                  className="af-forge-surface rounded-2xl p-3.5 flex flex-col justify-between gap-2.5"
                  style={{ borderColor: `${pack.accentColor}52` }}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div
                          className="text-sm font-black flex items-center gap-1.5"
                          style={{ color: pack.accentColor }}
                        >
                          <span>{pack.title}</span>
                        </div>
                        <p className="text-[11px] text-[#94A3B8] leading-snug mt-0.5">
                          {pack.subtitle}
                        </p>
                      </div>
                      <span
                        className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md border shrink-0"
                        style={{
                          backgroundColor: `${pack.accentColor}1A`,
                          borderColor: `${pack.accentColor}66`,
                          color: pack.accentColor,
                        }}
                      >
                        {pack.badgeText}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#05070C] border border-[#171E2E] px-2.5 py-2 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-black text-slate-200">
                        <span>{pack.poolSummary}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPackId(isExpanded ? null : pack.id)
                          }
                          className="inline-flex items-center gap-0.5 text-amber-300 px-1.5 py-0.5 rounded-md"
                        >
                          <Eye className="w-3 h-3" />
                          <span>{isExpanded ? 'Ocultar' : 'Ver pool'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5 text-[9.5px] font-bold text-[#94A3B8] tabular-nums">
                        {pack.rarityOdds.map((o) => (
                          <span
                            key={o.rarity}
                            className="px-1.5 py-0.5 rounded bg-[#0B101B] border border-white/5"
                          >
                            {o.label}: {o.pct}%
                          </span>
                        ))}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="rounded-xl bg-[#04060A] border border-[#1B2336] p-2 space-y-1.5">
                        <div className="text-[10px] font-black uppercase tracking-wider text-slate-300 flex items-center justify-between">
                          <span>Mascotas incluidas ({eligiblePets.length})</span>
                          {pack.includesNewWave && (
                            <span className="text-[#F97316] tabular-nums">
                              {pack.newWaveChancePct}% Nuevas
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          {eligiblePets.map((ep) => {
                            const owned = ownedSet.has(ep.id);
                            const isNew = PET_WAVE_2_IDS.has(ep.id);
                            const rMeta = PET_TACTICAL_ROLE_META[getPetTacticalRole(ep)];
                            return (
                              <button
                                key={ep.id}
                                type="button"
                                onClick={() => setDetailPet(ep)}
                                className="flex items-center justify-between gap-1 rounded-lg bg-[#0A0E18] border border-white/5 px-1.5 py-1 text-[10px] text-left"
                              >
                                <span className="truncate font-bold text-slate-200">
                                  {isNew ? '★ ' : ''}
                                  {ep.name}
                                </span>
                                <span
                                  className="shrink-0 font-black uppercase text-[9px]"
                                  style={{ color: owned ? '#34D399' : rMeta.color }}
                                >
                                  {owned ? '✓' : ep.rarity.slice(0, 3)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleOpenPack(pack.id)}
                    className={`min-h-[44px] w-full rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                      canAfford
                        ? 'af-crimson-btn af-cta-sheen text-white'
                        : 'bg-[#10141D] border border-[#1B2230] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span className="tabular-nums">
                      {useBerries
                        ? `Abrir Sobre · ${SECONDARY_CURRENCY_ICON} ${pack.costSecondary}`
                        : `Abrir Sobre · 🪙 ${pack.costCoins}`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {lastRoll && lastRoll.ok && lastRoll.pet && (
            <div
              className="af-modal-enter rounded-2xl border p-3.5 bg-[#0A0F18] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                borderColor: `${lastRoll.pet.accentColor}99`,
                boxShadow: `0 0 20px ${lastRoll.pet.accentColor}22`,
              }}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-16 h-16 rounded-2xl bg-[#04060A] border border-[#1E2636] flex items-center justify-center shrink-0">
                  <PetAvatar pet={lastRoll.pet} size="md" force3DOnly />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase tracking-wider">
                    <span
                      className={
                        lastRoll.isDuplicate ? 'text-amber-300' : 'text-emerald-300'
                      }
                    >
                      {lastRoll.isDuplicate
                        ? lastRoll.maxedOut
                          ? `♻️ Máx Nv.5 · +${lastRoll.shardsEarned || 0} ✨ y ${(lastRoll.refundSecondary || 0) > 0 ? `+${lastRoll.refundSecondary} ${SECONDARY_CURRENCY_ICON}` : `+${lastRoll.refundCoins || 0} 🪙`}`
                          : `♻️ Mejora Nv.${lastRoll.masteryLevel || 2} · +${lastRoll.shardsEarned || 0} ✨ y ${(lastRoll.refundSecondary || 0) > 0 ? `+${lastRoll.refundSecondary} ${SECONDARY_CURRENCY_ICON}` : `+${lastRoll.refundCoins || 0} 🪙`}`
                        : '✨ ¡Nueva mascota desbloqueada!'}
                    </span>
                    {PET_WAVE_2_IDS.has(lastRoll.pet.id) && (
                      <span className="px-1.5 py-0.5 rounded bg-[#E62129]/20 border border-[#E62129]/60 text-[#FCA5A5]">
                        NUEVA
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-black text-white truncate mt-0.5">
                    {lastRoll.pet.name} ({lastRoll.pet.franchise} · {lastRoll.pet.rarity})
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate">
                    {lastRoll.pet.abilityLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailPet(lastRoll.pet!)}
                  className="min-h-[40px] px-3 rounded-xl af-energy-btn text-xs font-bold text-slate-200"
                >
                  Ver
                </button>
                {onToggleFavoritePet && (
                  <button
                    type="button"
                    onClick={() => onToggleFavoritePet(lastRoll.pet!.id)}
                    className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center ${
                      favoriteSet.has(lastRoll.pet.id)
                        ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                        : 'bg-[#10141E] border-[#1E2636] text-slate-300'
                    }`}
                    aria-label="Favorita"
                  >
                    <Star
                      className="w-3.5 h-3.5"
                      fill={
                        favoriteSet.has(lastRoll.pet.id) ? 'currentColor' : 'none'
                      }
                    />
                  </button>
                )}
                {onEquipPet && (
                  <button
                    type="button"
                    onClick={() => onEquipPet(lastRoll.pet!.id)}
                    className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black shrink-0"
                  >
                    {user.equippedPetId === lastRoll.pet.id
                      ? 'Equipada ✓'
                      : 'Equipar'}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Windowed Collection Gallery (Zero Nested Scroll Traps) */}
      {showCollectionGrid && (
        <div className="space-y-3 pt-1">
          {/* Lightweight debounced search bar */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Buscar mascota, anime, rol o habilidad..."
                aria-label="Buscar mascota"
                className="af-input w-full min-h-[42px] rounded-xl pl-9 pr-9 text-xs text-[#F1F5F9] placeholder:text-[#64748B]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[28px] min-w-[28px] rounded-lg inline-flex items-center justify-center text-[#94A3B8]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-[11px] font-bold text-[#94A3B8] tabular-nums shrink-0">
              Mostrando {visibleEntries.length} de {filteredEntries.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'Pokémon', 'Digimon', 'Bakugan'] as const).map((fr) => (
                <button
                  key={fr}
                  type="button"
                  data-active={franchiseFilter === fr ? 'true' : 'false'}
                  onClick={() => applyFranchise(fr)}
                  className="af-tab-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold"
                >
                  <span>{fr === 'all' ? 'Todas' : fr}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 tabular-nums">
              {(
                [
                  { id: 'all', label: `Catálogo (${MINI_PETS_CATALOG.length})` },
                  { id: 'new_wave', label: '50 Nuevas' },
                  { id: 'owned', label: `Mías (${ownedIds.length})` },
                  { id: 'favorites', label: `★ Fav (${favoriteIds.length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  data-active={ownershipFilter === f.id ? 'true' : 'false'}
                  onClick={() => applyOwnership(f.id)}
                  className="af-tab-btn min-h-[34px] px-2.5 rounded-lg text-[11px] font-extrabold"
                >
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Quick Role Filters */}
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: 'Todos los roles', color: '#CBD5E1' },
                {
                  id: 'hostigamiento',
                  label: '⚡ Hostigamiento',
                  color: PET_TACTICAL_ROLE_META.hostigamiento.color,
                },
                {
                  id: 'apoyo',
                  label: '🛡️ Apoyo',
                  color: PET_TACTICAL_ROLE_META.apoyo.color,
                },
                {
                  id: 'control',
                  label: '💥 Control',
                  color: PET_TACTICAL_ROLE_META.control.color,
                },
              ] as const
            ).map((rf) => {
              const active = roleFilter === rf.id;
              return (
                <button
                  key={rf.id}
                  type="button"
                  onClick={() => applyRole(rf.id)}
                  className="min-h-[32px] px-2.5 rounded-lg border text-[10.5px] font-black"
                  style={{
                    borderColor: active ? rf.color : 'rgba(72, 86, 118, 0.45)',
                    backgroundColor: active ? `${rf.color}22` : '#080B12',
                    color: active ? rf.color : '#94A3B8',
                  }}
                >
                  {rf.label}
                </button>
              );
            })}
          </div>

          {isPending ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {Array.from({ length: 6 }, (_, i) => (
                <div
                  key={i}
                  className="af-skeleton h-[86px] rounded-xl border border-[#1B2230]"
                />
              ))}
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="rounded-xl border border-[#1B2230] bg-[#07090F] p-4 text-center text-xs text-[#94A3B8]">
              No hay mascotas que coincidan con este filtro o búsqueda.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {visibleEntries.map(({ pet, roleMeta, isWave2 }) => {
                  const isOwned = ownedSet.has(pet.id);
                  const isFav = favoriteSet.has(pet.id);
                  const isEq = user.equippedPetId === pet.id;
                  const dupCount = getPetDuplicateCount(user, pet.id);
                  const mastery = getPetMasteryBonus(dupCount);
                  const rarityColor = RARITY_COLOR_MAP[pet.rarity] || '#94A3B8';

                  return (
                    <div
                      key={pet.id}
                      data-equipped={isEq ? 'true' : 'false'}
                      className={`af-pet-card rounded-xl border p-2.5 flex items-center gap-2.5 ${
                        isEq
                          ? 'border-[#F97316]'
                          : isOwned
                          ? 'border-[#253046]'
                          : 'border-[#161C29] opacity-85'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDetailPet(pet)}
                        aria-label={`Ver detalle de ${pet.name}`}
                        className="w-12 h-12 rounded-xl bg-[#030407] border border-[#1B2230] flex items-center justify-center shrink-0 p-0"
                      >
                        <PetAvatar pet={pet} size="sm" force3DOnly />
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => setDetailPet(pet)}
                            className="text-xs font-black text-white truncate text-left p-0 border-0 bg-transparent shadow-none"
                          >
                            {pet.name}
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            {isEq && (
                              <span className="px-1 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[8.5px] font-black leading-none">
                                EQ
                              </span>
                            )}
                            {isFav && (
                              <span className="px-1 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[8.5px] font-black leading-none">
                                FAV
                              </span>
                            )}
                            {isWave2 && (
                              <span className="px-1 py-0.5 rounded bg-[#E62129]/25 text-[#FCA5A5] text-[8.5px] font-black leading-none">
                                NUEVA
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 mt-0.5 text-[10px] truncate">
                          <span
                            className="font-black uppercase"
                            style={{ color: rarityColor }}
                          >
                            {pet.rarity}
                          </span>
                          <span className="text-[#475569]">·</span>
                          <span className="text-[#94A3B8] truncate">
                            {pet.franchise}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-1.5">
                          <span
                            className="text-[10px] font-extrabold truncate tabular-nums"
                            style={{ color: roleMeta.color }}
                          >
                            {roleMeta.label} · CD {pet.cooldownSec}s
                            {isOwned && dupCount > 0 ? ` · Nv.${mastery.level}` : ''}
                          </span>

                          {isOwned && onEquipPet ? (
                            <button
                              type="button"
                              onClick={() => onEquipPet(pet.id)}
                              className={`min-h-[30px] px-2.5 rounded-lg text-[10px] font-black inline-flex items-center gap-1 shrink-0 ${
                                isEq
                                  ? 'af-crimson-btn text-white'
                                  : 'af-energy-btn text-slate-200'
                              }`}
                            >
                              {isEq ? (
                                <>
                                  <Check className="w-3 h-3" /> Equipada
                                </>
                              ) : (
                                'Equipar'
                              )}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDetailPet(pet)}
                              className="min-h-[30px] px-2 rounded-lg bg-[#0A0E17] border border-[#1E2636] text-[10px] font-bold text-slate-400 inline-flex items-center gap-1 shrink-0"
                            >
                              <Lock className="w-3 h-3" /> Ver
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <div ref={loadMoreRef} className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) =>
                        Math.min(prev + LOAD_MORE_STEP, filteredEntries.length)
                      )
                    }
                    className="af-gold-btn min-h-[42px] px-5 rounded-xl text-xs font-black tabular-nums"
                  >
                    <span>
                      Mostrar más ({filteredEntries.length - visibleEntries.length} restantes)
                    </span>
                  </button>
                </div>
              )}
            </>
          )}

          <div className="text-[10px] text-[#64748B]">
            Toca cualquier mascota para ver su habilidad completa, evolución de vínculo y progreso.
          </div>
        </div>
      )}

      {/* Rich Detail Modal (keeps list cards clean & fast) */}
      <Modal
        open={detailPet !== null && detailMeta !== null}
        title={detailPet ? `${detailPet.name} · ${detailPet.franchise}` : 'Mascota'}
        onClose={() => setDetailPet(null)}
        maxWidthClass="max-w-lg"
      >
        {detailPet && detailMeta && (
          <div className="space-y-4">
            <div className="af-forge-surface rounded-2xl p-4 flex items-center gap-4">
              <div
                className="w-20 h-20 rounded-2xl border bg-[#04060A] flex items-center justify-center shrink-0"
                style={{ borderColor: `${detailPet.accentColor}77` }}
              >
                <PetAvatar pet={detailPet} size="lg" force3DOnly />
              </div>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-black uppercase">
                  {detailMeta.isEq && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                      EQUIPADA
                    </span>
                  )}
                  {detailMeta.isFav && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40">
                      FAV
                    </span>
                  )}
                  {detailMeta.isWave2 && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E62129]/25 text-[#FCA5A5] border border-[#E62129]/50">
                      NUEVA
                    </span>
                  )}
                  <span
                    className="px-1.5 py-0.5 rounded bg-[#0A0F1A] border border-white/10"
                    style={{ color: detailMeta.rarityColor }}
                  >
                    {detailPet.rarity}
                  </span>
                </div>
                <div className="text-lg font-black text-white leading-tight">
                  {detailPet.name}
                </div>
                <div className="text-xs text-[#94A3B8]">{detailPet.title}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
              <div className="rounded-xl bg-[#07090F] border border-[#1E2636] p-3">
                <div className="text-[10px] font-bold uppercase text-[#64748B]">
                  Rol táctico
                </div>
                <div
                  className="font-black mt-0.5"
                  style={{ color: detailMeta.roleMeta.color }}
                >
                  {detailMeta.roleMeta.label}
                </div>
              </div>
              <div className="rounded-xl bg-[#07090F] border border-[#1E2636] p-3">
                <div className="text-[10px] font-bold uppercase text-[#64748B]">
                  Recarga (CD)
                </div>
                <div className="font-black text-[#F1F5F9] mt-0.5">
                  {detailPet.cooldownSec}s
                </div>
              </div>
              <div className="col-span-2 rounded-xl bg-[#07090F] border border-[#1E2636] p-3 space-y-1">
                <div className="text-[10px] font-bold uppercase text-[#64748B]">
                  Habilidad en Salas y Torre
                </div>
                <div className="font-bold text-teal-300">
                  {detailPet.abilityLabel}
                </div>
              </div>
              <div className="col-span-2 rounded-xl bg-[#07090F] border border-[#1E2636] p-3 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-[#64748B]">
                  <span>Vínculo y maestría</span>
                  <span className="text-amber-300">
                    Nv.{detailMeta.mastery.level} / 5
                  </span>
                </div>
                <div className="text-[#CBD5E1] text-[11.5px]">
                  {detailMeta.mastery.powerBonusPct > 0
                    ? `+${detailMeta.mastery.powerBonusPct}% poder · -${detailMeta.mastery.cooldownReductionPct}% CD (${detailMeta.dupCount} duplicadas)`
                    : 'Abre sobres repetidos para subir el vínculo hasta Nv.5 y potenciar su habilidad.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              {detailMeta.isOwned && onToggleFavoritePet && (
                <button
                  type="button"
                  onClick={() => onToggleFavoritePet(detailPet.id)}
                  className={`min-h-[44px] px-4 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 ${
                    detailMeta.isFav
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'af-energy-btn text-slate-200'
                  }`}
                >
                  <Star
                    className="w-4 h-4"
                    fill={detailMeta.isFav ? 'currentColor' : 'none'}
                  />
                  <span>{detailMeta.isFav ? 'Favorita' : 'Marcar Fav'}</span>
                </button>
              )}
              {detailMeta.isOwned && onEquipPet ? (
                <button
                  type="button"
                  onClick={() => {
                    onEquipPet(detailMeta.isEq ? null : detailPet.id);
                    setDetailPet(null);
                  }}
                  className={`flex-1 min-h-[44px] px-4 rounded-xl text-xs font-black ${
                    detailMeta.isEq
                      ? 'af-energy-btn text-slate-200'
                      : 'af-crimson-btn af-cta-sheen text-white'
                  }`}
                >
                  {detailMeta.isEq ? 'Guardar mascota' : 'Equipar mascota'}
                </button>
              ) : (
                <div className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0B0F18] border border-[#1E2636] text-xs font-bold text-[#94A3B8] flex items-center justify-center gap-1.5">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Se obtiene abriendo sobres</span>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
