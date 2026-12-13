import { useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Eye,
  Lock,
  PackageOpen,
  Sparkles,
  Star,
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
import { PetAvatar } from './PetAvatar';

export type PetPackOption = PetPackDefinition;
export const PET_PACK_OPTIONS: PetPackOption[] = PET_PACK_DEFINITIONS;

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
  const [expandedPackId, setExpandedPackId] = useState<PetPackId | null>(null);
  const [lastRoll, setLastRoll] = useState<PetPackOpenResult | null>(null);

  const coins = Math.max(0, Math.floor(Number(user.coins || 0)));
  const berries = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const shards = Math.max(0, Math.floor(Number(user.petShards || 0)));
  const ownedIds = useMemo(() => getOwnedPetIds(user), [user]);
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);
  const favoriteIds = useMemo(() => getFavoritePetIds(user), [user]);
  const favoriteSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const equippedPet = useMemo(() => getEquippedPet(user), [user]);

  const filteredPets = useMemo(() => {
    const list = MINI_PETS_CATALOG.filter((p) => {
      if (franchiseFilter !== 'all' && p.franchise !== franchiseFilter) {
        return false;
      }
      if (roleFilter !== 'all' && getPetTacticalRole(p) !== roleFilter) {
        return false;
      }
      if (ownershipFilter === 'owned' && !ownedSet.has(p.id)) {
        return false;
      }
      if (ownershipFilter === 'favorites' && !favoriteSet.has(p.id)) {
        return false;
      }
      if (ownershipFilter === 'new_wave' && !PET_WAVE_2_IDS.has(p.id)) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      const aFav = favoriteSet.has(a.id) ? 1 : 0;
      const bFav = favoriteSet.has(b.id) ? 1 : 0;
      if (aFav !== bFav) return bFav - aFav;
      const aOwn = ownedSet.has(a.id) ? 1 : 0;
      const bOwn = ownedSet.has(b.id) ? 1 : 0;
      if (aOwn !== bOwn) return bOwn - aOwn;
      return 0;
    });
  }, [franchiseFilter, roleFilter, ownershipFilter, ownedSet, favoriteSet]);

  const handleOpenPack = (packId: PetPackId) => {
    if (!onOpenPetPack) return;
    const res = onOpenPetPack(packId);
    if (res && typeof res === 'object') {
      setLastRoll(res);
    }
  };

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
      <div className="rounded-2xl border border-[#1E2636] bg-[#070A10] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
                  <span className="text-emerald-300">
                    ✓ Equipada · {equippedPet.franchise}
                  </span>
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
                    <span className="text-amber-300">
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
                <div className="text-[11px] text-[#94A3B8] truncate">
                  {equippedPet.abilityLabel} · CD {equippedPet.cooldownSec}s
                  {(() => {
                    const m = getPetMasteryBonus(
                      getPetDuplicateCount(user, equippedPet.id)
                    );
                    return m.powerBonusPct > 0
                      ? ` · Vínculo +${m.powerBonusPct}% poder / -${m.cooldownReductionPct}% CD`
                      : '';
                  })()}
                </div>
              </div>
            </div>
            {onEquipPet && (
              <button
                type="button"
                onClick={() => onEquipPet(null)}
                className="min-h-[36px] px-3 rounded-xl bg-[#10141E] border border-[#1E2636] hover:border-[#E62129]/60 text-xs font-bold text-slate-300 shrink-0"
              >
                Guardar mascota
              </button>
            )}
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
                className="min-h-[34px] px-3 rounded-xl bg-[#E62129] text-white text-xs font-black shrink-0"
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
              <PackageOpen className="w-3.5 h-3.5 text-[#E62129]" />
              Sobres de Mascotas (Pools y Probabilidades Explícitas)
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
              const eligiblePets = pack.eligiblePetIds
                .map((id) => getMiniPetById(id))
                .filter((p): p is MiniPetDef => Boolean(p));

              return (
                <div
                  key={pack.id}
                  className="rounded-2xl border bg-[#080B12] p-3.5 flex flex-col justify-between gap-2.5 transition-colors hover:border-slate-600"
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

                    {/* Explicit pool + probability line */}
                    <div className="rounded-xl bg-[#05070C] border border-[#171E2E] px-2.5 py-2 space-y-1">
                      <div className="flex items-center justify-between gap-1 text-[10px] font-black text-slate-200">
                        <span>{pack.poolSummary}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedPackId(isExpanded ? null : pack.id)
                          }
                          className="inline-flex items-center gap-0.5 text-amber-300 hover:text-amber-200"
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
                            <span className="text-[#E62129]">
                              {pack.newWaveChancePct}% Nuevas
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-1">
                          {eligiblePets.map((ep) => {
                            const owned = ownedSet.has(ep.id);
                            const isNew = PET_WAVE_2_IDS.has(ep.id);
                            const rMeta = PET_TACTICAL_ROLE_META[getPetTacticalRole(ep)];
                            return (
                              <div
                                key={ep.id}
                                className="flex items-center justify-between gap-1 rounded-lg bg-[#0A0E18] border border-white/5 px-1.5 py-1 text-[10px]"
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
                              </div>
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
                    className={`min-h-[40px] w-full rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 transition ${
                      canAfford
                        ? 'bg-[#E62129] hover:bg-[#ef2c34] text-white shadow-[0_0_14px_rgba(230,33,41,0.28)]'
                        : 'bg-[#10141D] border border-[#1B2230] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {useBerries
                        ? `Abrir Sobre · ${SECONDARY_CURRENCY_ICON} ${pack.costSecondary}`
                        : `Abrir Sobre · 🪙 ${pack.costCoins}`}
                    </span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Crisp Reveal Banner for Opened Pet */}
          {lastRoll && lastRoll.ok && lastRoll.pet && (
            <div
              className="rounded-2xl border p-3.5 bg-[#0A0F18] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                borderColor: `${lastRoll.pet.accentColor}99`,
                boxShadow: `0 0 22px ${lastRoll.pet.accentColor}22`,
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
                          ? `♻️ Repetida (Nv.5 Máx) · +${lastRoll.shardsEarned || 0} ✨ y ${(lastRoll.refundSecondary || 0) > 0 ? `+${lastRoll.refundSecondary} ${SECONDARY_CURRENCY_ICON}` : `+${lastRoll.refundCoins || 0} 🪙`}`
                          : `♻️ Repetida · Mejora Nv.${lastRoll.masteryLevel || 2} · +${lastRoll.shardsEarned || 0} ✨ y ${(lastRoll.refundSecondary || 0) > 0 ? `+${lastRoll.refundSecondary} ${SECONDARY_CURRENCY_ICON}` : `+${lastRoll.refundCoins || 0} 🪙`}`
                        : '✨ ¡Nueva mascota Chibi 3D desbloqueada!'}
                    </span>
                    {PET_WAVE_2_IDS.has(lastRoll.pet.id) && (
                      <span className="px-1.5 py-0.5 rounded bg-[#E62129]/20 border border-[#E62129]/60 text-[#FCA5A5]">
                        NUEVA WAVE
                      </span>
                    )}
                  </div>
                  <div className="text-sm font-black text-white truncate mt-0.5">
                    {lastRoll.pet.name} ({lastRoll.pet.franchise} · {lastRoll.pet.rarity})
                  </div>
                  <div className="text-[11px] text-[#94A3B8] truncate">
                    Rol{' '}
                    <span
                      className="font-black"
                      style={{
                        color:
                          PET_TACTICAL_ROLE_META[getPetTacticalRole(lastRoll.pet)]
                            .color,
                      }}
                    >
                      {
                        PET_TACTICAL_ROLE_META[getPetTacticalRole(lastRoll.pet)]
                          .label
                      }
                    </span>{' '}
                    · {lastRoll.pet.abilityLabel}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {onToggleFavoritePet && (
                  <button
                    type="button"
                    onClick={() => onToggleFavoritePet(lastRoll.pet!.id)}
                    className={`min-h-[36px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center gap-1 ${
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
                    className="min-h-[36px] px-3 rounded-xl bg-emerald-500 text-slate-950 text-xs font-black shrink-0"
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

      {/* Collection Gallery with Role Filters & Favorites */}
      {showCollectionGrid && (
        <div className="space-y-2.5 pt-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'Pokémon', 'Digimon', 'Bakugan'] as const).map((fr) => (
                <button
                  key={fr}
                  type="button"
                  onClick={() => setFranchiseFilter(fr)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-extrabold transition ${
                    franchiseFilter === fr
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#080B12] border-[#1B2230] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {fr === 'all' ? 'Todas' : fr}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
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
                  onClick={() => setOwnershipFilter(f.id)}
                  className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-extrabold transition ${
                    ownershipFilter === f.id
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#080B12] border-[#1B2230] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {f.label}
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
                  onClick={() => setRoleFilter(rf.id)}
                  className="min-h-[30px] px-2.5 rounded-lg border text-[10.5px] font-black transition"
                  style={{
                    borderColor: active ? rf.color : '#1B2230',
                    backgroundColor: active ? `${rf.color}22` : '#07090F',
                    color: active ? rf.color : '#94A3B8',
                  }}
                >
                  {rf.label}
                </button>
              );
            })}
          </div>

          {filteredPets.length === 0 ? (
            <div className="rounded-xl border border-[#1B2230] bg-[#07090F] p-4 text-center text-xs text-[#94A3B8]">
              No tienes mascotas en este filtro aún. Abre sobres arriba para conseguirlas.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-0.5">
              {filteredPets.map((pet) => {
                const isOwned = ownedSet.has(pet.id);
                const isFav = favoriteSet.has(pet.id);
                const isEq = user.equippedPetId === pet.id;
                const isWave2 = PET_WAVE_2_IDS.has(pet.id);
                const tRole = getPetTacticalRole(pet);
                const roleMeta = PET_TACTICAL_ROLE_META[tRole];
                const dupCount = getPetDuplicateCount(user, pet.id);
                const mastery = getPetMasteryBonus(dupCount);

                return (
                  <div
                    key={pet.id}
                    className={`rounded-xl border p-2.5 flex items-center gap-2.5 transition ${
                      isEq
                        ? 'bg-[#0F1724] border-[#E62129]'
                        : isOwned
                        ? 'bg-[#080B12] border-[#1F293B]'
                        : 'bg-[#05070B] border-[#141821] opacity-80'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#030407] border border-[#1B2230] flex items-center justify-center shrink-0">
                      <PetAvatar pet={pet} size="sm" force3DOnly />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-black text-white truncate">
                          {pet.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {isOwned && onToggleFavoritePet && (
                            <button
                              type="button"
                              onClick={() => onToggleFavoritePet(pet.id)}
                              className={`p-0.5 rounded ${
                                isFav ? 'text-amber-300' : 'text-slate-600 hover:text-amber-200'
                              }`}
                              title={isFav ? 'Quitar favorita' : 'Marcar favorita'}
                            >
                              <Star
                                className="w-3.5 h-3.5"
                                fill={isFav ? 'currentColor' : 'none'}
                              />
                            </button>
                          )}
                          <span className="text-[9.5px] font-extrabold uppercase text-[#94A3B8]">
                            {pet.rarity}
                          </span>
                        </div>
                      </div>
                      <div className="text-[10px] text-[#94A3B8] truncate flex items-center gap-1">
                        <span>{pet.franchise}</span>
                        <span>·</span>
                        <span className="font-black" style={{ color: roleMeta.color }}>
                          {roleMeta.label}
                        </span>
                        {isWave2 && (
                          <span className="px-1 rounded bg-[#E62129]/20 text-[#FCA5A5] text-[8.5px] font-black">
                            NUEVA
                          </span>
                        )}
                        {isOwned && dupCount > 0 && (
                          <span className="text-amber-300 font-black">
                            Nv.{mastery.level}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-1">
                        <span className="text-[9.5px] text-teal-300 font-bold truncate">
                          {pet.abilityLabel}
                        </span>
                        {isOwned && onEquipPet ? (
                          <button
                            type="button"
                            onClick={() => onEquipPet(pet.id)}
                            className={`min-h-[26px] px-2 rounded-lg text-[10px] font-black inline-flex items-center gap-1 shrink-0 ${
                              isEq
                                ? 'bg-[#E62129] text-white'
                                : 'bg-[#111827] border border-[#1E293B] text-slate-200 hover:border-[#E62129]'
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
                          <span className="text-[10px] text-slate-500 inline-flex items-center gap-1 shrink-0">
                            <Lock className="w-3 h-3" /> Sobre
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="text-[10px] text-[#64748B] flex items-center justify-between">
            <span>También puedes gestionar favoritas y equiparlas con {SECONDARY_CURRENCY_ICON} en Salas y Torre.</span>
          </div>
        </div>
      )}
    </div>
  );
}
