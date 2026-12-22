import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Download,
  Dumbbell,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Menu,
  Pencil,
  ShieldCheck,
  Store,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import { AccessorySlot, ActiveWorkout, UserProfile } from '../types/animefit';
import {
  ACCESSORY_SLOT_ICONS,
  ACCESSORY_SLOT_LABELS,
  ACCESSORY_SLOT_ORDER,
  ACCESSORY_SLOT_ROLES,
  ACCESSORY_SLOT_SHORT_LABELS,
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
  computeStatsPowerScore,
  formatAccessoryStatChips,
  getAccessoryById,
  getAccessoryMasteryLevel,
  getAccessorySlotKey,
  getEffectiveAccessoryStats,
  getEquippedAccessoriesList,
  getOwnedAccessoryIds,
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { getPhaseVisualProfile } from '../data/characterImages';
import { computeTrainingPvpBonus, getCharacterPhaseMoveset } from '../data/movesets';
import {
  getCharacterPhaseTierInfo,
  getCharacterShopPrice,
  getShopItemById,
  getUnlockedCharacterIds,
} from '../data/shopCatalog';
import {
  getProfileFrameVisual,
  getStreakProgressStats,
  getStreakRewardById,
  isStreakRewardUnlocked,
  STREAK_REWARDS_CATALOG,
  type StreakRewardCategory,
} from '../data/streakRewards';
import {
  TRAINING_STYLE_OPTIONS,
  computeDailyStreakSummary,
  computeEffectiveWarriorStatsSummary,
  computePlayerCombatScaling,
  formatFuryCountdown,
  getActiveCharacterStage,
  getGlobalDisplayRecords,
  getLevelInfo,
} from '../utils/animefit';
import {
  type AnimeFitUserBackupPayload,
  buildUserBackupJson,
  validateUserBackupJson,
} from '../utils/backupJson';
import {
  computeAthleteBalanceSummary,
  downloadProfileShareCardPng,
  loadEquipmentLoadouts,
  saveEquipmentLoadout,
  saveLastBackupAt,
  type LoadoutSlotId,
} from '../utils/appEnhancements';
import {
  evaluateTrainingAchievements,
  loadFeaturedBadgeId,
} from '../utils/trainingAchievements';
import { getTodayTrainingSessionBonus } from '../utils/trainingDailyBonus';
import { CharacterAvatar } from './CharacterAvatar';
import { Modal } from './Modal';
import { PetPackOpenerSection } from './PetPackOpenerSection';
import { PhaseMovesetPreview } from './PhaseMovesetPreview';
import type { ShopSubTab } from './ShopTab';
import { VisualPreferencesPanel } from './VisualPreferencesPanel';

interface CharacterTabProps {
  user: UserProfile;
  activeWorkout?: ActiveWorkout | null;
  onDeleteAccount: () => void;
  onChangePassword: (
    newPassword: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onEditProfile?: () => void;
  onOpenShop?: (section?: ShopSubTab) => void;
  onOpenTrain?: () => void;
  onEquipAccessory?: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onEquipStreakCosmetic?: (
    slot: 'frameId' | 'streakAuraId' | 'streakTitleId' | 'streakImpactId',
    rewardId: string | null
  ) => void;
  onRestoreBackup?: (payload: AnimeFitUserBackupPayload) => boolean | void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
}

type GuerreroSection = 'all' | 'phases' | 'gear' | 'profile';

export function CharacterTab({
  user,
  activeWorkout = null,
  onDeleteAccount,
  onChangePassword,
  onEditProfile,
  onOpenShop,
  onOpenTrain,
  onEquipAccessory,
  onEquipBestAccessories,
  onEquipStreakCosmetic,
  onRestoreBackup,
  onEquipPet,
  onToggleFavoritePet,
}: CharacterTabProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<GuerreroSection>('all');
  const [selectedSlotModal, setSelectedSlotModal] = useState<AccessorySlot | null>(null);
  const [streakRewardFilter, setStreakRewardFilter] = useState<
    'all' | StreakRewardCategory
  >('all');
  const [backupFeedback, setBackupFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [savedLoadouts, setSavedLoadouts] = useState(() =>
    loadEquipmentLoadouts(user.username)
  );
  const [loadoutNotice, setLoadoutNotice] = useState<string | null>(null);

  useEffect(() => {
    setSavedLoadouts(loadEquipmentLoadouts(user.username));
  }, [user.username]);

  const jumpToAnchor = (section: GuerreroSection, elementId: string) => {
    setMenuOpen(false);
    setActiveSection(section);
    window.setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  const openPasswordModal = () => {
    setNewPassInput('');
    setConfirmPassInput('');
    setShowPasswords(false);
    setPasswordError(null);
    setPasswordModalOpen(true);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = newPassInput.trim();
    const confirm = confirmPassInput.trim();

    if (next.length < 3 || next.length > 128) {
      setPasswordError('La nueva contraseña debe tener entre 3 y 128 caracteres.');
      return;
    }
    if (next !== confirm) {
      setPasswordError('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setPasswordError(null);
    setSavingPassword(true);
    const res = await onChangePassword(next);
    setSavingPassword(false);
    if (!res.ok) {
      setPasswordError(res.error);
      return;
    }
    setPasswordModalOpen(false);
    setNewPassInput('');
    setConfirmPassInput('');
  };

  const [nowTick, setNowTick] = useState(() => Date.now());
  const combatScaling = useMemo(
    () => computePlayerCombatScaling(user, nowTick),
    [user, nowTick]
  );
  const effectiveStatsSummary = useMemo(
    () => computeEffectiveWarriorStatsSummary(user, nowTick),
    [user, nowTick]
  );

  useEffect(() => {
    if (!user.furyMode?.expiresAt || user.furyMode.expiresAt <= Date.now()) return;
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [user.furyMode?.expiresAt]);

  const lv = getLevelInfo(user.xp);
  const st = getActiveCharacterStage(user);
  const ch = st.char;
  const charPhaseTier = getCharacterPhaseTierInfo(ch);
  const charShopCost = getCharacterShopPrice(ch);
  const activeMoveset = getCharacterPhaseMoveset(
    user.charId,
    st.effectiveLevel,
    st.stageName
  );
  const trainingBonus = computeTrainingPvpBonus(
    user.workoutsDone || 0,
    (user.history || []).map((h) => h.date)
  );
  const dailyStreak = computeDailyStreakSummary(user);
  const globalRecordsCount = getGlobalDisplayRecords(user).length;
  const hasNewShopContent = Boolean(
    (user.newContentIndicators?.chars?.length || 0) > 0 ||
      (user.newContentIndicators?.items?.length || 0) > 0 ||
      (user.newContentIndicators?.accessories?.length || 0) > 0
  );
  const coins = Math.max(0, Math.floor(Number(user.coins || 0)));
  const secondaryCoins = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const ownedAccessoryIds = useMemo(() => getOwnedAccessoryIds(user), [user]);
  const ownedSet = useMemo(() => new Set(ownedAccessoryIds), [ownedAccessoryIds]);
  const equippedAccessories = getEquippedAccessoriesList(user.equippedAccessories);
  const accessorySummary = useMemo(
    () => computeAccessoryLoadoutSummary(user.equippedAccessories, user),
    [user]
  );
  const roomBestFloor = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const unlockedCharsCount = getUnlockedCharacterIds(user).length;
  const equippedAura = user.equippedCosmetics?.auraId
    ? getShopItemById(user.equippedCosmetics.auraId)
    : undefined;
  const equippedTitle = user.equippedCosmetics?.titleId
    ? getShopItemById(user.equippedCosmetics.titleId)
    : undefined;
  const equippedEmblem = user.equippedCosmetics?.emblemId
    ? getShopItemById(user.equippedCosmetics.emblemId)
    : undefined;
  const equippedFrame = getStreakRewardById(user.equippedCosmetics?.frameId);
  const equippedStreakAura = getStreakRewardById(user.equippedCosmetics?.streakAuraId);
  const equippedStreakTitle = getStreakRewardById(user.equippedCosmetics?.streakTitleId);
  const equippedStreakImpact = getStreakRewardById(user.equippedCosmetics?.streakImpactId);
  const heroFrameVisual = getProfileFrameVisual(user.equippedCosmetics?.frameId);
  const streakStats = getStreakProgressStats(user);
  const todaySessionBonus = useMemo(() => getTodayTrainingSessionBonus(user), [user]);
  const unlockedStreakRewardsCount = STREAK_REWARDS_CATALOG.filter((r) =>
    isStreakRewardUnlocked(r, user)
  ).length;
  const athleteBalance = useMemo(() => computeAthleteBalanceSummary(user), [user]);
  const handleDownloadProfileCard = () => {
    const bw = Math.max(0, Number(user.profileSetup?.weightKg) || 0);
    const topLifts = getGlobalDisplayRecords(user)
      .filter((r) => !r.isCardio && (r.oneRm || r.pr) > 0)
      .slice(0, 3)
      .map((r) => {
        const val = Math.round(r.oneRm || r.pr || 0);
        const ratio = !r.isBodyweight && bw > 0 ? ` (${(val / bw).toFixed(2)}× BW)` : '';
        return {
          name: r.name,
          label: r.isBodyweight ? `${val} reps` : `${val} kg${ratio}`,
        };
      });
    const featId = loadFeaturedBadgeId(user.username);
    const featAch = featId
      ? evaluateTrainingAchievements(user).find((a) => a.id === featId && a.unlocked)
      : null;
    downloadProfileShareCardPng({
      username: user.username,
      stageName: st.stageName,
      level: lv.level,
      streak: dailyStreak.currentStreak,
      workoutsDone: user.workoutsDone || 0,
      totalTons: athleteBalance.totalTons,
      featuredBadge: featAch ? featAch.title : null,
      topLifts,
    });
  };
  const applyLoadout = (slotId: LoadoutSlotId) => {
    const preset = savedLoadouts[slotId];
    if (!preset) return;
    if (onEquipAccessory) {
      ACCESSORY_SLOT_ORDER.forEach((slot) => {
        const key = getAccessorySlotKey(slot);
        const desired = preset.equippedAccessories[key] || null;
        if (desired !== (user.equippedAccessories?.[key] || null)) {
          onEquipAccessory(desired, key);
        }
      });
    }
    if (onEquipPet && preset.equippedPetId !== (user.equippedPetId || null)) {
      onEquipPet(preset.equippedPetId || null);
    }
    setLoadoutNotice(`✅ ${preset.label} equipado.`);
    window.setTimeout(() => setLoadoutNotice(null), 2600);
  };
  const phaseVisual = getPhaseVisualProfile(ch.id, st.stageName, st.effectiveLevel);
  const ringAccent =
    equippedAura?.accentColor ||
    equippedStreakAura?.accentColor ||
    phaseVisual.auraColor ||
    ch.auraColor;
  const activeAuraLabel = equippedAura
    ? `${equippedAura.icon} ${equippedAura.name}`
    : equippedStreakAura
      ? `${equippedStreakAura.icon} ${equippedStreakAura.label}`
      : null;
  const heroGlowShadow = `0 0 ${st.stageIndex > 0 ? 36 : 24}px ${phaseVisual.glowRgba}`;

  const modalOwnedForSelectedSlot = useMemo(() => {
    if (!selectedSlotModal) return [];
    return ANIME_ACCESSORIES.filter(
      (acc) => acc.slot === selectedSlotModal && ownedSet.has(acc.id)
    ).sort((a, b) => {
      const sA = computeStatsPowerScore(
        getEffectiveAccessoryStats(a, getAccessoryMasteryLevel(user, a.id))
      );
      const sB = computeStatsPowerScore(
        getEffectiveAccessoryStats(b, getAccessoryMasteryLevel(user, b.id))
      );
      return sB - sA;
    });
  }, [ownedSet, selectedSlotModal, user]);

  return (
    <div className="flex flex-col gap-5">
      {/* Cabecera de Guerrero con Menú ☰ */}
      <section className="relative rounded-2xl border border-[#E62129]/45 p-5 sm:p-6 bg-[radial-gradient(circle_at_50%_14%,rgba(230,33,41,0.14),#090B10_72%)] shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        {/* Botón Menú ☰ arriba a la derecha */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="text-[10px] font-black uppercase tracking-[0.2em] text-[#F87171]">
            Ficha del Guerrero
          </div>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-expanded={menuOpen}
              className="min-h-[36px] px-3 rounded-xl bg-[#180B0E] border border-[#E62129]/60 hover:bg-[#E62129]/25 text-xs font-black text-white inline-flex items-center gap-1.5 transition-colors"
            >
              {menuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              <span>Menú</span>
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#0A0B0F] border border-[#E62129]/55 shadow-[0_18px_40px_rgba(0,0,0,0.75)] p-2 z-30 space-y-1">
                <button
                  type="button"
                  onClick={() => jumpToAnchor('phases', 'guerrero-fases')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#180B0E] text-xs font-bold text-[#F1F5F9] flex items-center justify-between"
                >
                  <span>⚡ Fases y Transformaciones</span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {st.stageIndex + 1}/{ch.stages.length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToAnchor('gear', 'guerrero-equipo')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#180B0E] text-xs font-bold text-[#F1F5F9] flex items-center justify-between"
                >
                  <span>🛡️ Equipo (9 Slots)</span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {equippedAccessories.length}/9
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToAnchor('gear', 'guerrero-mascotas')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#180B0E] text-xs font-bold text-[#F1F5F9] flex items-center justify-between"
                >
                  <span>🐾 Mascotas y Colección</span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {(user.ownedPets || []).length}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => jumpToAnchor('profile', 'guerrero-perfil')}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-[#180B0E] text-xs font-bold text-[#F1F5F9] flex items-center justify-between"
                >
                  <span>🏅 Constancia y Respaldo</span>
                  <span className="text-[10px] text-[#94A3B8]">
                    {unlockedStreakRewardsCount}
                  </span>
                </button>
                {onOpenShop && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenShop('sobres');
                    }}
                    className="w-full text-left px-3 py-2 rounded-xl af-crimson-btn text-xs font-black text-white flex items-center justify-between mt-1"
                  >
                    <span>🛒 Ir a la Tienda</span>
                    <span>→</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="text-center">
          <div
            className="relative w-32 h-32 sm:w-36 sm:h-36 mx-auto mb-3 rounded-3xl flex items-center justify-center border-[3px] bg-[#030406] aura-pulse"
            style={{
              border: heroFrameVisual ? heroFrameVisual.borderStyle : undefined,
              borderColor: heroFrameVisual ? undefined : ringAccent,
              boxShadow: heroFrameVisual
                ? `${heroFrameVisual.boxShadow}, ${heroGlowShadow}`
                : heroGlowShadow,
            }}
          >
            {st.stageIndex > 0 && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-2 rounded-3xl opacity-55 blur-md"
                style={{
                  background: `radial-gradient(circle, ${ringAccent}66 0%, transparent 70%)`,
                }}
              />
            )}
            {heroFrameVisual?.badgeIcon && (
              <span
                aria-hidden="true"
                title={equippedFrame?.name}
                className="pointer-events-none absolute -top-2 -left-2 z-20 px-1.5 py-0.5 rounded-lg bg-[#05070B] border text-xs leading-none shadow-md"
                style={{ borderColor: `${heroFrameVisual.badgeColor || '#FACC15'}AA` }}
              >
                {heroFrameVisual.badgeIcon}
              </span>
            )}
            <CharacterAvatar
              charId={ch.id}
              stageName={st.stageName}
              level={st.effectiveLevel}
              size="xl"
              className="border-0 relative z-10 w-full h-full rounded-3xl"
            />
          </div>

          <div className="text-xs font-semibold text-[#8A92A2]">
            {ch.anime} · Energía:{' '}
            <span className="font-bold" style={{ color: activeMoveset.energy.color }}>
              {activeMoveset.energy.name}
            </span>
            {activeAuraLabel && (
              <span className="ml-1.5" style={{ color: ringAccent }}>
                · {activeAuraLabel}
              </span>
            )}
          </div>
          <h2 className="text-2xl font-black text-[#F1F5F9] mt-0.5 flex items-center justify-center gap-2">
            {equippedEmblem && <span title={equippedEmblem.name}>{equippedEmblem.icon}</span>}
            <span>{ch.name}</span>
          </h2>
          {(equippedTitle || equippedStreakTitle) && (
            <div className="flex flex-wrap items-center justify-center gap-1.5 mt-1">
              {equippedTitle && (
                <span className="text-xs font-bold text-amber-300">
                  {equippedTitle.icon} {equippedTitle.name}
                </span>
              )}
              {equippedStreakTitle && (
                <span
                  className="px-2 py-0.5 rounded-lg border text-[11px] font-extrabold bg-[#07080B]"
                  style={{
                    borderColor: `${equippedStreakTitle.accentColor}66`,
                    color: equippedStreakTitle.accentColor,
                  }}
                >
                  {equippedStreakTitle.icon} {equippedStreakTitle.label}
                </span>
              )}
            </div>
          )}
          <div className="text-base font-extrabold mt-1" style={{ color: ringAccent }}>
            ⚡ {st.stageName}{' '}
            <span className="text-xs font-bold text-[#8A92A2] tabular-nums">
              (Fase {st.stageIndex + 1}/{ch.stages.length} · {charPhaseTier.tierLabel})
            </span>
          </div>

          {/* Monedas y Berries + acceso a Tienda */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {onOpenShop && (
              <button
                type="button"
                onClick={() => onOpenShop('sobres')}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E62129]/55 bg-[#180B0E] hover:bg-[#E62129]/20 px-3.5 py-2 text-xs font-black text-white transition tabular-nums"
              >
                <Store className="w-3.5 h-3.5 text-[#F87171]" />
                <span className="text-[#FACC15]">🪙 {coins.toLocaleString('es-AR')}</span>
                <span className="text-[#94A3B8]">· {unlockedCharsCount} guerreros</span>
                {hasNewShopContent && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-300">
                    Tienda
                  </span>
                )}
              </button>
            )}
            <div
              className="inline-flex items-center gap-1.5 rounded-xl border bg-[#07080B] px-3 py-2 text-xs font-black tabular-nums"
              style={{
                borderColor: `${SECONDARY_CURRENCY_COLOR}55`,
                color: SECONDARY_CURRENCY_COLOR,
              }}
            >
              <span>{SECONDARY_CURRENCY_ICON}</span>
              <span>
                {secondaryCoins.toLocaleString('es-AR')} {SECONDARY_CURRENCY_NAME}
              </span>
              {roomBestFloor > 0 && (
                <span className="text-slate-400 font-semibold">· Sala {roomBestFloor}</span>
              )}
            </div>
          </div>

          {/* Barra de nivel */}
          <div className="max-w-md mx-auto mt-4">
            <div className="flex items-center justify-between text-xs font-bold tabular-nums">
              <span className="text-[#FACC15]">Nivel {lv.level}</span>
              <span className="text-[#8A92A2]">
                {lv.currentXp} / {lv.neededXp} XP · Total {lv.totalXp} XP
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden my-2">
              <div
                className="h-full bg-gradient-to-r from-[#E62129] to-[#FACC15] transition-all duration-300"
                style={{ width: `${lv.pct}%` }}
              />
            </div>
            <p className="text-xs text-[#8A92A2]">
              {st.nextStage ? (
                <>
                  Siguiente evolución:{' '}
                  <strong className="text-[#FCA5A5]">{st.nextStage.phase}</strong> al Nivel{' '}
                  <strong className="text-[#F1F5F9] tabular-nums">
                    {st.nextStage.levelReq}
                  </strong>
                </>
              ) : (
                <>👑 ¡Has alcanzado la transformación definitiva de {ch.name}!</>
              )}
            </p>
          </div>

          {/* Día cumplido / Racha */}
          <div className="max-w-md mx-auto mt-3.5">
            {dailyStreak.trainedToday ? (
              <div className="rounded-2xl border border-[#22C55E]/50 bg-gradient-to-r from-[#062E1B]/80 via-[#071A14]/90 to-[#111817]/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left shadow-[0_0_20px_rgba(34,197,94,0.16)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#22C55E]/20 border border-[#22C55E]/60 flex items-center justify-center shrink-0 text-[#4ADE80]">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-black uppercase tracking-wide text-[#4ADE80]">
                        ✓ Día cumplido
                      </span>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#F97316]/15 border border-[#F97316]/40 text-[#FDBA74] tabular-nums">
                        🔥 {dailyStreak.currentStreak}{' '}
                        {dailyStreak.currentStreak === 1 ? 'día' : 'días'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] leading-snug mt-0.5">
                      Constancia firme · {user.workoutsDone || 0} entrenos y{' '}
                      {unlockedStreakRewardsCount} hitos.
                    </p>
                  </div>
                </div>
                <Award className="w-5 h-5 text-[#FACC15] shrink-0" />
              </div>
            ) : (
              <div className="rounded-2xl border border-[#1B1E26] bg-[#07080B] px-3.5 py-2 flex items-center justify-between gap-2.5 text-left">
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold text-[#94A3B8]">
                    {dailyStreak.pausedOnSunday
                      ? '☀️ Domingo de recuperación · Racha protegida'
                      : '⏳ Día pendiente · Completa una rutina hoy'}
                  </div>
                  <p className="text-[10.5px] text-[#64748B] leading-snug mt-0.5 tabular-nums">
                    {dailyStreak.currentStreak > 0
                      ? `Racha vigente: ${dailyStreak.currentStreak}d · Sella tu entreno para activar el día.`
                      : 'Cierra una rutina en Entrenar para encender tu sello diario.'}
                  </p>
                </div>
                {onOpenTrain && (
                  <button
                    type="button"
                    onClick={onOpenTrain}
                    className="min-h-[32px] px-2.5 rounded-lg af-crimson-btn text-[11px] font-black text-white shrink-0 inline-flex items-center gap-1"
                  >
                    <Dumbbell className="w-3 h-3" />
                    <span>Entrenar</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Poder Total + Modo Furia */}
          <div className="max-w-lg mx-auto mt-3.5 rounded-2xl border border-[#1B1E26] bg-[#07080B] px-3.5 py-2.5 text-left space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
              <span className="font-black text-[#F1F5F9]">
                ⚔️ Poder Total (Nv.{lv.level})
              </span>
              <div className="flex flex-wrap items-center gap-2 font-black">
                <span className="text-emerald-300">
                  ❤️ {effectiveStatsSummary.totalHpWithEquip} HP
                </span>
                <span className="text-amber-300">
                  💥 {effectiveStatsSummary.totalAtkWithEquip} ATK
                </span>
                {effectiveStatsSummary.equipDef > 0 && (
                  <span className="text-slate-200">
                    🛡️ {effectiveStatsSummary.equipDef} DEF
                  </span>
                )}
                {effectiveStatsSummary.equipCrit > 0 && (
                  <span className="text-purple-300">
                    🎯 {effectiveStatsSummary.equipCrit}% Crít
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[10.5px] tabular-nums">
              <div className="rounded-lg bg-[#0A0B0F] border border-[#1B1E26] px-2.5 py-1.5">
                <div className="text-[#8A92A2] font-bold">Base Guerrero</div>
                <div className="text-slate-200 font-black">
                  {effectiveStatsSummary.scaling.maxHp} HP ·{' '}
                  {effectiveStatsSummary.scaling.atk} ATK
                </div>
              </div>
              <div className="rounded-lg bg-[#0A0B0F] border border-[#2DD4BF]/30 px-2.5 py-1.5">
                <div className="text-teal-300 font-bold">
                  Equipo + Sets ({effectiveStatsSummary.activeSets.length})
                </div>
                <div className="text-teal-100 font-black">
                  +{effectiveStatsSummary.equipHp} HP · +{effectiveStatsSummary.equipAtk} ATK
                </div>
              </div>
            </div>

            {combatScaling.furyActive ? (
              <div className="flex flex-wrap items-center justify-between gap-1.5 rounded-xl border border-rose-500/45 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-extrabold text-rose-200 tabular-nums">
                <span className="inline-flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5 text-rose-400" />
                  Modo Furia +{combatScaling.furyAtkBonusPct}% ATK activo
                </span>
                <span className="text-rose-300">
                  ⏱️ {formatFuryCountdown(combatScaling.furyRemainingMs)}
                </span>
              </div>
            ) : (
              <p className="text-[10.5px] text-[#8A92A2]">
                Completa un entrenamiento en{' '}
                <strong className="text-slate-300">Entrenar</strong> para activar{' '}
                <strong className="text-rose-300">Modo Furia (+18% ATK por 6h)</strong>.
              </p>
            )}
          </div>

          {/* Resumen compacto de 3 métricas + enlace rápido a Entrenar */}
          <div className="mt-4 pt-3.5 border-t border-[#1B1E26] grid grid-cols-3 gap-2 text-center tabular-nums">
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
              <div className="text-sm font-black text-[#F97316]">
                🔥 {dailyStreak.currentStreak}
              </div>
              <div className="text-[10px] text-[#8A92A2]">
                {dailyStreak.currentStreak === 1 ? 'Día racha' : 'Días racha'}
              </div>
            </div>
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
              <div className="text-sm font-black text-[#FCA5A5]">
                {user.workoutsDone || 0}
              </div>
              <div className="text-[10px] text-[#8A92A2]">Entrenos</div>
            </div>
            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
              <div className="text-sm font-black text-[#FACC15]">
                {globalRecordsCount}
              </div>
              <div className="text-[10px] text-[#8A92A2]">PRs activos</div>
            </div>
          </div>

          {/* Resumen Global de Atleta + Tarjeta PNG + Sets rápidos */}
          <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-left">
            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#FACC15]">
                    Balance global de atleta
                  </div>
                  <div className="text-[11px] text-slate-300 tabular-nums font-bold">
                    {athleteBalance.totalTons} t totales · {athleteBalance.totalEffectiveSets} series efectivas
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadProfileCard}
                  className="min-h-[30px] px-2.5 rounded-lg border border-[#FACC15]/45 bg-[#FACC15]/10 text-[#FDE047] hover:bg-[#FACC15]/20 text-[10px] font-black inline-flex items-center gap-1 shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>Perfil PNG</span>
                </button>
              </div>
              <div className="space-y-1.5">
                {athleteBalance.groups.map((g) => (
                  <div key={g.key} className="space-y-0.5 text-[10px] tabular-nums">
                    <div className="flex justify-between text-slate-300">
                      <span className="font-bold">{g.label}</span>
                      <span className="font-black" style={{ color: g.color }}>
                        {g.sets} series
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#151A26] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${g.sets > 0 ? Math.max(6, g.pct) : 0}%`,
                          backgroundColor: g.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 space-y-2 flex flex-col justify-between">
              <div className="space-y-1">
                <div className="text-[10px] font-black uppercase tracking-wider text-teal-300">
                  Sets rápidos (Loadouts)
                </div>
                <p className="text-[10.5px] text-slate-400">
                  Guarda y aplica al instante tu equipo y mascota para Torre, Salas o PvP.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([
                  { id: 'torre' as LoadoutSlotId, title: 'Torre' },
                  { id: 'salas' as LoadoutSlotId, title: 'Salas' },
                  { id: 'pvp' as LoadoutSlotId, title: 'PvP' },
                ]).map((slot) => {
                  const saved = savedLoadouts[slot.id];
                  return (
                    <div
                      key={slot.id}
                      className="rounded-lg border border-[#1D2433] bg-[#0B0F17] p-2 flex flex-col gap-1.5"
                    >
                      <div className="text-[10.5px] font-black text-slate-200 text-center">
                        {slot.title}
                      </div>
                      <button
                        type="button"
                        disabled={!saved}
                        onClick={() => applyLoadout(slot.id)}
                        className={`min-h-[26px] rounded-md text-[10px] font-black border transition ${
                          saved
                            ? 'bg-teal-500/20 border-teal-400/50 text-teal-200 hover:bg-teal-500/30'
                            : 'bg-[#07080B] border-[#1B1E26] text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        Aplicar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = saveEquipmentLoadout(user.username, slot.id, user);
                          setSavedLoadouts(next);
                          setLoadoutNotice(`💾 ${slot.title} guardado con tu equipo actual.`);
                          window.setTimeout(() => setLoadoutNotice(null), 2400);
                        }}
                        className="min-h-[24px] rounded-md bg-[#121723] border border-[#242C3F] text-[9.5px] font-bold text-slate-300 hover:text-white"
                      >
                        {saved ? 'Actualizar' : 'Guardar'}
                      </button>
                    </div>
                  );
                })}
              </div>
              {loadoutNotice && (
                <div className="text-[10.5px] font-bold text-emerald-300">{loadoutNotice}</div>
              )}
            </div>
          </div>

          {/* Temas Dinámicos y Preferencias Visuales */}
          <VisualPreferencesPanel user={user} />

          <div
            className={`mt-2.5 rounded-xl border px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] ${
              todaySessionBonus.active
                ? 'bg-[#0B1715] border-emerald-500/45 text-emerald-200'
                : 'bg-[#07080B] border-[#1B1E26] text-[#94A3B8]'
            }`}
          >
            <div className="min-w-0 flex-1">
              <span className="font-black">
                {todaySessionBonus.active ? todaySessionBonus.shortBadge : '⚡ Bonus diario de entreno'}
              </span>
              <span className="block text-[10px] opacity-85 mt-0.5">
                {todaySessionBonus.detailLabel}
              </span>
            </div>
            {equippedStreakImpact && (
              <span
                className="px-2 py-0.5 rounded-lg border text-[10px] font-black shrink-0"
                style={{
                  borderColor: `${equippedStreakImpact.accentColor}66`,
                  color: equippedStreakImpact.accentColor,
                  backgroundColor: '#0A0D14',
                }}
              >
                {equippedStreakImpact.icon} {equippedStreakImpact.label}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Navegación clara por sub-secciones */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl af-card">
        {(
          [
            { id: 'all', label: 'Vista completa' },
            { id: 'phases', label: 'Fases y Técnicas' },
            { id: 'gear', label: 'Equipo y Mascotas' },
            { id: 'profile', label: 'Perfil y Constancia' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-active={activeSection === tab.id ? 'true' : 'false'}
            onClick={() => setActiveSection(tab.id)}
            className="af-tab-btn min-h-[40px] px-2 rounded-xl text-[11px] sm:text-xs font-black text-center truncate"
          >
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* SECCIÓN FASES Y TRANSFORMACIONES */}
      {(activeSection === 'all' || activeSection === 'phases') && (
        <div id="guerrero-fases" className="space-y-4">
          <section className="af-card rounded-2xl p-4 sm:p-5">
            <PhaseMovesetPreview moveset={activeMoveset} stageIndex={st.stageIndex} />
            {trainingBonus.badgeLabel && (
              <div className="mt-2.5 text-[11px] font-bold text-[#FACC15] text-center tabular-nums">
                🔥 Bono de entreno PvP: {trainingBonus.badgeLabel} · +
                {trainingBonus.bonusAura}% {activeMoveset.energy.shortName} inicial · +
                {trainingBonus.ultBoostPct}% daño en Definitiva
              </div>
            )}
          </section>

          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-extrabold text-[#F1F5F9]">
                Línea Evolutiva de {ch.name}
              </h3>
              <span className="text-xs text-[#8A92A2] tabular-nums">
                {ch.stages.length} fases · {charPhaseTier.tierLabel} · Valor 🪙 {charShopCost.toLocaleString('es-AR')}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ch.stages.map((s, idx) => {
                const unlocked = st.effectiveLevel >= s.levelReq;
                const isCurrent = st.stageName === s.phase;
                const stageAccent = getPhaseVisualProfile(
                  ch.id,
                  s.phase,
                  s.levelReq
                ).auraColor;
                return (
                  <div
                    key={`${s.levelReq}_${s.phase}`}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border transition-opacity ${
                      unlocked ? 'opacity-100' : 'opacity-55'
                    }`}
                    style={{
                      borderColor: isCurrent
                        ? stageAccent
                        : unlocked
                          ? 'rgba(34,197,94,0.35)'
                          : '#1B1E26',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <CharacterAvatar
                        charId={ch.id}
                        stageName={s.phase}
                        level={s.levelReq}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div
                          className="text-sm font-bold truncate"
                          style={{ color: isCurrent ? stageAccent : '#F1F5F9' }}
                        >
                          Fase {idx + 1}: {s.phase}
                        </div>
                        <div className="text-xs text-[#8A92A2] tabular-nums">
                          Requisito: Nivel {s.levelReq}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-xs font-bold whitespace-nowrap shrink-0 tabular-nums ${
                        isCurrent
                          ? 'text-[#FACC15]'
                          : unlocked
                            ? 'text-[#22C55E]'
                            : 'text-[#8A92A2]'
                      }`}
                    >
                      {isCurrent
                        ? '⚡ Activa'
                        : unlocked
                          ? '✓ Lista'
                          : `🔒 Nv.${s.levelReq}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECCIÓN EQUIPO (CHIPS COMPACTOS 9 SLOTS) Y MASCOTAS */}
      {(activeSection === 'all' || activeSection === 'gear') && (
        <div className="space-y-4">
          <section
            id="guerrero-equipo"
            className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#F1F5F9]">
                  Equipamiento del Guerrero (9 Slots)
                </h3>
                <p className="text-xs text-[#8A92A2]">
                  Toca cualquier slot para inspeccionar piezas o cambiar equipo ({ownedAccessoryIds.length}/{ANIME_ACCESSORIES.length} en colección · {equippedAccessories.length}/9 equipados).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onEquipBestAccessories && ownedAccessoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onEquipBestAccessories()}
                    className="min-h-[34px] px-3 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-black text-amber-200 inline-flex items-center gap-1"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Equipar mejor</span>
                  </button>
                )}
                {onOpenShop && (
                  <button
                    type="button"
                    onClick={() => onOpenShop('equipamiento')}
                    className="min-h-[34px] px-3 rounded-lg af-crimson-btn text-[11px] font-black text-white"
                  >
                    Tienda de Equipo
                  </button>
                )}
              </div>
            </div>

            {/* Cuadrícula compacta 3x3 clicable */}
            <div className="grid grid-cols-3 gap-2">
              {ACCESSORY_SLOT_ORDER.map((slot) => {
                const slotKey = getAccessorySlotKey(slot);
                const eqDef = getAccessoryById(user.equippedAccessories?.[slotKey]);
                const mastery = eqDef ? getAccessoryMasteryLevel(user, eqDef.id) : 0;
                const slotOwnedCount = ANIME_ACCESSORIES.filter(
                  (a) => a.slot === slot && ownedSet.has(a.id)
                ).length;

                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSelectedSlotModal(slot)}
                    className="rounded-xl border border-[#1B1E26] hover:border-[#E62129]/60 bg-[#07080B] px-2.5 py-2 text-left transition-all flex flex-col justify-between gap-1"
                    style={
                      eqDef ? { borderColor: `${eqDef.accentColor}66` } : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[10px] font-extrabold text-[#94A3B8] truncate">
                        {ACCESSORY_SLOT_ICONS[slot]} {ACCESSORY_SLOT_SHORT_LABELS[slot]}
                      </span>
                      {slotOwnedCount > 0 && (
                        <span className="text-[9px] font-black px-1 py-0.2 rounded bg-[#101218] text-[#94A3B8] shrink-0">
                          {slotOwnedCount}
                        </span>
                      )}
                    </div>
                    <div
                      className="text-[11px] font-black truncate"
                      style={{ color: eqDef ? eqDef.accentColor : '#64748B' }}
                    >
                      {eqDef ? `${eqDef.icon} ${eqDef.name}` : 'Sin equipar'}
                    </div>
                    <div className="text-[9.5px] text-[#64748B] truncate">
                      {eqDef
                        ? mastery > 0
                          ? `★ Nv.${mastery}`
                          : eqDef.setName
                        : 'Tocar para equipar'}
                    </div>
                  </button>
                );
              })}
            </div>

            {accessorySummary.equippedList.length > 0 && (
              <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-teal-300">
                    Bonos activos · Poder {accessorySummary.powerScore}
                  </span>
                  {accessorySummary.activeSynergiesCount > 0 && (
                    <span className="font-black text-amber-300">
                      ✨ {accessorySummary.activeSynergiesCount} sinergia
                      {accessorySummary.activeSynergiesCount === 1 ? '' : 's'} de set
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-1">
                  {formatAccessoryStatChips(accessorySummary.totalStats, 9).map(
                    (chip) => (
                      <span
                        key={chip}
                        className="px-1.5 py-0.5 rounded bg-teal-500/10 border border-teal-400/35 text-[10px] font-black text-teal-200 tabular-nums"
                      >
                        {chip}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}
          </section>

          <section
            id="guerrero-mascotas"
            className="af-forge-surface rounded-2xl p-4 sm:p-5 space-y-3"
          >
            {onOpenShop && (
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1B1E26]">
                <span className="text-xs font-bold text-[#94A3B8]">
                  ¿Buscas nuevas mascotas chibi 3D?
                </span>
                <button
                  type="button"
                  onClick={() => onOpenShop('sobres')}
                  className="min-h-[40px] px-3.5 rounded-xl af-crimson-btn af-cta-sheen text-xs font-black text-white"
                >
                  Abrir Sobres en Tienda →
                </button>
              </div>
            )}
            <PetPackOpenerSection
              user={user}
              onEquipPet={onEquipPet}
              onToggleFavoritePet={onToggleFavoritePet}
              title="Mascotas y Colección Activa"
              subtitle="Equipa tu mascota favorita o alterna por rol y favoritos sin salir del guerrero."
              showCollectionGrid={true}
            />
          </section>
        </div>
      )}

      {/* SECCIÓN PERFIL, RECOMPENSAS POR CONSTANCIA Y RESPALDO */}
      {(activeSection === 'all' || activeSection === 'profile') && (
        <div id="guerrero-perfil" className="space-y-4">
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#F1F5F9]">
                  🏅 Recompensas por Constancia (Racha, Semana y PRs)
                </h3>
                <p className="text-xs text-[#8A92A2] tabular-nums">
                  Mejor racha:{' '}
                  <strong className="text-[#F97316]">{streakStats.bestStreak}d</strong> ·
                  Semana:{' '}
                  <strong className="text-[#2DD4BF]">{streakStats.weeklyWorkouts}</strong> ·
                  PRs:{' '}
                  <strong className="text-[#FACC15]">{streakStats.prCount}</strong> ·
                  Entrenos:{' '}
                  <strong className="text-[#FCA5A5]">{streakStats.workoutsDone}</strong> ·
                  Desbloqueadas:{' '}
                  <strong className="text-[#22C55E]">
                    {unlockedStreakRewardsCount}/{STREAK_REWARDS_CATALOG.length}
                  </strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todas' },
                  { id: 'frame', label: 'Marcos' },
                  { id: 'aura', label: 'Auras' },
                  { id: 'title', label: 'Títulos' },
                  { id: 'impact', label: 'Impactos' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStreakRewardFilter(tab.id)}
                  className={`min-h-[34px] px-1.5 rounded-lg border text-[10.5px] font-bold transition-colors truncate ${
                    streakRewardFilter === tab.id
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-0.5">
              {STREAK_REWARDS_CATALOG.filter(
                (r) =>
                  streakRewardFilter === 'all' || r.category === streakRewardFilter
              ).map((reward) => {
                const unlocked = isStreakRewardUnlocked(reward, user);
                const slot: 'frameId' | 'streakAuraId' | 'streakTitleId' | 'streakImpactId' =
                  reward.category === 'frame'
                    ? 'frameId'
                    : reward.category === 'aura'
                      ? 'streakAuraId'
                      : reward.category === 'impact'
                        ? 'streakImpactId'
                        : 'streakTitleId';
                const isEquipped = user.equippedCosmetics?.[slot] === reward.id;
                const catLabel =
                  reward.category === 'frame'
                    ? 'Marco'
                    : reward.category === 'aura'
                      ? 'Aura'
                      : reward.category === 'impact'
                        ? 'Impacto'
                        : 'Título';

                return (
                  <div
                    key={reward.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2 ${
                      unlocked ? 'bg-[#07080B]' : 'bg-[#050608] opacity-65'
                    }`}
                    style={{
                      borderColor: isEquipped
                        ? reward.accentColor
                        : unlocked
                          ? `${reward.accentColor}44`
                          : '#1B1E26',
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A92A2]">
                          {catLabel}
                        </div>
                        <div
                          className="text-xs font-black truncate mt-0.5"
                          style={{ color: unlocked ? reward.accentColor : '#94A3B8' }}
                        >
                          {reward.icon} {reward.name}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded border shrink-0 ${
                          isEquipped
                            ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                            : unlocked
                              ? 'bg-[#101218] border-[#22C55E]/40 text-[#22C55E]'
                              : 'bg-[#101218] border-[#1B1E26] text-[#64748B]'
                        }`}
                      >
                        {isEquipped ? 'Equipada' : unlocked ? 'Lista' : 'Bloqueada'}
                      </span>
                    </div>

                    <p className="text-[11px] text-[#94A3B8] leading-snug">
                      {reward.description}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1B1E26]/70">
                      <span className="text-[10px] font-bold text-[#FACC15]">
                        {reward.requirementLabel}
                      </span>
                      {unlocked && onEquipStreakCosmetic && (
                        <button
                          type="button"
                          onClick={() =>
                            onEquipStreakCosmetic(slot, isEquipped ? null : reward.id)
                          }
                          className={`min-h-[28px] px-2.5 rounded-lg text-[10px] font-black shrink-0 transition-colors ${
                            isEquipped
                              ? 'bg-[#101218] border border-[#1B1E26] text-slate-300 hover:text-white'
                              : 'af-crimson-btn text-white'
                          }`}
                        >
                          {isEquipped ? 'Quitar' : 'Equipar'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {user.profileSetup && (
            <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#F1F5F9]">
                  Ficha de Mi Usuario
                </h3>
                {onEditProfile && (
                  <button
                    type="button"
                    onClick={onEditProfile}
                    className="min-h-[34px] px-3 rounded-lg bg-[#180B0E] border border-[#E62129]/50 hover:border-[#E62129] text-xs font-bold text-[#FCA5A5] inline-flex items-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Editar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center tabular-nums">
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                  <div className="text-xs font-black text-[#F1F5F9]">
                    {user.profileSetup.age} años
                  </div>
                  <div className="text-[11px] text-[#8A92A2]">Edad</div>
                </div>
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                  <div className="text-xs font-black text-[#F1F5F9]">
                    {user.profileSetup.weightKg} kg
                  </div>
                  <div className="text-[11px] text-[#8A92A2]">Peso</div>
                </div>
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                  <div className="text-xs font-black text-[#F1F5F9]">
                    {user.profileSetup.heightCm} cm
                  </div>
                  <div className="text-[11px] text-[#8A92A2]">Altura</div>
                </div>
                <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-2.5">
                  <div className="text-xs font-black text-[#FACC15]">
                    {user.profileSetup.experienceValue} {user.profileSetup.experienceUnit}
                  </div>
                  <div className="text-[11px] text-[#8A92A2]">Experiencia</div>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {user.profileSetup.trainingStyles.map((styleId) => {
                  const found = TRAINING_STYLE_OPTIONS.find((o) => o.id === styleId);
                  return (
                    <span
                      key={styleId}
                      className="px-2.5 py-1 rounded-lg bg-[#07080B] border border-[#1B1E26] text-[11px] font-bold text-[#FACC15]"
                    >
                      {found ? `${found.icon} ${found.label}` : styleId}
                    </span>
                  );
                })}
              </div>
            </section>
          )}

          {/* Respaldo y Restauración JSON */}
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-[#F1F5F9]">
                  Respaldo y Restauración (JSON)
                </h3>
                <p className="text-xs text-[#8A92A2]">
                  Exporta tu progreso completo (rutinas, historial, equipo, Bilbo y misiones) o restaura un archivo validado.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      const jsonStr = buildUserBackupJson(user, activeWorkout || null);
                      const blob = new Blob([jsonStr], {
                        type: 'application/json',
                      });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `animefit_backup_${user.username}_${new Date().toISOString().slice(0, 10)}.json`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                      URL.revokeObjectURL(url);
                      saveLastBackupAt(user.username);
                      setBackupFeedback({
                        kind: 'ok',
                        text: '✅ Respaldo JSON descargado correctamente.',
                      });
                    } catch {
                      setBackupFeedback({
                        kind: 'err',
                        text: 'No se pudo generar el archivo de respaldo.',
                      });
                    }
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#180B0E] border border-[#E62129]/50 hover:border-[#E62129] text-[#FCA5A5] text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Exportar JSON
                </button>
                {onRestoreBackup && (
                  <>
                    <input
                      ref={backupFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        try {
                          const text = await file.text();
                          const check = validateUserBackupJson(text);
                          if (!check.ok) {
                            setBackupFeedback({
                              kind: 'err',
                              text: check.error,
                            });
                            return;
                          }
                          onRestoreBackup(check.payload);
                          setBackupFeedback({
                            kind: 'ok',
                            text: '✅ Respaldo JSON validado y restaurado.',
                          });
                        } catch {
                          setBackupFeedback({
                            kind: 'err',
                            text: 'No se pudo leer el archivo seleccionado. Tus datos siguen intactos.',
                          });
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => backupFileInputRef.current?.click()}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-emerald-400/45 hover:border-emerald-400 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Importar JSON
                    </button>
                  </>
                )}
              </div>
            </div>
            {backupFeedback && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                  backupFeedback.kind === 'ok'
                    ? 'bg-emerald-950/30 border-emerald-400/45 text-emerald-200'
                    : 'bg-rose-950/30 border-rose-500/45 text-rose-200'
                }`}
              >
                {backupFeedback.text}
              </div>
            )}
          </section>

          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-[#F1F5F9] truncate">
                Cuenta: {user.username}
              </div>
              <div className="text-xs text-[#8A92A2] truncate">{user.email}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={openPasswordModal}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#E62129]/60 text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#FCA5A5]" />
                Cambiar contraseña
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-[#FCA5A5] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Eliminar Cuenta
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Modal Inspector de Slot de Equipo */}
      <Modal
        open={selectedSlotModal !== null}
        title={
          selectedSlotModal
            ? `${ACCESSORY_SLOT_ICONS[selectedSlotModal]} ${ACCESSORY_SLOT_LABELS[selectedSlotModal]}`
            : ''
        }
        onClose={() => setSelectedSlotModal(null)}
        maxWidthClass="max-w-lg"
      >
        {selectedSlotModal && (
          <div className="space-y-3">
            <p className="text-xs text-[#94A3B8]">
              Rol táctico: <strong className="text-white">{ACCESSORY_SLOT_ROLES[selectedSlotModal]}</strong>
            </p>

            <div className="flex flex-wrap gap-2">
              {onEquipBestAccessories && modalOwnedForSelectedSlot.length > 0 && (
                <button
                  type="button"
                  onClick={() => onEquipBestAccessories(selectedSlotModal)}
                  className="min-h-[36px] px-3 rounded-xl border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-xs font-black text-amber-200 inline-flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  Equipar mejor en este slot
                </button>
              )}
              {onOpenShop && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSlotModal(null);
                    onOpenShop('equipamiento');
                  }}
                  className="min-h-[36px] px-3 rounded-xl af-crimson-btn text-xs font-black text-white"
                >
                  Ir a Tienda de Equipo →
                </button>
              )}
            </div>

            {modalOwnedForSelectedSlot.length === 0 ? (
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-4 text-center space-y-1.5">
                <p className="text-xs font-bold text-[#F1F5F9]">
                  No tienes piezas desbloqueadas en este slot todavía.
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  Consíguelas en Salas/Torre o directamente en Tienda · Equipo 9 Slots.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-0.5">
                {modalOwnedForSelectedSlot.map((acc) => {
                  const slotKey = getAccessorySlotKey(selectedSlotModal);
                  const currentEqId = user.equippedAccessories?.[slotKey];
                  const isEquipped = currentEqId === acc.id;
                  const mastery = getAccessoryMasteryLevel(user, acc.id);
                  const effStats = getEffectiveAccessoryStats(acc, mastery);
                  const currentEqDef = currentEqId ? getAccessoryById(currentEqId) : null;
                  const currentEqStats = currentEqDef
                    ? getEffectiveAccessoryStats(
                        currentEqDef,
                        getAccessoryMasteryLevel(user, currentEqDef.id)
                      )
                    : null;
                  const chips = formatAccessoryStatChips(effStats, 6);
                  const deltas: Array<{ label: string; diff: number }> = [];
                  if (!isEquipped && currentEqStats) {
                    const atkDiff = Math.round((effStats.atk || 0) - (currentEqStats.atk || 0));
                    const hpDiff = Math.round((effStats.hp || 0) - (currentEqStats.hp || 0));
                    const defDiff = Math.round((effStats.def || 0) - (currentEqStats.def || 0));
                    if (atkDiff !== 0) deltas.push({ label: 'ATK', diff: atkDiff });
                    if (hpDiff !== 0) deltas.push({ label: 'HP', diff: hpDiff });
                    if (defDiff !== 0) deltas.push({ label: 'DEF', diff: defDiff });
                  }
                  return (
                    <div
                      key={acc.id}
                      className={`rounded-xl border p-3 flex flex-col gap-2 bg-[#07080B] ${
                        isEquipped ? 'border-emerald-500/60' : 'border-[#1B1E26]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-bold text-[#94A3B8]">
                            {acc.setName} {mastery > 0 ? `· ★ Maestría Nv.${mastery}` : ''}
                          </div>
                          <div
                            className="text-sm font-black truncate"
                            style={{ color: acc.accentColor }}
                          >
                            {acc.icon} {acc.name}
                          </div>
                        </div>

                        {onEquipAccessory && (
                          <button
                            type="button"
                            onClick={() =>
                              onEquipAccessory(isEquipped ? null : acc.id, slotKey)
                            }
                            className={`min-h-[34px] px-3 rounded-xl text-xs font-black shrink-0 ${
                              isEquipped
                                ? 'bg-[#101218] border border-emerald-500/50 text-emerald-300'
                                : 'af-crimson-btn text-white'
                            }`}
                          >
                            {isEquipped ? 'Quitar' : 'Equipar'}
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1">
                        {chips.map((c) => (
                          <span
                            key={c}
                            className="px-1.5 py-0.5 rounded bg-[#101218] border border-[#1B1E26] text-[10px] font-bold text-teal-200"
                          >
                            {c}
                          </span>
                        ))}
                        {deltas.map((d) => (
                          <span
                            key={d.label}
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-black tabular-nums ${
                              d.diff > 0
                                ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300'
                                : 'bg-rose-500/15 border-rose-400/45 text-rose-300'
                            }`}
                          >
                            {d.diff > 0 ? `↑ +${d.diff}` : `↓ ${d.diff}`} {d.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={passwordModalOpen}
        title="Cambiar Contraseña"
        onClose={() => {
          if (!savingPassword) setPasswordModalOpen(false);
        }}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Nueva contraseña
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={newPassInput}
              onChange={(e) => setNewPassInput(e.target.value)}
              placeholder="Mínimo 3 caracteres"
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#8A92A2] mb-1.5">
              Confirmar nueva contraseña
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassInput}
              onChange={(e) => setConfirmPassInput(e.target.value)}
              placeholder="Repite tu nueva contraseña"
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#E62129]"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="self-start text-xs font-semibold text-[#8A92A2] hover:text-[#F1F5F9] inline-flex items-center gap-1.5 min-h-[32px]"
          >
            {showPasswords ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                Ocultar contraseñas
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                Mostrar contraseñas
              </>
            )}
          </button>

          {passwordError && (
            <div
              role="alert"
              className="rounded-xl bg-[#EF4444]/12 border border-[#EF4444]/35 px-3 py-2 text-xs font-semibold text-[#FCA5A5]"
            >
              {passwordError}
            </div>
          )}

          <div className="flex gap-2 justify-end pt-1">
            <button
              type="button"
              disabled={savingPassword}
              onClick={() => setPasswordModalOpen(false)}
              className="min-h-[42px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={savingPassword}
              className="min-h-[42px] px-4 rounded-xl af-crimson-btn text-white text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5" />
              {savingPassword ? 'Guardando...' : 'Guardar contraseña'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmDeleteOpen}
        title="Eliminar Cuenta"
        onClose={() => setConfirmDeleteOpen(false)}
      >
        <p className="text-sm text-[#8A92A2]">
          ¿Seguro que deseas eliminar la cuenta{' '}
          <strong className="text-[#F1F5F9]">{user.username}</strong>? Se borrarán tus
          rutinas, XP y récords en este dispositivo y podrás registrarte nuevamente.
        </p>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(false)}
            className="min-h-[42px] px-4 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              setConfirmDeleteOpen(false);
              onDeleteAccount();
            }}
            className="min-h-[42px] px-4 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/35 text-xs font-bold text-[#FCA5A5]"
          >
            Sí, eliminar cuenta
          </button>
        </div>
      </Modal>
    </div>
  );
}
