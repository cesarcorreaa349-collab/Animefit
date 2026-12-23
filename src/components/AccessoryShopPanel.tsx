import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  Gift,
  Lock,
  Search,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  ACCESSORY_DAILY_SHOP_SIZE,
  ACCESSORY_MAX_MASTERY,
  ACCESSORY_SETS,
  ACCESSORY_SLOT_ICONS,
  ACCESSORY_SLOT_LABELS,
  ACCESSORY_SLOT_ORDER,
  ACCESSORY_SLOT_ROLES,
  ACCESSORY_SLOT_SHORT_LABELS,
  ACCESSORY_SUPPLY_CRATE_COST,
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
  formatAccessoryStatChips,
  getAccessoryById,
  getAccessoryMasteryLevel,
  getAccessoryReinforceCost,
  getAccessorySlotKey,
  getDailyAccessoryShopRotation,
  getEffectiveAccessoryStats,
  getOwnedAccessoryIds,
  getUserAccessoryDailyPurchasesCount,
  scoreSingleAccessory,
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { toShopLocalDateKey } from '../data/shopCatalog';
import {
  AccessorySlot,
  AnimeAccessoryDef,
  ShopItemRarity,
  UserProfile,
} from '../types/animefit';
import { getActiveCharacterStage, type AccessoryTransactionResult } from '../utils/animefit';
import {
  computeOptimalAccessoryIds,
  OPTIMAL_BUILD_LABELS,
  type OptimalBuildGoal,
} from '../utils/equipOptimal';
import { ChibiPortrait3D } from './ChibiPortrait3D';
import { Modal } from './Modal';

interface AccessoryShopPanelProps {
  user: UserProfile;
  onBuyAccessory: (
    accessoryId: string,
    opts?: { fromCatalog?: boolean }
  ) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onOpenAccessorySupplyBox?: () => AccessoryTransactionResult | null | void;
  compact?: boolean;
}

