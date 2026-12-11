import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Pencil,
  Search,
  ShieldCheck,
  Store,
  Target,
  Trash2,
  Upload,
  Wand2,
} from 'lucide-react';
import { AccessorySlot, ActiveWorkout, UserProfile } from '../types/animefit';
import {
  ACCESSORY_SLOT_ICONS,
  ACCESSORY_SLOT_LABELS,
  ACCESSORY_SLOT_ORDER,
  ACCESSORY_SLOT_ROLES,
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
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
import { getShopItemById, getUnlockedCharacterIds } from '../data/shopCatalog';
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
  formatDuration,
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
import { loadDailyMissionsState } from '../utils/dailyMissions';
import { CharacterAvatar } from './CharacterAvatar';
import { Modal } from './Modal';
import {
  PetPackOpenerSection,
  type PetPackOpenResult,
  type PetPackOption,
} from './PetPackOpenerSection';
import { PhaseMovesetPreview } from './PhaseMovesetPreview';
import { WeeklySundaySummaryCard } from './WeeklySundaySummary';
import { WeeklyVolumeChart } from './WeeklyVolumeChart';
import { getTodayWellnessLog } from './WellnessTrackerSection';

interface CharacterTabProps {
  user: UserProfile;
  activeWorkout?: ActiveWorkout | null;
  onDeleteAccount: () => void;
  onChangePassword: (
    newPassword: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onEditProfile?: () => void;
  onOpenShop?: () => void;
  onEquipAccessory?: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onEquipStreakCosmetic?: (
    slot: 'frameId' | 'streakAuraId' | 'streakTitleId',
    rewardId: string | null
  ) => void;
  onRestoreBackup?: (payload: AnimeFitUserBackupPayload) => boolean | void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackOption['id']) => PetPackOpenResult | null | void;
}

export function CharacterTab({
  user,
  activeWorkout = null,
  onDeleteAccount,
  onChangePassword,
  onEditProfile,
  onOpenShop,
  onEquipAccessory,
  onEquipBestAccessories,
  onEquipStreakCosmetic,
  onRestoreBackup,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
}: CharacterTabProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [recordsSearch, setRecordsSearch] = useState('');
  const [activeSection, setActiveSection] = useState<
    'all' | 'combat' | 'progress' | 'profile'
  >('all');
  const [streakRewardFilter, setStreakRewardFilter] = useState<
    'all' | StreakRewardCategory
  >('all');
  const [backupFeedback, setBackupFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);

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
  const dailyMissionsSnapshot = useMemo(
    () => loadDailyMissionsState(user.username),
    [user.username, user.workoutsDone, user.roomBestFloor, user.secondaryCoins]
  );

  useEffect(() => {
    if (!user.furyMode?.expiresAt || user.furyMode.expiresAt <= Date.now()) return;
    const t = window.setInterval(() => setNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [user.furyMode?.expiresAt]);

  const lv = getLevelInfo(user.xp);
  const st = getActiveCharacterStage(user);
  const ch = st.char;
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
  const globalRecords = getGlobalDisplayRecords(user);
  const filteredGlobalRecords = useMemo(() => {
    const q = recordsSearch.trim().toLowerCase();
    if (!q) return globalRecords;
    return globalRecords.filter((rec) => rec.name.toLowerCase().includes(q));
  }, [globalRecords, recordsSearch]);
  const hasNewShopContent = Boolean(
    (user.newContentIndicators?.chars?.length || 0) > 0 ||
      (user.newContentIndicators?.items?.length || 0) > 0 ||
      (user.newContentIndicators?.accessories?.length || 0) > 0
  );
  const history = (user.history || []).slice().reverse().slice(0, 10);
  const todayWellness = getTodayWellnessLog(user);
  const coins = Math.max(0, Math.floor(Number(user.coins || 0)));
  const secondaryCoins = Math.max(0, Math.floor(Number(user.secondaryCoins || 0)));
  const ownedAccessoryIds = getOwnedAccessoryIds(user);
  const equippedAccessories = getEquippedAccessoriesList(user.equippedAccessories);
  const accessorySummary = useMemo(
    () => computeAccessoryLoadoutSummary(user.equippedAccessories, user),
    [user]
  );
  const roomBestFloor = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const roomBossMilestones = Array.isArray(user.roomBossMilestonesDefeated)
    ? [...user.roomBossMilestonesDefeated].sort((a, b) => a - b)
    : [];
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
  const heroFrameVisual = getProfileFrameVisual(user.equippedCosmetics?.frameId);
  const streakStats = getStreakProgressStats(user);
  const unlockedStreakRewardsCount = STREAK_REWARDS_CATALOG.filter((r) =>
    isStreakRewardUnlocked(r, user)
  ).length;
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

  return (
    <div className="flex flex-col gap-5">
      <section
        className="rounded-2xl border p-6 text-center bg-[radial-gradient(circle_at_50%_14%,rgba(230,33,41,0.14),#090B10_72%)] shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
        style={{ borderColor: ringAccent ? `${ringAccent}77` : 'rgba(230,33,41,0.5)' }}
      >
        <div
          className="relative w-36 h-36 mx-auto mb-3 rounded-3xl flex items-center justify-center border-[3px] bg-[#030406] aura-pulse"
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
        <div
          className="text-base font-extrabold mt-1"
          style={{ color: ringAccent }}
        >
          ⚡ {st.stageName}{' '}
          <span className="text-xs font-bold text-[#8A92A2] tabular-nums">
            (Fase {st.stageIndex + 1}/{ch.stages.length})
          </span>
        </div>

        {equippedAccessories.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
            {equippedAccessories.map((acc) => (
              <span
                key={acc.id}
                className="px-2.5 py-0.5 rounded-lg border text-[11px] font-bold bg-[#07080B]"
                style={{
                  borderColor: `${acc.accentColor}55`,
                  color: acc.accentColor,
                }}
              >
                {acc.icon} {acc.name}
              </span>
            ))}
          </div>
        )}

        {onOpenShop && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={onOpenShop}
              className="inline-flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs font-black text-amber-300 transition tabular-nums"
            >
              <Store className="w-3.5 h-3.5" />
              <span>Tienda · 🪙 {coins.toLocaleString('es-ES')}</span>
              <span className="text-slate-400 font-semibold">· {unlockedCharsCount} guerreros</span>
              {hasNewShopContent && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-black text-emerald-300">
                  ¡Nuevo!
                </span>
              )}
            </button>
            <div
              className="inline-flex items-center gap-1.5 rounded-xl border bg-[#07080B] px-3 py-2 text-xs font-black tabular-nums"
              style={{
                borderColor: `${SECONDARY_CURRENCY_COLOR}55`,
                color: SECONDARY_CURRENCY_COLOR,
              }}
            >
              <span>{SECONDARY_CURRENCY_ICON}</span>
              <span>
                {secondaryCoins.toLocaleString('es-ES')} {SECONDARY_CURRENCY_NAME}
              </span>
              {roomBestFloor > 0 && (
                <span className="text-slate-400 font-semibold">
                  · Sala {roomBestFloor}
                </span>
              )}
            </div>
          </div>
        )}

        <div className="max-w-md mx-auto mt-4">
          <div className="flex items-center justify-between text-xs font-bold tabular-nums">
            <span className="text-[#FACC15]">Nivel {lv.level}</span>
            <span className="text-[#8A92A2]">
              {lv.currentXp} / {lv.neededXp} XP · Total {lv.totalXp} XP
            </span>
          </div>
          <div className="h-3 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden my-2">
            <div
              className="h-full bg-gradient-to-r from-[#38BDF8] to-[#FACC15] transition-all duration-300"
              style={{ width: `${lv.pct}%` }}
            />
          </div>
          <p className="text-xs text-[#8A92A2]">
            {st.nextStage ? (
              <>
                Siguiente evolución:{' '}
                <strong className="text-[#38BDF8]">{st.nextStage.phase}</strong>{' '}
                al Nivel{' '}
                <strong className="text-[#F1F5F9] tabular-nums">
                  {st.nextStage.levelReq}
                </strong>
              </>
            ) : (
              <>👑 ¡Has alcanzado la transformación definitiva de {ch.name}!</>
            )}
          </p>
        </div>

        {/* Insignia / sello de Día cumplido y constancia */}
        <div className="max-w-md mx-auto mt-3.5">
          {dailyStreak.trainedToday ? (
            <div className="rounded-2xl border border-[#22C55E]/50 bg-gradient-to-r from-[#062E1B]/80 via-[#071A14]/90 to-[#0B1726]/80 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left shadow-[0_0_20px_rgba(34,197,94,0.16)]">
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
                    {dailyStreak.currentStreak >= 2 &&
                    dailyStreak.currentStreak % 2 === 0
                      ? '¡Racha par activa! Cofre Bueno de 2 días desbloqueado hoy.'
                      : dailyStreak.currentStreak === 1
                      ? 'Rutina sellada hoy · 1 día más para ganar Cofre Bueno.'
                      : `Constancia firme · ${user.workoutsDone || 0} entrenos y ${unlockedStreakRewardsCount} hitos.`}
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
                    ? `Racha vigente: ${dailyStreak.currentStreak}d · Al cerrar tu rutina sellas el día.`
                    : 'Cierra tu entrenamiento completo para encender el sello de Día cumplido.'}
                </p>
              </div>
            </div>
          )}
        </div>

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
                <span className="text-sky-300">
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
                {effectiveStatsSummary.scaling.maxHp} HP · {effectiveStatsSummary.scaling.atk} ATK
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
              Completa un entrenamiento en <strong className="text-slate-300">Entrenar</strong> para activar <strong className="text-rose-300">Modo Furia (+18% ATK por 6h)</strong>.
            </p>
          )}
        </div>

        <div className="mt-4 pt-3.5 border-t border-[#1B1E26] grid grid-cols-3 sm:grid-cols-5 gap-2 text-center tabular-nums">
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
            <div className="text-sm font-black text-[#F97316]">
              🔥 {dailyStreak.currentStreak}
            </div>
            <div className="text-[10px] text-[#8A92A2]">
              {dailyStreak.currentStreak === 1 ? 'Día racha' : 'Días racha'}
            </div>
          </div>
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
            <div className="text-sm font-black text-[#38BDF8]">
              {user.workoutsDone || 0}
            </div>
            <div className="text-[10px] text-[#8A92A2]">Entrenos</div>
          </div>
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
            <div className="text-sm font-black text-[#FACC15]">
              {globalRecords.length}
            </div>
            <div className="text-[10px] text-[#8A92A2]">PRs</div>
          </div>
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2">
            <div className="text-sm font-black text-[#38BDF8]">
              {todayWellness.steps.toLocaleString('es-ES')}
            </div>
            <div className="text-[10px] text-[#8A92A2]">Pasos hoy</div>
          </div>
          <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] px-2 py-2 col-span-2 sm:col-span-1">
            <div className="text-sm font-black text-[#3B82F6]">
              {todayWellness.sleepHours}h
            </div>
            <div className="text-[10px] text-[#8A92A2]">Sueño hoy</div>
          </div>
        </div>
      </section>

      {/* Quick Section Filter Tabs for Guerrero */}
      <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[#080A10] border border-[#1E2432]">
        {(
          [
            { id: 'all', label: 'Todo' },
            { id: 'combat', label: 'Fases y Equipo' },
            { id: 'progress', label: 'Progreso' },
            { id: 'profile', label: 'Perfil' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSection(tab.id)}
            className={`min-h-[40px] px-1.5 rounded-xl text-[11px] sm:text-xs font-black transition-all text-center whitespace-nowrap ${
              activeSection === tab.id
                ? 'bg-[#E62129] text-white shadow-[0_0_12px_rgba(230,33,41,0.3)]'
                : 'text-[#8A92A2] hover:text-[#F1F5F9] hover:bg-[#10141E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {(activeSection === 'all' || activeSection === 'combat') && (
        <>
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
            <PhaseMovesetPreview moveset={activeMoveset} stageIndex={st.stageIndex} />
            {trainingBonus.badgeLabel && (
              <div className="mt-2.5 text-[11px] font-bold text-[#FACC15] text-center tabular-nums">
                🔥 Bono de entreno PvP: {trainingBonus.badgeLabel} · +
                {trainingBonus.bonusAura}% {activeMoveset.energy.shortName} inicial · +
                {trainingBonus.ultBoostPct}% daño en Definitiva
              </div>
            )}
          </section>

          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#F1F5F9]">
                  Equipo Anime (9 Slots) & Torre de Salas
                </h3>
                <p className="text-xs text-[#8A92A2]">
                  Colección: {ownedAccessoryIds.length}/{ANIME_ACCESSORIES.length} · Equipados:{' '}
                  <strong className="text-white">{equippedAccessories.length}/9</strong> · Mejor sala:{' '}
                  <strong className="text-[#2DD4BF]">
                    {roomBestFloor > 0 ? `Sala ${roomBestFloor}` : 'Sin iniciar'}
                  </strong>
                  {roomBossMilestones.length > 0 && (
                    <span className="ml-1.5 text-amber-300">
                      · Jefes: {roomBossMilestones.map((m) => `S.${m}`).join(', ')}
                    </span>
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onEquipBestAccessories && ownedAccessoryIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onEquipBestAccessories()}
                    className="min-h-[32px] px-2.5 rounded-lg border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-black text-amber-200 inline-flex items-center gap-1"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Equipar mejor</span>
                  </button>
                )}
                <span
                  className="text-xs font-black tabular-nums px-2.5 py-1 rounded-lg border bg-[#07080B]"
                  style={{
                    borderColor: `${SECONDARY_CURRENCY_COLOR}44`,
                    color: SECONDARY_CURRENCY_COLOR,
                  }}
                >
                  {SECONDARY_CURRENCY_ICON} {secondaryCoins.toLocaleString('es-ES')}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {ACCESSORY_SLOT_ORDER.map((slot) => {
                const slotKey = getAccessorySlotKey(slot);
                const eqDef = getAccessoryById(user.equippedAccessories?.[slotKey]);
                const mastery = eqDef ? getAccessoryMasteryLevel(user, eqDef.id) : 0;
                const statChips = eqDef
                  ? formatAccessoryStatChips(
                      getEffectiveAccessoryStats(eqDef, mastery),
                      4
                    )
                  : [];

                return (
                  <div
                    key={slot}
                    className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2.5 flex flex-col justify-between gap-1.5"
                    style={
                      eqDef ? { borderColor: `${eqDef.accentColor}44` } : undefined
                    }
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-[#8A92A2] truncate">
                          {ACCESSORY_SLOT_ICONS[slot]} {ACCESSORY_SLOT_LABELS[slot]}
                        </div>
                        <div
                          className="text-xs font-black truncate mt-0.5"
                          style={{ color: eqDef ? eqDef.accentColor : '#64748B' }}
                        >
                          {eqDef ? `${eqDef.icon} ${eqDef.name}` : 'Sin equipar'}
                        </div>
                        {eqDef ? (
                          <div className="text-[10px] text-slate-400 truncate">
                            {eqDef.setName}
                            {mastery > 0 ? ` · ★ Nv.${mastery}` : ''}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500 truncate">
                            {ACCESSORY_SLOT_ROLES[slot]}
                          </div>
                        )}
                      </div>
                      {eqDef && onEquipAccessory && (
                        <button
                          type="button"
                          onClick={() => onEquipAccessory(null, slotKey)}
                          className="text-[10px] font-bold px-2 py-1 rounded-md border border-[#1B1E26] bg-[#101218] text-slate-300 hover:text-white shrink-0"
                        >
                          Quitar
                        </button>
                      )}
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

            {accessorySummary.equippedList.length > 0 && (
              <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3 py-2.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-black text-teal-300">
                    Bonos activos de Equipo · Poder {accessorySummary.powerScore}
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
                {effectiveStatsSummary.activeSets.length > 0 && (
                  <div className="pt-1.5 border-t border-[#151822] flex flex-wrap gap-1.5">
                    {effectiveStatsSummary.activeSets.map((sb) => (
                      <span
                        key={sb.set.id}
                        className="px-2 py-0.5 rounded-lg bg-amber-500/12 border border-amber-400/35 text-[10px] font-black text-amber-200"
                      >
                        {sb.set.icon} {sb.set.name} ({sb.count}p):{' '}
                        {sb.activeTiers.map((t) => t.label).join(' · ')}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="bg-[#0A0B0F] border border-[#E62129]/35 rounded-2xl p-4 sm:p-5">
            <PetPackOpenerSection
              user={user}
              onEquipPet={onEquipPet}
              onToggleFavoritePet={onToggleFavoritePet}
              onOpenPetPack={onOpenPetPack}
              title="Mascotas Equipadas y Sobres de Compañeros"
              subtitle="Equipa tu mascota favorita o abre sobres Despertar Chibi, Torre y Clásicos."
            />
          </section>
        </>
      )}

      {(activeSection === 'all' || activeSection === 'progress') && (
        <>
          <section className="bg-[#0A0B0F] border border-emerald-400/30 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[#F1F5F9] flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-300" />
                Misiones Diarias ({dailyMissionsSnapshot.missions.filter((m) => m.completed).length}/3)
              </h3>
              <span className="text-[11px] text-slate-400">
                Recompensas automáticas al completarlas
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {dailyMissionsSnapshot.missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-3 space-y-1.5 ${
                      m.completed
                        ? 'bg-emerald-950/20 border-emerald-400/45'
                        : 'bg-[#07080B] border-[#1B1E26]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-black">
                      <span className="text-white truncate">
                        {m.icon} {m.title}
                      </span>
                      <span className={m.completed ? 'text-emerald-300' : 'text-slate-400'}>
                        {m.progress}/{m.target}
                      </span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 leading-snug">{m.desc}</p>
                    <div className="h-1.5 rounded-full bg-[#151822] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: m.completed ? '#34D399' : '#2DD4BF',
                        }}
                      />
                    </div>
                    <div className="text-[10px] text-slate-300 font-bold tabular-nums">
                      {SECONDARY_CURRENCY_ICON} +{m.rewardSecondary} · 🪙 +{m.rewardCoins} · +{m.rewardXp} XP
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
          <WeeklyVolumeChart history={user.history || []} />
          <WeeklySundaySummaryCard user={user} />
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {(activeSection === 'all' || activeSection === 'combat') && (
          <section
            className={`${
              activeSection === 'all' ? 'lg:col-span-6' : 'lg:col-span-12'
            } bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5`}
          >
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-base font-extrabold text-[#F1F5F9]">
                Línea Evolutiva de {ch.name}
              </h3>
              <span className="text-xs text-[#8A92A2] tabular-nums">
                {ch.stages.length} fases
              </span>
            </div>

            <div className="flex flex-col gap-2">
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
                        ? '✓ Desbloqueada'
                        : `🔒 Nv.${s.levelReq}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {(activeSection === 'all' ||
          activeSection === 'progress' ||
          activeSection === 'profile') && (
          <div
            className={`${
              activeSection === 'all' ? 'lg:col-span-6' : 'lg:col-span-12'
            } flex flex-col gap-5`}
          >
            {(activeSection === 'all' || activeSection === 'progress') && (
              <>
                <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
                  <button
                    type="button"
                    onClick={() => setRecordsOpen((open) => !open)}
                    aria-expanded={recordsOpen}
                    className="w-full min-h-[44px] flex items-center justify-between gap-3 text-left group"
                  >
                    <div className="min-w-0">
                      <h3 className="text-base font-extrabold text-[#F1F5F9] group-hover:text-white transition-colors">
                        Récords Personales (PRs) y 1RM Globales
                      </h3>
                      <p className="text-xs text-[#8A92A2] tabular-nums">
                        {globalRecords.length === 0
                          ? 'Sin registros todavía'
                          : `${globalRecords.length} ${
                              globalRecords.length === 1
                                ? 'ejercicio registrado'
                                : 'ejercicios registrados'
                            }`}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26] group-hover:border-sky-500/40 text-xs font-bold text-[#38BDF8] shrink-0 transition-colors">
                      <span>{recordsOpen ? 'Contraer' : 'Desplegar'}</span>
                      {recordsOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      recordsOpen
                        ? 'grid-rows-[1fr] opacity-100 mt-3'
                        : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden min-h-0">
                      {globalRecords.length === 0 ? (
                        <p className="text-sm text-[#8A92A2]">
                          Completa series en tus entrenamientos para registrar tus primeros PRs y 1RM estimado entre todas tus rutinas.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {globalRecords.length > 4 && (
                            <div className="relative">
                              <Search className="w-3.5 h-3.5 text-[#8A92A2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={recordsSearch}
                                onChange={(e) => setRecordsSearch(e.target.value)}
                                placeholder="Buscar ejercicio..."
                                aria-label="Buscar récord de ejercicio"
                                className="w-full min-h-[38px] pl-8 pr-3 rounded-xl bg-[#07080B] border border-[#1B1E26] focus:border-sky-500/60 focus:outline-none text-xs text-[#F1F5F9] placeholder-[#64748B]"
                              />
                            </div>
                          )}

                          {filteredGlobalRecords.length === 0 ? (
                            <p className="text-xs text-[#8A92A2] py-2">
                              Ningún ejercicio coincide con “{recordsSearch}”.
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[300px] overflow-y-auto pr-0.5">
                              {filteredGlobalRecords.map((rec) => {
                                const unit = rec.isCardio
                                  ? 'min'
                                  : rec.isBodyweight
                                  ? 'kg/r'
                                  : 'kg';
                                return (
                                  <div
                                    key={rec.key}
                                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#07080B] border border-[#1B1E26]"
                                  >
                                    <span className="text-xs font-semibold text-[#F1F5F9] truncate min-w-0">
                                      {rec.name}
                                    </span>
                                    <span className="text-[11px] font-extrabold whitespace-nowrap shrink-0 tabular-nums flex items-center gap-1.5">
                                      {rec.pr > 0 && (
                                        <span className="text-[#FACC15]">
                                          {rec.pr} {unit}
                                        </span>
                                      )}
                                      {!rec.isCardio && rec.oneRm > 0 && (
                                        <span className="text-[#38BDF8]">
                                          · 1RM {rec.oneRm}kg
                                        </span>
                                      )}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          <div className="flex justify-end pt-1">
                            <button
                              type="button"
                              onClick={() => setRecordsOpen(false)}
                              className="min-h-[32px] px-2.5 rounded-lg bg-[#07080B] border border-[#1B1E26] hover:border-slate-500 text-[11px] font-bold text-[#8A92A2] hover:text-white inline-flex items-center gap-1 transition-colors"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                              Contraer
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5">
                  <h3 className="text-base font-extrabold text-[#F1F5F9] mb-3">
                    Últimos Entrenamientos
                  </h3>
                  {history.length === 0 ? (
                    <p className="text-sm text-[#8A92A2]">
                      Todavía no has finalizado ningún entrenamiento.
                    </p>
                  ) : (
                    <div className="flex flex-col gap-2">
                      {history.map((h, idx) => (
                        <div
                          key={`${h.date}_${idx}`}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#07080B] border border-[#1B1E26]"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-[#F1F5F9] truncate">
                              {h.name}
                            </div>
                            <div className="text-xs text-[#8A92A2] tabular-nums">
                              {new Date(h.date).toLocaleDateString('es-ES')} · {h.sets} series ·{' '}
                              {formatDuration(h.durationMs)}
                            </div>
                          </div>
                          <span className="text-xs font-black text-[#38BDF8] whitespace-nowrap shrink-0 tabular-nums">
                            +{h.xp} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {(activeSection === 'all' || activeSection === 'profile') && (
              <>
                <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#F1F5F9]">
                        🏅 Recompensas por Constancia (Racha y Entrenos)
                      </h3>
                      <p className="text-xs text-[#8A92A2] tabular-nums">
                        Mejor racha: <strong className="text-[#F97316]">{streakStats.bestStreak}d</strong> ·
                        Entrenos: <strong className="text-[#38BDF8]">{streakStats.workoutsDone}</strong> ·
                        Desbloqueadas: <strong className="text-[#22C55E]">{unlockedStreakRewardsCount}/{STREAK_REWARDS_CATALOG.length}</strong>
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { id: 'all', label: 'Todas' },
                        { id: 'frame', label: 'Marcos' },
                        { id: 'aura', label: 'Auras' },
                        { id: 'title', label: 'Títulos' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setStreakRewardFilter(tab.id)}
                        className={`min-h-[34px] px-2 rounded-lg border text-[11px] font-bold transition-colors ${
                          streakRewardFilter === tab.id
                            ? 'bg-[#1E40AF] border-[#3B82F6] text-white'
                            : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] hover:text-white'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-0.5">
                    {STREAK_REWARDS_CATALOG.filter(
                      (r) => streakRewardFilter === 'all' || r.category === streakRewardFilter
                    ).map((reward) => {
                      const unlocked = isStreakRewardUnlocked(reward, user);
                      const slot: 'frameId' | 'streakAuraId' | 'streakTitleId' =
                        reward.category === 'frame'
                          ? 'frameId'
                          : reward.category === 'aura'
                          ? 'streakAuraId'
                          : 'streakTitleId';
                      const isEquipped = user.equippedCosmetics?.[slot] === reward.id;
                      const catLabel =
                        reward.category === 'frame'
                          ? 'Marco'
                          : reward.category === 'aura'
                          ? 'Aura'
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
                                    : 'bg-gradient-to-br from-[#0EA5E9] to-[#0369A1] text-[#030406]'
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
                          className="min-h-[34px] px-3 rounded-lg bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-xs font-bold text-[#38BDF8] inline-flex items-center gap-1.5"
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
                        <div className="text-xs font-black text-[#38BDF8]">
                          {user.profileSetup.experienceValue}{' '}
                          {user.profileSetup.experienceUnit}
                        </div>
                        <div className="text-[11px] text-[#8A92A2]">Experiencia</div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {user.profileSetup.trainingStyles.map((styleId) => {
                        const found = TRAINING_STYLE_OPTIONS.find(
                          (o) => o.id === styleId
                        );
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
                        Exporta tu progreso completo (rutinas, historial, equipo, Bilbo y misiones) o restaura un archivo validado sin borrar tus datos si el JSON es inválido.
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
                        className="min-h-[40px] px-3.5 rounded-xl bg-[#101827] border border-[#38BDF8]/45 hover:border-[#38BDF8] text-[#38BDF8] text-xs font-bold inline-flex items-center gap-1.5"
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
                      className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#38BDF8] text-[#F1F5F9] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#38BDF8]" />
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
              </>
            )}
          </div>
        )}
      </div>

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
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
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
              className="w-full min-h-[44px] bg-[#07080B] border border-[#1B1E26] rounded-xl px-3.5 text-sm text-[#F1F5F9] focus:outline-none focus:border-[#38BDF8]"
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
              className="min-h-[42px] px-4 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E3A8A] text-[#F1F5F9] text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60"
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
          ¿Seguro que deseas eliminar la cuenta <strong className="text-[#F1F5F9]">{user.username}</strong>? Se borrarán tus rutinas, XP y récords en este dispositivo y podrás registrarte nuevamente.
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