function formatCountdownToLocalMidnight(now: Date): string {
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  const diffSec = Math.max(
    0,
    Math.floor((tomorrow.getTime() - now.getTime()) / 1000)
  );
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(
    s
  ).padStart(2, '0')}`;
}

function getRarityMeta(rarity: ShopItemRarity): {
  label: string;
  textClass: string;
  badgeBgClass: string;
  borderHex: string;
} {
  switch (rarity) {
    case 'mítico':
      return {
        label: 'Mítico',
        textClass: 'text-rose-300',
        badgeBgClass: 'bg-rose-500/15 border-rose-400/50',
        borderHex: '#FB7185',
      };
    case 'legendario':
      return {
        label: 'Legendario',
        textClass: 'text-amber-300',
        badgeBgClass: 'bg-amber-500/15 border-amber-400/45',
        borderHex: '#F59E0B',
      };
    case 'épico':
      return {
        label: 'Épico',
        textClass: 'text-violet-300',
        badgeBgClass: 'bg-violet-500/15 border-violet-400/45',
        borderHex: '#A855F7',
      };
    case 'raro':
      return {
        label: 'Raro',
        textClass: 'text-emerald-300',
        badgeBgClass: 'bg-emerald-500/15 border-emerald-400/45',
        borderHex: '#34D399',
      };
    default:
      return {
        label: 'Común',
        textClass: 'text-slate-300',
        badgeBgClass: 'bg-slate-500/10 border-slate-500/35',
        borderHex: '#94A3B8',
      };
  }
}

const RARITY_FILTERS: Array<{ id: 'all' | ShopItemRarity; label: string }> = [
  { id: 'all', label: 'Todas' },
  { id: 'común', label: 'Común' },
  { id: 'raro', label: 'Raro' },
  { id: 'épico', label: 'Épico' },
  { id: 'legendario', label: 'Legendario' },
  { id: 'mítico', label: 'Mítico' },
];

export function AccessoryShopPanel({
  user,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  compact = false,
}: AccessoryShopPanelProps) {
  const [viewMode, setViewMode] = useState<'daily' | 'owned' | 'catalog'>('daily');
  const [slotFilter, setSlotFilter] = useState<'all' | AccessorySlot>('all');
  const [rarityFilter, setRarityFilter] = useState<'all' | ShopItemRarity>('all');
  const [setFilter, setSetFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyUnowned, setOnlyUnowned] = useState<boolean>(false);
  const [catalogLimit, setCatalogLimit] = useState<number>(36);
  const [lastSupplyRoll, setLastSupplyRoll] =
    useState<AccessoryTransactionResult | null>(null);
  const [previewItem, setPreviewItem] = useState<{ item: AnimeAccessoryDef; fromCatalog: boolean } | null>(null);
  const [optimalMsg, setOptimalMsg] = useState<string | null>(null);
  const [now, setNow] = useState(() => new Date());

  const handleEquipOptimalGoal = (goal: OptimalBuildGoal) => {
    const ids = computeOptimalAccessoryIds(user, goal);
    ids.forEach((id) => onEquipAccessory(id));
    setOptimalMsg(
      ids.length > 0
        ? `✅ ${OPTIMAL_BUILD_LABELS[goal].icon} Set ${OPTIMAL_BUILD_LABELS[goal].label} equipado (${ids.length} cambios)`
        : `✓ Ya tenés el mejor set ${OPTIMAL_BUILD_LABELS[goal].label}`
    );
    window.setTimeout(() => setOptimalMsg(null), 2200);
  };

  const myStage = useMemo(() => getActiveCharacterStage(user), [user]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const localDateKey = toShopLocalDateKey(now);
  const rotation = useMemo(
    () => getDailyAccessoryShopRotation(localDateKey),
    [localDateKey]
  );
  const countdown = formatCountdownToLocalMidnight(now);

  const secondaryBalance = Math.max(
    0,
    Math.floor(Number(user.secondaryCoins || 0))
  );
  const ownedIds = useMemo(() => getOwnedAccessoryIds(user), [user]);
  const ownedSet = useMemo(() => new Set(ownedIds), [ownedIds]);
  const dailyBought = getUserAccessoryDailyPurchasesCount(user, localDateKey);

  const equippedMap = user.equippedAccessories || {};
  const equippedById = useMemo(
    () =>
      new Set(
        ACCESSORY_SLOT_ORDER.map(
          (slot) => equippedMap[getAccessorySlotKey(slot)]
        ).filter(Boolean) as string[]
      ),
    [equippedMap]
  );

  const loadoutSummary = useMemo(
    () => computeAccessoryLoadoutSummary(user.equippedAccessories, user),
    [user]
  );
  const totalStatChips = useMemo(
    () => formatAccessoryStatChips(loadoutSummary.totalStats, 10),
    [loadoutSummary.totalStats]
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchesFilters = (a: AnimeAccessoryDef) => {
    if (onlyUnowned && ownedSet.has(a.id)) return false;
    if (slotFilter !== 'all' && a.slot !== slotFilter) return false;
    if (rarityFilter !== 'all' && a.rarity !== rarityFilter) return false;
    if (setFilter !== 'all' && a.setId !== setFilter) return false;
    if (normalizedQuery) {
      const hay = `${a.name} ${a.anime} ${a.setName || ''} ${a.description}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  };

  const ownedDefs = useMemo(
    () =>
      ownedIds
        .map((id) => getAccessoryById(id))
        .filter((a): a is AnimeAccessoryDef => Boolean(a))
        .filter(matchesFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ownedIds, slotFilter, rarityFilter, setFilter, normalizedQuery, onlyUnowned]
  );

  const catalogDefs = useMemo(
    () => ANIME_ACCESSORIES.filter(matchesFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slotFilter, rarityFilter, setFilter, normalizedQuery, onlyUnowned]
  );

  const visibleCatalogDefs = catalogDefs.slice(0, catalogLimit);

  const handleOpenCrate = () => {
    if (!onOpenAccessorySupplyBox) return;
    const res = onOpenAccessorySupplyBox();
    if (res && typeof res === 'object') {
      setLastSupplyRoll(res);
    }
  };

  const renderStatChips = (item: AnimeAccessoryDef, mastery: number) => {
    const eff = getEffectiveAccessoryStats(item, mastery);
    const chips = formatAccessoryStatChips(eff, 8);
    const slotKey = getAccessorySlotKey(item.slot);
    const equippedId = equippedMap[slotKey];
    const eqDef = equippedId && equippedId !== item.id ? getAccessoryById(equippedId) : null;
    const eqStats = eqDef
      ? getEffectiveAccessoryStats(eqDef, getAccessoryMasteryLevel(user, eqDef.id))
      : null;
    const deltas: Array<{ label: string; diff: number; suffix?: string }> = [];
    if (eqStats) {
      const atkDiff = Math.round((eff.atk || 0) - (eqStats.atk || 0));
      const hpDiff = Math.round((eff.hp || 0) - (eqStats.hp || 0));
      const defDiff = Math.round((eff.def || 0) - (eqStats.def || 0));
      const critDiff = Math.round((eff.critPct || 0) - (eqStats.critPct || 0));
      if (atkDiff !== 0) deltas.push({ label: 'ATK', diff: atkDiff });
      if (hpDiff !== 0) deltas.push({ label: 'HP', diff: hpDiff });
      if (defDiff !== 0) deltas.push({ label: 'DEF', diff: defDiff });
      if (critDiff !== 0) deltas.push({ label: 'Crít', diff: critDiff, suffix: '%' });
    }
    return (
      <div className="flex flex-wrap gap-1 mt-1.5">
        {chips.map((chip) => (
          <span
            key={chip}
            className="px-1.5 py-0.5 rounded bg-[#05080E] border border-[#1E293B] text-[10px] font-extrabold text-teal-200 tabular-nums"
          >
            {chip}
          </span>
        ))}
        {item.roomEffectLabel && (
          <span className="px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-400/35 text-[10px] font-bold text-amber-200">
            ✦ {item.roomEffectLabel}
          </span>
        )}
        {deltas.map((d) => (
          <span
            key={d.label}
            className={`px-1.5 py-0.5 rounded border text-[9.5px] font-black tabular-nums ${
              d.diff > 0
                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                : 'bg-rose-500/15 border-rose-400/45 text-rose-300'
            }`}
          >
            {d.diff > 0 ? `+${d.diff}` : d.diff}
            {d.suffix || ''} {d.label}
          </span>
        ))}
      </div>
    );
  };

  const renderFilterToolbar = (totalLabel: string) => (
    <div className="space-y-2.5 rounded-xl border border-[#1B1E26] bg-[#07080B] p-3">
      {/* Search + Set select */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCatalogLimit(36);
            }}
            placeholder="Buscar por nombre, anime o set..."
            className="w-full min-h-[36px] pl-8 pr-3 rounded-lg border border-[#1B1E26] bg-[#0A0B0F] text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
          />
        </div>
        <select
          value={setFilter}
          onChange={(e) => {
            setSetFilter(e.target.value);
            setCatalogLimit(36);
          }}
          aria-label="Filtrar por conjunto anime"
          className="min-h-[36px] px-2.5 rounded-lg border border-[#1B1E26] bg-[#0A0B0F] text-xs font-bold text-slate-200 focus:outline-none focus:border-teal-400"
        >
          <option value="all">Todos los sets ({ACCESSORY_SETS.length})</option>
          {ACCESSORY_SETS.map((s) => (
            <option key={s.id} value={s.id}>
              {s.icon} {s.name} ({s.anime})
            </option>
          ))}
        </select>
      </div>

      {/* Slot filter row */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => {
            setSlotFilter('all');
            setCatalogLimit(36);
          }}
          className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border transition ${
            slotFilter === 'all'
              ? 'bg-teal-500/20 border-teal-400 text-teal-200'
              : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400 hover:text-white'
          }`}
        >
          Todos ({totalLabel})
        </button>
        {ACCESSORY_SLOT_ORDER.map((slot) => (
          <button
            key={slot}
            type="button"
            onClick={() => {
              setSlotFilter(slot);
              setCatalogLimit(36);
            }}
            className={`min-h-[32px] px-2.5 rounded-lg text-[11px] font-bold border transition ${
              slotFilter === slot
                ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400 hover:text-white'
            }`}
          >
            {ACCESSORY_SLOT_ICONS[slot]} {ACCESSORY_SLOT_SHORT_LABELS[slot]}
          </button>
        ))}
      </div>

      {/* Rarity filter row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">
          Rareza:
        </span>
        {RARITY_FILTERS.map((rf) => {
          const active = rarityFilter === rf.id;
          return (
            <button
              key={rf.id}
              type="button"
              onClick={() => {
                setRarityFilter(rf.id);
                setCatalogLimit(36);
              }}
              className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold border transition ${
                active
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400 hover:text-white'
              }`}
            >
              {rf.label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setOnlyUnowned((v) => !v);
            setCatalogLimit(36);
          }}
          className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-black border transition ml-auto ${
            onlyUnowned
              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
              : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400 hover:text-white'
          }`}
        >
          {onlyUnowned ? '✓ Solo no tengo' : 'Solo no tengo'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header & Secondary Currency Banner */}
      <section
        className={`rounded-2xl border bg-[#0A0B0F] ${
          compact ? 'p-4' : 'p-4 sm:p-5'
        } space-y-4`}
        style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}44` }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div
              className="text-[11px] font-black uppercase tracking-wider"
              style={{ color: SECONDARY_CURRENCY_COLOR }}
            >
              Arsenal & Reliquias Anime · {ANIME_ACCESSORIES.length} Piezas en 9 Slots
            </div>
            <h3 className="text-lg sm:text-xl font-black text-[#F1F5F9]">
              Equipo Anime & Sinergias ({ACCESSORY_DAILY_SHOP_SIZE}/día · 1 por slot)
            </h3>
            <p className="text-xs text-[#8A92A2] mt-0.5">
              Se obtienen con{' '}
              <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                {SECONDARY_CURRENCY_ICON} {SECONDARY_CURRENCY_NAME}
              </strong>{' '}
              (Salas, Historia y Cofres). Potencian tus runs en Salas · Sin efecto en PvP.
            </p>
          </div>

          <div
            className="flex items-center gap-2.5 rounded-xl border px-4 py-2.5 shrink-0 bg-[#05080D]"
            style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}66` }}
          >
            <span className="text-2xl" aria-hidden="true">
              {SECONDARY_CURRENCY_ICON}
            </span>
            <div>
              <div
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: SECONDARY_CURRENCY_COLOR }}
              >
                Tus {SECONDARY_CURRENCY_NAME}
              </div>
              <div
                className="text-xl font-black tabular-nums leading-tight"
                style={{ color: SECONDARY_CURRENCY_COLOR }}
              >
                {secondaryBalance.toLocaleString('es-ES')}
              </div>
            </div>
          </div>
        </div>

        {/* Daily KPI Strip */}
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Fecha Local
            </div>
            <div className="text-xs sm:text-sm font-black text-white tabular-nums mt-0.5">
              {localDateKey}
            </div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              Cambia en {countdown}
            </div>
          </div>

          <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Compras Hoy
            </div>
            <div className="text-xs sm:text-sm font-black tabular-nums mt-0.5 text-teal-300">
              {dailyBought} hoy
            </div>
            <div className="text-[10px] text-emerald-300 font-bold">
              Sin límite diario
            </div>
          </div>

          <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Colección
            </div>
            <div className="text-xs sm:text-sm font-black text-white tabular-nums mt-0.5">
              {ownedIds.length} / {ANIME_ACCESSORIES.length}
            </div>
            <div className="text-[10px] text-slate-400 tabular-nums">
              {equippedById.size}/9 equipados · Poder {loadoutSummary.powerScore}
            </div>
          </div>
        </div>

        {/* 9 Equipped Slots Overview + Equip Best Action */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-black text-slate-200 uppercase tracking-wider">
              Tus 9 Slots de Equipo ({equippedById.size}/9)
            </div>
            {onEquipBestAccessories && (
              <button
                type="button"
                disabled={ownedIds.length === 0}
                onClick={() => onEquipBestAccessories()}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-black inline-flex items-center gap-1.5 border transition ${
                  ownedIds.length === 0
                    ? 'bg-[#07080B] border-[#1B1E26] text-slate-500 cursor-not-allowed'
                    : 'bg-amber-500/15 border-amber-400/60 text-amber-200 hover:bg-amber-500/25 active:scale-[0.98]'
                }`}
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Equipar el mejor (9 slots)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {ACCESSORY_SLOT_ORDER.map((slot) => {
              const slotKey = getAccessorySlotKey(slot);
              const eqId = equippedMap[slotKey];
              const eqDef = getAccessoryById(eqId);
              const mastery = eqDef ? getAccessoryMasteryLevel(user, eqDef.id) : 0;
              const statChips = eqDef
                ? formatAccessoryStatChips(
                    getEffectiveAccessoryStats(eqDef, mastery),
                    4
                  )
                : [];
              const hasOwnedForSlot = ownedIds.some(
                (id) => getAccessoryById(id)?.slot === slot
              );

              return (
                <div
                  key={slot}
                  className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2.5 flex flex-col justify-between gap-2 min-w-0"
                  style={
                    eqDef ? { borderColor: `${eqDef.accentColor}55` } : undefined
                  }
                >
                  <div className="flex items-start justify-between gap-2 min-w-0">
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold text-slate-400 truncate">
                        {ACCESSORY_SLOT_ICONS[slot]} {ACCESSORY_SLOT_LABELS[slot]}
                      </div>
                      <div
                        className="text-xs font-black truncate mt-0.5"
                        style={{ color: eqDef ? eqDef.accentColor : '#64748B' }}
                      >
                        {eqDef ? `${eqDef.icon} ${eqDef.name}` : 'Vacío'}
                      </div>
                      {!eqDef ? (
                        <div className="text-[10px] text-slate-500 truncate">
                          {ACCESSORY_SLOT_ROLES[slot]}
                        </div>
                      ) : (
                        <div className="text-[10px] text-slate-400 truncate">
                          {eqDef.setName}
                          {mastery > 0 ? ` · ★ Maestría ${mastery}` : ''}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {onEquipBestAccessories && hasOwnedForSlot && (
                        <button
                          type="button"
                          onClick={() => onEquipBestAccessories(slot)}
                          title={`Equipar mejor pieza de ${ACCESSORY_SLOT_SHORT_LABELS[slot]}`}
                          className="text-[10px] font-bold px-2 py-1 rounded-md border border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                        >
                          Mejor
                        </button>
                      )}
                      {eqDef && (
                        <button
                          type="button"
                          onClick={() => onEquipAccessory(null, slotKey)}
                          className="text-[10px] font-bold px-2 py-1 rounded-md border border-[#1B1E26] bg-[#101218] text-slate-300 hover:text-white"
                        >
                          Quitar
                        </button>
                      )}
                    </div>
                  </div>

                  {statChips.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1 border-t border-[#151822]">
                      {statChips.map((chip) => (
                        <span
                          key={chip}
                          className="px-1.5 py-0.5 rounded bg-[#0B1018] border border-[#1E293B] text-[9.5px] font-extrabold text-teal-200 tabular-nums"
                        >
                          {chip}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Combined Totals & Set Synergies */}
        <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-teal-300">
              Bonos Totales Activos (Equipo + Sinergias)
            </span>
            <span className="text-[11px] font-black text-amber-300 tabular-nums">
              {loadoutSummary.activeSynergiesCount} sinergia
              {loadoutSummary.activeSynergiesCount === 1 ? '' : 's'} de set activa
              {loadoutSummary.activeSynergiesCount === 1 ? '' : 's'}
            </span>
          </div>

          {ownedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-black text-slate-400 mr-0.5">Equipar óptimo:</span>
              {(['atk', 'tank', 'crit'] as OptimalBuildGoal[]).map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => handleEquipOptimalGoal(goal)}
                  className="px-2.5 py-1 rounded-lg border border-white/10 bg-[#0D1320] hover:border-amber-400/60 text-[10.5px] font-black text-slate-100 transition"
                >
                  {OPTIMAL_BUILD_LABELS[goal].icon} {OPTIMAL_BUILD_LABELS[goal].label}
                </button>
              ))}
              {optimalMsg && (
                <span className="text-[10.5px] font-black text-emerald-300">{optimalMsg}</span>
              )}
            </div>
          )}

          {totalStatChips.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {totalStatChips.map((chip) => (
                <span
                  key={chip}
                  className="px-2 py-0.5 rounded-md bg-teal-500/10 border border-teal-400/35 text-[11px] font-black text-teal-200 tabular-nums"
                >
                  {chip}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-slate-400">
              Equipa piezas en tus 9 slots para activar bonos de combate en Salas y sinergias de conjunto anime.
            </p>
          )}

          {loadoutSummary.setProgress.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 border-t border-[#151822]">
              {loadoutSummary.setProgress.map((sp) => (
                <div
                  key={sp.set.id}
                  className="rounded-lg border px-2.5 py-1.5 bg-[#0A0D14] text-[11px]"
                  style={{
                    borderColor:
                      sp.activeTiers.length > 0
                        ? `${sp.set.accentColor}77`
                        : '#1B1E26',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-black truncate"
                      style={{ color: sp.set.accentColor }}
                    >
                      {sp.set.icon} {sp.set.name}
                    </span>
                    <span className="text-[10px] font-black text-slate-300 tabular-nums shrink-0">
                      {sp.count} pieza{sp.count === 1 ? '' : 's'}
                    </span>
                  </div>
                  {sp.activeTiers.length > 0 ? (
                    <div className="text-[10px] font-bold text-emerald-300 mt-0.5">
                      ✓ Activo ({sp.activeTiers.map((t) => `${t.piecesRequired}p: ${t.label}`).join(' · ')})
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      Falta 1 pieza para activar ({sp.nextTier?.piecesRequired}p: {sp.nextTier?.label})
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sub-view switcher */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#1E2534]">
          <button
            type="button"
            data-active={viewMode === 'daily' ? 'true' : 'false'}
            onClick={() => setViewMode('daily')}
            className="af-tab-btn min-h-[38px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap"
          >
            <span>Rotación Diaria ({ACCESSORY_DAILY_SHOP_SIZE})</span>
          </button>
          <button
            type="button"
            data-active={viewMode === 'owned' ? 'true' : 'false'}
            onClick={() => setViewMode('owned')}
            className="af-tab-btn min-h-[38px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap"
          >
            <span>Mis Accesorios ({ownedIds.length})</span>
          </button>
          <button
            type="button"
            data-active={viewMode === 'catalog' ? 'true' : 'false'}
            onClick={() => setViewMode('catalog')}
            className="af-tab-btn min-h-[38px] px-3.5 rounded-xl text-xs font-black whitespace-nowrap"
          >
            <span>Catálogo Completo ({ANIME_ACCESSORIES.length})</span>
          </button>
        </div>
      </section>

      {viewMode === 'daily' && (
        <div className="space-y-3">
          {/* Quick Anime Supply Crate (supports Duplicate Compensation + Mastery) */}
          {onOpenAccessorySupplyBox && (
            <div className="rounded-xl border border-amber-400/45 bg-gradient-to-r from-[#0F131F] via-[#0B1218] to-[#081312] p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Gift className="w-3.5 h-3.5" />
                    Suministro de Equipo Anime ({ANIME_ACCESSORIES.length} piezas posibles)
                  </div>
                  <p className="text-xs text-slate-200 mt-0.5">
                    Invoca una pieza aleatoria de los 9 slots. Si sale repetida recibes{' '}
                    <strong className="text-teal-300">compensación en Berries</strong> +{' '}
                    <strong className="text-amber-300">★ +1 Maestría</strong> para mejorar sus stats.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={secondaryBalance < ACCESSORY_SUPPLY_CRATE_COST}
                  onClick={handleOpenCrate}
                  className={`min-h-[40px] px-4 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 shrink-0 transition ${
                    secondaryBalance < ACCESSORY_SUPPLY_CRATE_COST
                      ? 'bg-[#101218] border border-[#1B1E26] text-slate-500 cursor-not-allowed'
                      : 'bg-amber-400 hover:bg-amber-300 text-slate-950 active:scale-[0.98]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    Invocar Pieza ({SECONDARY_CURRENCY_ICON} {ACCESSORY_SUPPLY_CRATE_COST})
                  </span>
                </button>
              </div>

              {lastSupplyRoll?.ok && lastSupplyRoll.rolledItem && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs flex flex-wrap items-center justify-between gap-2 ${
                    lastSupplyRoll.isDuplicate
                      ? 'border-amber-400/50 bg-amber-500/10 text-amber-100'
                      : 'border-teal-400/50 bg-teal-500/10 text-teal-100'
                  }`}
                >
                  <div className="min-w-0">
                    <span className="font-black">
                      {lastSupplyRoll.rolledItem.icon} {lastSupplyRoll.rolledItem.name}
                    </span>{' '}
                    <span className="text-slate-300">
                      ({lastSupplyRoll.rolledItem.anime} ·{' '}
                      {ACCESSORY_SLOT_SHORT_LABELS[lastSupplyRoll.rolledItem.slot]})
                    </span>
                    <div className="text-[11px] mt-0.5">
                      {lastSupplyRoll.isDuplicate ? (
                        <span>
                          Duplicado útil →{' '}
                          <strong className="text-teal-300">
                            {SECONDARY_CURRENCY_ICON} +{lastSupplyRoll.duplicateBonusBerries}{' '}
                            {SECONDARY_CURRENCY_NAME}
                          </strong>{' '}
                          ·{' '}
                          <strong className="text-amber-300">
                            ★ Maestría Nv.{lastSupplyRoll.newMasteryLevel}
                          </strong>
                        </span>
                      ) : (
                        <span className="text-emerald-300 font-bold">
                          ¡Nueva pieza añadida a tu colección!{' '}
                          {formatAccessoryStatChips(
                            lastSupplyRoll.rolledItem.stats,
                            3
                          ).join(' · ')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="rounded-xl border border-teal-500/35 bg-teal-500/10 px-3.5 py-2 text-[11px] text-teal-100 flex flex-wrap items-center justify-between gap-2">
            <span>
              Rotación diaria de <strong>9 piezas</strong> (1 por cada slot) sincronizada con tu fecha local.
            </span>
            <span className="font-black text-emerald-300">
              Compras ilimitadas con Berries
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rotation.items.map((item) => {
              const owned = ownedSet.has(item.id);
              const equipped = equippedById.has(item.id);
              const mastery = getAccessoryMasteryLevel(user, item.id);
              const rarity = getRarityMeta(item.rarity);
              const canAfford = secondaryBalance >= item.price;
              const reinforceCost = getAccessoryReinforceCost(item.price);
              const eqSlotItem = getAccessoryById(
                equippedMap[getAccessorySlotKey(item.slot)]
              );
              const isSlotUpgrade =
                !owned &&
                (!eqSlotItem ||
                  scoreSingleAccessory(item, user) >
                    scoreSingleAccessory(eqSlotItem, user));
              const blockedReason = owned
                ? null
                : !canAfford
                ? `Faltan ${item.price - secondaryBalance} ${SECONDARY_CURRENCY_NAME}`
                : null;

              return (
                <div
                  key={item.id}
                  className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                    owned
                      ? 'bg-[#081312] border-teal-500/45'
                      : 'bg-[#0A0B0F] border-[#1B1E26]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-xl border flex items-center justify-center text-2xl shrink-0"
                      style={{
                        borderColor: `${item.accentColor}66`,
                        background: `radial-gradient(circle, ${item.accentColor}24 0%, #05070B 75%)`,
                      }}
                    >
                      {item.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold text-slate-400">
                          {item.anime}
                        </span>
                        <span className="text-[10px] text-slate-600">·</span>
                        <span className={`text-[10px] font-black ${rarity.textClass}`}>
                          {rarity.label}
                        </span>
                        <span className="text-[10px] text-slate-600">·</span>
                        <span className="text-[10px] font-bold text-slate-300">
                          {ACCESSORY_SLOT_ICONS[item.slot]} {ACCESSORY_SLOT_LABELS[item.slot]}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <h4 className="text-sm font-black text-white truncate">
                          {item.name}
                        </h4>
                        {mastery > 0 && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-black text-amber-300">
                            ★ Nv.{mastery}
                          </span>
                        )}
                        {isSlotUpgrade && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/45 text-[9.5px] font-black text-emerald-300">
                            ⬆ Mejora tu equipo
                          </span>
                        )}
                      </div>
                      {item.setName && (
                        <div className="text-[10px] font-bold text-amber-300 mt-0.5">
                          Set: {item.setName}
                        </div>
                      )}
                      <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                        {item.description}
                      </p>
                      {renderStatChips(item, mastery)}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#1B1E26]/80 flex flex-wrap items-center justify-between gap-2">
                    {owned ? (
                      <>
                        <span className="inline-flex items-center gap-1 text-xs font-black text-teal-300">
                          <Check className="w-3.5 h-3.5" />
                          En inventario
                        </span>
                        <div className="flex items-center gap-1.5">
                          {mastery < ACCESSORY_MAX_MASTERY && (
                            <button
                              type="button"
                              disabled={secondaryBalance < reinforceCost}
                              onClick={() =>
                                onBuyAccessory(item.id, { fromCatalog: true })
                              }
                              className={`min-h-[36px] px-2.5 rounded-lg text-[11px] font-black border transition ${
                                secondaryBalance < reinforceCost
                                  ? 'bg-[#07080B] border-[#1B1E26] text-slate-500 cursor-not-allowed'
                                  : 'bg-amber-500/15 border-amber-400/45 text-amber-200 hover:bg-amber-500/25'
                              }`}
                            >
                              ★ Mejorar ({reinforceCost} 🫐)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEquipAccessory(item.id)}
                            className={`min-h-[36px] px-3 rounded-lg text-xs font-black border transition ${
                              equipped
                                ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                                : 'bg-[#101218] border-[#1B1E26] text-white hover:border-teal-400'
                            }`}
                          >
                            {equipped ? 'Equipado' : 'Equipar'}
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          className="text-sm font-black tabular-nums"
                          style={{ color: SECONDARY_CURRENCY_COLOR }}
                        >
                          {SECONDARY_CURRENCY_ICON} {item.price} {SECONDARY_CURRENCY_NAME}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewItem({ item, fromCatalog: false })}
                            title="Vista previa antes de comprar"
                            className="min-h-[38px] px-2.5 rounded-lg bg-[#101624] border border-[#243049] hover:border-sky-400/70 text-sky-200 text-xs font-bold inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(blockedReason)}
                            onClick={() => onBuyAccessory(item.id)}
                            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition ${
                              blockedReason
                                ? 'bg-[#101218] border border-[#1B1E26] text-slate-400 cursor-not-allowed opacity-70'
                                : 'text-slate-950 hover:brightness-110 active:scale-[0.98]'
                            }`}
                            style={
                              !blockedReason
                                ? { backgroundColor: SECONDARY_CURRENCY_COLOR }
                                : undefined
                            }
                          >
                            {blockedReason ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>{blockedReason}</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Comprar</span>
                              </>
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {viewMode === 'owned' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-300">
              Mostrando {ownedDefs.length} de {ownedIds.length} piezas en tu inventario
            </div>
            {onEquipBestAccessories && ownedIds.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onEquipBestAccessories(
                    slotFilter === 'all' ? undefined : slotFilter
                  )
                }
                className="min-h-[34px] px-3 rounded-lg text-xs font-black inline-flex items-center gap-1.5 border border-amber-400/55 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  {slotFilter === 'all'
                    ? 'Equipar el mejor (todos)'
                    : `Equipar mejor ${ACCESSORY_SLOT_SHORT_LABELS[slotFilter]}`}
                </span>
              </button>
            )}
          </div>

          {renderFilterToolbar(String(ownedIds.length))}

          {ownedDefs.length === 0 ? (
            <div className="rounded-xl border border-[#1B1E26] bg-[#0A0B0F] p-6 text-center text-xs text-slate-400">
              No hay accesorios propios que coincidan con los filtros seleccionados. Revisa la rotación diaria o el Catálogo Completo.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ownedDefs.map((item) => {
                const equipped = equippedById.has(item.id);
                const mastery = getAccessoryMasteryLevel(user, item.id);
                const rarity = getRarityMeta(item.rarity);
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                      equipped
                        ? 'bg-[#081312] border-teal-400/60'
                        : 'bg-[#0A0B0F] border-[#1B1E26]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl border flex items-center justify-center text-xl shrink-0"
                          style={{
                            borderColor: `${item.accentColor}66`,
                            background: `radial-gradient(circle, ${item.accentColor}24 0%, #05070B 75%)`,
                          }}
                        >
                          {item.icon}
                        </div>
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-slate-400 truncate">
                            {item.anime} ·{' '}
                            <span className={rarity.textClass}>{rarity.label}</span>
                            {item.setName ? ` · ${item.setName}` : ''}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-black text-white truncate">
                              {item.name}
                            </span>
                            {mastery > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-black text-amber-300">
                                ★ Nv.{mastery}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate">
                            {ACCESSORY_SLOT_ICONS[item.slot]} {ACCESSORY_SLOT_LABELS[item.slot]}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onEquipAccessory(item.id)}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-black border shrink-0 transition ${
                          equipped
                            ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                            : 'bg-[#101218] border-[#1B1E26] text-white hover:border-teal-400'
                        }`}
                      >
                        {equipped ? 'Equipado' : 'Equipar'}
                      </button>
                    </div>
                    {renderStatChips(item, mastery)}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {viewMode === 'catalog' && (
        <div className="space-y-3">
          {renderFilterToolbar(String(ANIME_ACCESSORIES.length))}

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>
              Mostrando <strong className="text-white">{visibleCatalogDefs.length}</strong> de{' '}
              <strong className="text-teal-300">{catalogDefs.length}</strong> piezas anime
            </span>
            {(slotFilter !== 'all' ||
              rarityFilter !== 'all' ||
              setFilter !== 'all' ||
              normalizedQuery !== '') && (
              <button
                type="button"
                onClick={() => {
                  setSlotFilter('all');
                  setRarityFilter('all');
                  setSetFilter('all');
                  setSearchQuery('');
                  setCatalogLimit(36);
                }}
                className="text-xs font-bold text-amber-300 hover:underline"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {visibleCatalogDefs.length === 0 ? (
            <div className="rounded-xl border border-[#1B1E26] bg-[#0A0B0F] p-6 text-center text-xs text-slate-400">
              No se encontraron piezas con esa combinación de filtros.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {visibleCatalogDefs.map((item) => {
                  const owned = ownedSet.has(item.id);
                  const equipped = equippedById.has(item.id);
                  const mastery = getAccessoryMasteryLevel(user, item.id);
                  const rarity = getRarityMeta(item.rarity);
                  const canAfford = secondaryBalance >= item.price;
                  const reinforceCost = getAccessoryReinforceCost(item.price);
                  const eqSlotItem = getAccessoryById(
                    equippedMap[getAccessorySlotKey(item.slot)]
                  );
                  const isSlotUpgrade =
                    !owned &&
                    (!eqSlotItem ||
                      scoreSingleAccessory(item, user) >
                        scoreSingleAccessory(eqSlotItem, user));

                  return (
                    <div
                      key={item.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${
                        owned
                          ? 'bg-[#081312] border-teal-500/45'
                          : 'bg-[#0A0B0F] border-[#1B1E26]'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl border flex items-center justify-center text-xl shrink-0"
                          style={{
                            borderColor: `${item.accentColor}66`,
                            background: `radial-gradient(circle, ${item.accentColor}24 0%, #05070B 75%)`,
                          }}
                        >
                          {item.icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                            <span className="font-bold text-slate-400">{item.anime}</span>
                            <span className="text-slate-600">·</span>
                            <span className={`font-black ${rarity.textClass}`}>
                              {rarity.label}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="font-bold text-slate-300">
                              {ACCESSORY_SLOT_ICONS[item.slot]} {ACCESSORY_SLOT_SHORT_LABELS[item.slot]}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                            <h4 className="text-sm font-black text-white truncate">
                              {item.name}
                            </h4>
                            {mastery > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[9.5px] font-black text-amber-300">
                                ★ Nv.{mastery}
                              </span>
                            )}
                            {isSlotUpgrade && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/45 text-[9.5px] font-black text-emerald-300">
                                ⬆ Mejora slot
                              </span>
                            )}
                          </div>
                          {item.setName && (
                            <div className="text-[10px] font-bold text-amber-300">
                              Set: {item.setName}
                            </div>
                          )}
                          <p className="text-[11px] text-slate-400 leading-snug mt-0.5">
                            {item.description}
                          </p>
                          {renderStatChips(item, mastery)}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#1B1E26]/80 flex flex-wrap items-center justify-between gap-2">
                        {owned ? (
                          <>
                            <span className="text-[11px] font-black text-teal-300">
                              ✓ Desbloqueado
                            </span>
                            <div className="flex items-center gap-1.5">
                              {mastery < ACCESSORY_MAX_MASTERY && (
                                <button
                                  type="button"
                                  disabled={secondaryBalance < reinforceCost}
                                  onClick={() =>
                                    onBuyAccessory(item.id, { fromCatalog: true })
                                  }
                                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-black border ${
                                    secondaryBalance < reinforceCost
                                      ? 'bg-[#07080B] border-[#1B1E26] text-slate-500 cursor-not-allowed'
                                      : 'bg-amber-500/15 border-amber-400/45 text-amber-200 hover:bg-amber-500/25'
                                  }`}
                                >
                                  ★ Mejorar ({reinforceCost} 🫐)
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onEquipAccessory(item.id)}
                                className={`min-h-[34px] px-3 rounded-lg text-xs font-black border ${
                                  equipped
                                    ? 'bg-teal-500/20 border-teal-400 text-teal-200'
                                    : 'bg-[#101218] border-[#1B1E26] text-white hover:border-teal-400'
                                }`}
                              >
                                {equipped ? 'Equipado' : 'Equipar'}
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <span
                              className="text-xs font-black tabular-nums"
                              style={{ color: SECONDARY_CURRENCY_COLOR }}
                            >
                              {SECONDARY_CURRENCY_ICON} {item.price} {SECONDARY_CURRENCY_NAME}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setPreviewItem({ item, fromCatalog: true })}
                                title="Vista previa antes de forjar"
                                className="min-h-[34px] px-2 rounded-lg bg-[#101624] border border-[#243049] hover:border-sky-400/70 text-sky-200 inline-flex items-center justify-center"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={!canAfford}
                                onClick={() =>
                                  onBuyAccessory(item.id, { fromCatalog: true })
                                }
                                className={`min-h-[34px] px-3 rounded-lg text-xs font-black inline-flex items-center gap-1.5 transition ${
                                  !canAfford
                                    ? 'bg-[#101218] border border-[#1B1E26] text-slate-500 cursor-not-allowed'
                                    : 'text-slate-950 hover:brightness-110'
                                }`}
                                style={
                                  canAfford
                                    ? { backgroundColor: SECONDARY_CURRENCY_COLOR }
                                    : undefined
                                }
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                                <span>Forjar</span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {catalogLimit < catalogDefs.length && (
                <div className="text-center pt-1">
                  <button
                    type="button"
                    onClick={() => setCatalogLimit((c) => c + 36)}
                    className="min-h-[38px] px-5 rounded-xl border border-[#2DD4BF]/50 bg-[#07080B] hover:bg-[#0E1824] text-xs font-black text-teal-200"
                  >
                    Ver más piezas ({catalogDefs.length - catalogLimit} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Vista Previa de Accesorio antes de comprar */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem ? `Vista previa · ${previewItem.item.name}` : 'Vista previa'}
      >
        {previewItem && (() => {
          const item = previewItem.item;
          const slotKey = getAccessorySlotKey(item.slot);
          const currentId = equippedMap[slotKey];
          const currentDef = currentId ? getAccessoryById(currentId) : null;
          const curStats = currentDef
            ? getEffectiveAccessoryStats(currentDef, getAccessoryMasteryLevel(user, currentDef.id))
            : {};
          const rarityMeta = getRarityMeta(item.rarity);
          const deltaRows = [
            { label: 'ATK', next: item.stats.atk || 0, cur: curStats.atk || 0 },
            { label: 'HP', next: item.stats.hp || 0, cur: curStats.hp || 0 },
            { label: 'DEF', next: item.stats.def || 0, cur: curStats.def || 0 },
            { label: 'Crít%', next: item.stats.critPct || 0, cur: curStats.critPct || 0 },
          ].filter((r) => r.next !== 0 || r.cur !== 0);
          const canBuyNow = secondaryBalance >= item.price;

          return (
            <div className="space-y-4">
              <div
                className="rounded-2xl border p-4 flex flex-col items-center gap-2 text-center"
                style={{
                  borderColor: `${item.accentColor}77`,
                  background: `radial-gradient(circle at 50% 35%, ${item.accentColor}26, #070A12 72%)`,
                }}
              >
                <div className="relative">
                  <ChibiPortrait3D
                    charId={myStage.char.id}
                    stageIndex={myStage.stageIndex}
                    stageName={myStage.stageName}
                    level={myStage.effectiveLevel}
                    auraColor={item.accentColor}
                    size="md"
                  />
                  <span
                    className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full border-2 flex items-center justify-center text-lg shadow-lg"
                    style={{
                      backgroundColor: '#0A0F1A',
                      borderColor: item.accentColor,
                      boxShadow: `0 0 16px ${item.accentColor}88`,
                    }}
                  >
                    {item.icon}
                  </span>
                </div>
                <div className={`text-[10px] font-black uppercase tracking-wider ${rarityMeta.textClass}`}>
                  {rarityMeta.label} · {ACCESSORY_SLOT_LABELS[item.slot]}
                </div>
                <div className="text-base font-black text-white">{item.name}</div>
                {item.setName && (
                  <div className="text-xs font-bold text-amber-300">Set: {item.setName}</div>
                )}
                <p className="text-xs text-slate-300 max-w-xs">{item.description}</p>
              </div>

              {deltaRows.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                    Comparativa vs {currentDef ? currentDef.name : 'slot vacío'}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {deltaRows.map((r) => {
                      const diff = r.next - r.cur;
                      return (
                        <div
                          key={r.label}
                          className="rounded-xl border border-white/10 bg-[#07090F] py-2 px-2 text-center tabular-nums"
                        >
                          <div className="text-[9.5px] font-bold text-slate-400">{r.label}</div>
                          <div className="text-sm font-black text-white">+{r.next}</div>
                          <div
                            className={`text-[10px] font-black ${
                              diff > 0 ? 'text-emerald-300' : diff < 0 ? 'text-rose-300' : 'text-slate-500'
                            }`}
                          >
                            {diff > 0 ? `↑ +${diff}` : diff < 0 ? `↓ ${diff}` : '= igual'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <div className="text-sm font-black tabular-nums" style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} {item.price} {SECONDARY_CURRENCY_NAME}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="min-h-[38px] px-3 rounded-xl bg-[#101420] border border-white/10 text-xs font-bold text-slate-300"
                  >
                    Cerrar
                  </button>
                  <button
                    type="button"
                    disabled={!canBuyNow}
                    onClick={() => {
                      onBuyAccessory(
                        item.id,
                        previewItem.fromCatalog ? { fromCatalog: true } : undefined
                      );
                      setPreviewItem(null);
                    }}
                    className="min-h-[38px] px-4 rounded-xl text-xs font-black text-slate-950 disabled:opacity-45"
                    style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
                  >
                    {previewItem.fromCatalog ? 'Forjar ahora' : 'Comprar ahora'}
                  </button>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
