import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatedCounter } from './AnimatedCounter';
import {
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Dumbbell,
  Flame,
  History,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { getCharacterEnergyProfile, getCharacterPhaseMoveset } from '../data/movesets';
import {
  getShopItemById,
  getUserExtraVictoryQuotes,
  STORY_AUTOREVIVE_LIMIT,
} from '../data/shopCatalog';
import { STORY_CHAPTERS } from '../data/storyCampaign';
import { pickRotatingVictoryQuote } from '../data/victoryQuotes';
import {
  AccessorySlot,
  BodegaChestItem,
  ChestRewardSummary,
  NewContentIndicators,
  ShopItemDef,
  StoryAlignmentKey,
  StoryChapter,
  StoryChoiceOption,
  StoryProgress,
  UserProfile,
} from '../types/animefit';
import {
  computePlayerCombatScaling,
  formatDailyCountdown,
  formatFuryCountdown,
  getActiveCharacterStage,
  getCharacterById,
  getCombatSoundEnabled,
  getExerciseById,
  getLevelInfo,
  getStoryDailyStatus,
  playConsumeItemSound,
  playTechniqueCombatSound,
  setCombatSoundEnabled,
  speakVictoryVoice,
  stopAllCombatAudio,
  subscribeCombatSound,
  unlockPvpAudio,
  type AccessoryTransactionResult,
} from '../utils/animefit';
import { CharacterAvatar } from './CharacterAvatar';
import { AnimeVsBanner, MangaSpeedLinesOverlay } from './AnimeVsBanner';
import { ChestRewardCard } from './ChestRewardCard';
import type { PetPackId } from '../data/petsCatalog';
import type { PetPackOpenResult } from './PetPackOpenerSection';
import {
  RoomClearRewardResult,
  RoomTowerMode,
  TowerFloorClearResult,
  type RunAwardedChestResult,
  type RunMissionRewardPayload,
} from './RoomTowerMode';
import { BattlePassPanel } from './BattlePassPanel';
import { TowerAscentMode } from './TowerAscentMode';

type StoryDifficulty = 'normal' | 'hard' | 'nightmare';

interface StoryDifficultyConfig {
  id: StoryDifficulty;
  label: string;
  badge: string;
  hpMult: number;
  atkMult: number;
  defOffset: number;
  enrageBonus: number;
  rewardMult: number;
  capNormal: number;
  capHeavy: number;
  capUlt: number;
  kneeRatio: number;
  heavyMult: number;
  guardReduce: number;
  counterMult: number;
  honorReduce: number;
  clashDecayBase: number;
  clashDecayPerCh: number;
  clashDecayMax: number;
  clashWinThreshold: number;
  clashTapGain: number;
  clashFailMult: number;
  specialCost: number;
  strikeAuraGain: number;
  bossHealRate: number;
  bossHealSagaRate: number;
  desc: string;
}

const STORY_DIFFICULTY_CONFIG: Record<StoryDifficulty, StoryDifficultyConfig> = {
  normal: {
    id: 'normal',
    label: 'Normal',
    badge: '⚔️ Normal',
    hpMult: 0.62,
    atkMult: 0.62,
    defOffset: -0.12,
    enrageBonus: 0,
    rewardMult: 1,
    capNormal: 0.25,
    capHeavy: 0.36,
    capUlt: 0.46,
    kneeRatio: 0.58,
    heavyMult: 1.32,
    guardReduce: 0.35,
    counterMult: 0.42,
    honorReduce: 0.72,
    clashDecayBase: 1.45,
    clashDecayPerCh: 0.02,
    clashDecayMax: 3.4,
    clashWinThreshold: 62,
    clashTapGain: 12,
    clashFailMult: 1.55,
    specialCost: 40,
    strikeAuraGain: 28,
    bossHealRate: 0.045,
    bossHealSagaRate: 0.06,
    desc: 'Recompensas base ×1.0',
  },
  hard: {
    id: 'hard',
    label: 'Difícil',
    badge: '🔥 Difícil',
    hpMult: 0.82,
    atkMult: 0.82,
    defOffset: -0.06,
    enrageBonus: 0.12,
    rewardMult: 1.25,
    capNormal: 0.3,
    capHeavy: 0.44,
    capUlt: 0.56,
    kneeRatio: 0.63,
    heavyMult: 1.46,
    guardReduce: 0.4,
    counterMult: 0.35,
    honorReduce: 0.75,
    clashDecayBase: 1.85,
    clashDecayPerCh: 0.025,
    clashDecayMax: 4.2,
    clashWinThreshold: 66,
    clashTapGain: 11,
    clashFailMult: 1.75,
    specialCost: 45,
    strikeAuraGain: 25,
    bossHealRate: 0.06,
    bossHealSagaRate: 0.08,
    desc: 'Fase 2 +12% · Recompensas ×1.25',
  },
  nightmare: {
    id: 'nightmare',
    label: 'Pesadilla',
    badge: '☠️ Pesadilla',
    hpMult: 1,
    atkMult: 1,
    defOffset: 0,
    enrageBonus: 0.22,
    rewardMult: 1.6,
    capNormal: 0.36,
    capHeavy: 0.52,
    capUlt: 0.68,
    kneeRatio: 0.68,
    heavyMult: 1.58,
    guardReduce: 0.46,
    counterMult: 0.3,
    honorReduce: 0.78,
    clashDecayBase: 2.25,
    clashDecayPerCh: 0.03,
    clashDecayMax: 5.0,
    clashWinThreshold: 70,
    clashTapGain: 10,
    clashFailMult: 1.95,
    specialCost: 50,
    strikeAuraGain: 22,
    bossHealRate: 0.075,
    bossHealSagaRate: 0.1,
    desc: 'Fase 2 +22% · Recompensas ×1.6',
  },
};

function loadStoryDifficulty(username: string): StoryDifficulty {
  try {
    const raw = window.localStorage.getItem(
      `animefit_story_difficulty_v1_${(username || 'guest').toLowerCase()}`
    );
    if (raw === 'normal' || raw === 'hard' || raw === 'nightmare') return raw;
  } catch {
    // ignore storage errors
  }
  return 'nightmare';
}

function saveStoryDifficulty(username: string, diff: StoryDifficulty): void {
  try {
    window.localStorage.setItem(
      `animefit_story_difficulty_v1_${(username || 'guest').toLowerCase()}`,
      diff
    );
  } catch {
    // ignore storage errors
  }
}

const STORY_DIFFICULTY_RANK: Record<StoryDifficulty, number> = {
  normal: 1,
  hard: 2,
  nightmare: 3,
};

function getStoryMedalsStorageKey(username: string): string {
  return `animefit_story_medals_v1_${(username || 'guest').toLowerCase()}`;
}

function loadStoryMedals(username: string): Record<string, StoryDifficulty> {
  try {
    const raw = window.localStorage.getItem(getStoryMedalsStorageKey(username));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: Record<string, StoryDifficulty> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (val === 'normal' || val === 'hard' || val === 'nightmare') {
        clean[key] = val;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

function saveStoryMedal(
  username: string,
  chapterId: string,
  diff: StoryDifficulty
): Record<string, StoryDifficulty> {
  const current = loadStoryMedals(username);
  const existing = current[chapterId];
  if (existing && STORY_DIFFICULTY_RANK[existing] >= STORY_DIFFICULTY_RANK[diff]) {
    return current;
  }
  const next = { ...current, [chapterId]: diff };
  try {
    window.localStorage.setItem(getStoryMedalsStorageKey(username), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function scaleChapterForDifficulty(
  ch: StoryChapter,
  diff: StoryDifficulty
): StoryChapter {
  const cfg = STORY_DIFFICULTY_CONFIG[diff];
  return {
    ...ch,
    bossHp: Math.max(180, Math.round(ch.bossHp * cfg.hpMult)),
    bossAtk: Math.max(18, Math.round(ch.bossAtk * cfg.atkMult)),
    bossDefensePct: Math.max(
      0.06,
      Math.min(0.62, Number(((ch.bossDefensePct ?? 0) + cfg.defOffset).toFixed(3)))
    ),
  };
}

type CombatAnimClass =
  | ''
  | 'combat-anim-attack-right'
  | 'combat-anim-attack-left'
  | 'combat-anim-hit'
  | 'combat-anim-guard'
  | 'combat-anim-charge'
  | 'combat-anim-special';

interface StoryTabProps {
  user: UserProfile;
  onUpdateStory: (story: StoryProgress) => void;
  onCompleteChapter: (
    chapter: StoryChapter,
    options?: { rewardMultiplier?: number }
  ) =>
    | {
        rewarded: boolean;
        coinsEarned: number;
        secondaryEarned?: number;
        standardChest?: ChestRewardSummary | null;
        sagaChest?: ChestRewardSummary | null;
        bodegaStandardChest?: BodegaChestItem | null;
        bodegaSagaChest?: BodegaChestItem | null;
      }
    | boolean;
  onStartMissionWorkout: (chapter: StoryChapter, routineId?: string) => void;
  onSetStoryRoutine: (routineId: string) => void;
  onTowerFloorCleared: (
    clearedFloor: number,
    sagaId?: string,
    rewardMult?: number,
    clearedOnTime?: boolean
  ) => TowerFloorClearResult;
  onRoomCleared: (
    clearedRoom: number,
    sagaId?: string,
    rewardMult?: number
  ) => RoomClearRewardResult;
  onAwardRunChest?: (
    clearedRooms: number,
    sagaId: string,
    reason: 'end' | 'exit',
    sourceMode?: 'salas' | 'torre'
  ) => RunAwardedChestResult | ChestRewardSummary | null;
  onAcknowledgeNewContent?: (kind: keyof NewContentIndicators) => void;
  onBuyAccessory: (accessoryId: string, opts?: { fromCatalog?: boolean }) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onEquipBestAccessories?: (targetSlot?: AccessorySlot) => void;
  onOpenAccessorySupplyBox?: () => AccessoryTransactionResult | null | void;
  onBuyPet?: (petId: string, currency: 'coins' | 'secondary') => void;
  onEquipPet?: (petId: string | null) => void;
  onToggleFavoritePet?: (petId: string) => void;
  onOpenPetPack?: (packId: PetPackId) => PetPackOpenResult | null | void;
  onConsumeItem?: (itemId: string) => boolean;
  onOpenBodega?: () => void;
  onDiscoverRoomCodex?: (upgradeIds: string[], synergyIds: string[]) => void;
  onAwardRunMissionReward?: (reward: RunMissionRewardPayload) => void;
  onConsumeSalasWorkoutBoost?: () => boolean;
  onSwitchCharacter?: (charId: string) => void;
  onClaimBattlePassTier?: (tier: number) => void;
  onClaimAllBattlePassTiers?: () => void;
}

const DEFAULT_STORY: StoryProgress = {
  completedChapters: [],
  choices: {},
  currentChapterId: null,
  currentNodeIndex: 0,
  alignment: { honor: 0, fury: 0, strategy: 0 },
  claimedRewards: [],
  lastChapterCompletedAt: null,
};

type BattlePhase = 'dialogue' | 'battle' | 'victory' | 'defeat';

export function StoryTab({
  user,
  onUpdateStory,
  onCompleteChapter,
  onStartMissionWorkout,
  onSetStoryRoutine,
  onTowerFloorCleared,
  onRoomCleared,
  onAwardRunChest,
  onAcknowledgeNewContent,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  onBuyPet,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  onConsumeItem,
  onOpenBodega,
  onDiscoverRoomCodex,
  onAwardRunMissionReward,
  onConsumeSalasWorkoutBoost,
  onSwitchCharacter,
  onClaimBattlePassTier,
  onClaimAllBattlePassTiers,
}: StoryTabProps) {
  const [combatSubMode, setCombatSubMode] = useState<'story' | 'tower_ascent' | 'tower'>('story');
  const story: StoryProgress = user.story || DEFAULT_STORY;
  const lv = getLevelInfo(user.xp);
  const st = getActiveCharacterStage(user);
  const warrior = st.char;
  const warriorMoveset = getCharacterPhaseMoveset(
    warrior.id,
    st.effectiveLevel,
    st.stageName
  );
  const warriorEnergy = warriorMoveset.energy;

  const validRoutines = useMemo(
    () => (user.routines || []).filter((r) => r.exercises.length > 0),
    [user.routines]
  );
  const activeRoutine = useMemo(() => {
    if (validRoutines.length === 0) return null;
    if (user.storyRoutineId) {
      const pinned = validRoutines.find((r) => r.id === user.storyRoutineId);
      if (pinned) return pinned;
    }
    return validRoutines[0];
  }, [validRoutines, user.storyRoutineId]);

  const dailyStatus = getStoryDailyStatus(story.lastChapterCompletedAt);

  // Determine the next sequential chapter index
  const nextChapterIndex = useMemo(() => {
    const idx = STORY_CHAPTERS.findIndex(
      (c) => !story.completedChapters.includes(c.id)
    );
    return idx === -1 ? STORY_CHAPTERS.length - 1 : idx;
  }, [story.completedChapters]);

  const [selectedSaga, setSelectedSaga] = useState<number>(
    () => Math.floor(nextChapterIndex / 10) + 1
  );
  const [timelineOpen, setTimelineOpen] = useState<boolean>(false);

  const [activeChapterId, setActiveChapterId] = useState<string | null>(
    story.currentChapterId
  );
  const [phase, setPhase] = useState<BattlePhase>('dialogue');
  const [nodeIdx, setNodeIdx] = useState<number>(story.currentNodeIndex || 0);
  const [pendingReply, setPendingReply] = useState<StoryChoiceOption | null>(
    null
  );
  const [selectedBuff, setSelectedBuff] = useState<StoryAlignmentKey | null>(
    null
  );
  const [earnedXpThisRun, setEarnedXpThisRun] = useState<number>(0);
  const [earnedCoinsThisRun, setEarnedCoinsThisRun] = useState<number>(0);
  const [earnedSecondaryThisRun, setEarnedSecondaryThisRun] = useState<number>(0);
  const [standardChestThisRun, setStandardChestThisRun] =
    useState<ChestRewardSummary | null>(null);
  const [sagaChestThisRun, setSagaChestThisRun] =
    useState<ChestRewardSummary | null>(null);
  const [bodegaStandardThisRun, setBodegaStandardThisRun] =
    useState<BodegaChestItem | null>(null);
  const [bodegaSagaThisRun, setBodegaSagaThisRun] =
    useState<BodegaChestItem | null>(null);

  // Battle state (locks warrior phase at battle start)
  const [lockedBattleStage, setLockedBattleStage] = useState<{
    stageName: string;
    level: number;
  } | null>(null);
  const [playerHp, setPlayerHp] = useState(160);
  const [bossHp, setBossHp] = useState(145);
  const [aura, setAura] = useState(30);
  const [guarding, setGuarding] = useState(false);
  const [bossGuarding, setBossGuarding] = useState(false);
  const [turnBusy, setTurnBusy] = useState(false);
  const [bossCharging, setBossCharging] = useState(false);
  const [bossHeavyTelegraph, setBossHeavyTelegraph] = useState(false);
  const [battleLog, setBattleLog] = useState<string[]>([]);
  const [playerAnim, setPlayerAnim] = useState<CombatAnimClass>('');
  const [bossAnim, setBossAnim] = useState<CombatAnimClass>('');
  const [arenaFlashColor, setArenaFlashColor] = useState<string | null>(null);
  const [usedItemCounts, setUsedItemCounts] = useState<Record<string, number>>({});
  const [autoReviveUsed, setAutoReviveUsed] = useState(0);
  const [atkBuffTurns, setAtkBuffTurns] = useState(0);
  const [pierceBuffTurns, setPierceBuffTurns] = useState(0);
  const [evadeNextHit, setEvadeNextHit] = useState(false);
  const [shieldNextHit, setShieldNextHit] = useState(false);

  // Interactive Ki Clash mini-game state
  const [clashActive, setClashActive] = useState(false);
  const [clashPower, setClashPower] = useState(50);
  const [clashTimeLeft, setClashTimeLeft] = useState(3500);
  const [clashKind, setClashKind] = useState<'ultimate' | 'defend'>('ultimate');
  const clashPowerRef = useRef(50);
  const [storyVictoryQuote, setStoryVictoryQuote] = useState<string | null>(null);
  const victoryHandledRunRef = useRef(false);
  const bossTurnTimerRef = useRef<number | null>(null);
  const battleRunIdRef = useRef<number>(0);
  const autoReviveUsedRef = useRef(0);
  const evadeNextHitRef = useRef(false);
  const shieldNextHitRef = useRef(false);
  const bossEnragedRef = useRef(false);
  const userRef = useRef(user);
  userRef.current = user;
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    getCombatSoundEnabled()
  );
  const [difficulty, setDifficulty] = useState<StoryDifficulty>(() =>
    loadStoryDifficulty(user.username)
  );
  const [storyMedals, setStoryMedals] = useState<Record<string, StoryDifficulty>>(() =>
    loadStoryMedals(user.username)
  );
  useEffect(() => {
    setDifficulty(loadStoryDifficulty(user.username));
    setStoryMedals(loadStoryMedals(user.username));
  }, [user.username]);
  const handleSelectDifficulty = (next: StoryDifficulty) => {
    setDifficulty(next);
    saveStoryDifficulty(user.username, next);
  };
  const diffCfg = STORY_DIFFICULTY_CONFIG[difficulty];

  useEffect(() => subscribeCombatSound(setSoundEnabled), []);

  const clearBossTurnTimer = () => {
    if (bossTurnTimerRef.current !== null) {
      window.clearTimeout(bossTurnTimerRef.current);
      bossTurnTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearBossTurnTimer();
      stopAllCombatAudio();
    };
  }, []);

  const toggleSound = () => {
    setCombatSoundEnabled(!soundEnabled);
  };

  const activeChapter = useMemo(() => {
    const raw = STORY_CHAPTERS.find((c) => c.id === activeChapterId) || null;
    return raw ? scaleChapterForDifficulty(raw, difficulty) : null;
  }, [activeChapterId, difficulty]);

  const combatScaling = useMemo(() => computePlayerCombatScaling(user), [user]);
  const playerMaxHp = combatScaling.maxHp;
  const playerBaseAtk = combatScaling.atk;

  const alignmentTitle = useMemo(() => {
    const { honor, fury, strategy } = story.alignment;
    if (honor === 0 && fury === 0 && strategy === 0) {
      return warriorEnergy.name === 'Ki'
        ? 'Aprendiz del Ki'
        : `Aprendiz de ${warriorEnergy.name}`;
    }
    if (honor >= fury && honor >= strategy) return 'Guardián Honorable';
    if (fury >= honor && fury >= strategy) return 'Aura Indomable';
    return 'Estratega Supremo';
  }, [story.alignment, warriorEnergy.name]);

  const interpolate = (raw: string) =>
    raw
      .replace(/\{WARRIOR\}/g, warrior.name)
      .replace(/\{STAGE\}/g, st.stageName);

  const triggerCombatAnim = (
    target: 'player' | 'boss',
    anim: CombatAnimClass,
    flashColor?: string
  ) => {
    if (target === 'player') {
      setPlayerAnim(anim);
      window.setTimeout(() => setPlayerAnim(''), 440);
    } else {
      setBossAnim(anim);
      window.setTimeout(() => setBossAnim(''), 440);
    }
    if (flashColor) {
      setArenaFlashColor(flashColor);
      window.setTimeout(() => setArenaFlashColor(null), 460);
    }
  };

  const openChapter = (ch: StoryChapter) => {
    const idx = STORY_CHAPTERS.findIndex((item) => item.id === ch.id);
    const alreadyDone = story.completedChapters.includes(ch.id);
    const prevDone =
      idx === 0 || story.completedChapters.includes(STORY_CHAPTERS[idx - 1].id);
    const dailyNow = getStoryDailyStatus(story.lastChapterCompletedAt);

    if (!alreadyDone) {
      if (!prevDone || lv.level < ch.minLevel || !dailyNow.canCompleteNewChapter) {
        return;
      }
    }

    setActiveChapterId(ch.id);
    setPhase('dialogue');
    setNodeIdx(0);
    setPendingReply(null);
    setEarnedXpThisRun(0);
    setEarnedCoinsThisRun(0);
    setEarnedSecondaryThisRun(0);
    setStandardChestThisRun(null);
    setSagaChestThisRun(null);
    setBodegaStandardThisRun(null);
    setBodegaSagaThisRun(null);
    setSelectedBuff(story.choices[ch.id] || null);
    setClashActive(false);
    setLockedBattleStage(null);
    onUpdateStory({
      ...story,
      currentChapterId: ch.id,
      currentNodeIndex: 0,
    });
  };

  const exitChapter = () => {
    clearBossTurnTimer();
    stopAllCombatAudio();
    setActiveChapterId(null);
    setClashActive(false);
    setLockedBattleStage(null);
    setStoryVictoryQuote(null);
    setStandardChestThisRun(null);
    setSagaChestThisRun(null);
    victoryHandledRunRef.current = false;
    onUpdateStory({
      ...story,
      currentChapterId: null,
      currentNodeIndex: 0,
    });
  };

  const tryTriggerStoryAutoRevive = (): boolean => {
    if (autoReviveUsedRef.current >= STORY_AUTOREVIVE_LIMIT) return false;
    const invEntry = (userRef.current.inventory || []).find(
      (e) => e.itemId === 'tac_phoenix_autorevive' && Number(e.quantity || 0) > 0
    );
    if (!invEntry) return false;
    if (onConsumeItem && !onConsumeItem('tac_phoenix_autorevive')) return false;

    autoReviveUsedRef.current += 1;
    setAutoReviveUsed(autoReviveUsedRef.current);
    const reviveHp = Math.max(20, Math.round(playerMaxHp * 0.45));
    setPlayerHp(reviveHp);
    setAura((a) => Math.min(100, a + 25));
    setGuarding(true);
    playConsumeItemSound('auto_revive');
    triggerCombatAnim('player', 'combat-anim-charge', '#F97316');
    setBattleLog((prev) => [
      `🔥 ¡LLAMAS DE MARCO ACTIVADAS! Auto-Revivir restauró ${reviveHp} HP y +25% ${warriorEnergy.shortName} (${autoReviveUsedRef.current}/${STORY_AUTOREVIVE_LIMIT} uso en este combate).`,
      ...prev.slice(0, 5),
    ]);
    return true;
  };

  const startBattle = (ch: StoryChapter, buff: StoryAlignmentKey | null) => {
    clearBossTurnTimer();
    stopAllCombatAudio();
    battleRunIdRef.current += 1;
    victoryHandledRunRef.current = false;
    autoReviveUsedRef.current = 0;
    evadeNextHitRef.current = false;
    shieldNextHitRef.current = false;
    bossEnragedRef.current = false;
    setStoryVictoryQuote(null);
    setStandardChestThisRun(null);
    setSagaChestThisRun(null);
    setLockedBattleStage({ stageName: st.stageName, level: st.effectiveLevel });
    setPhase('battle');
    setPlayerHp(playerMaxHp);
    setBossHp(ch.bossHp);
    setAura(30);
    setGuarding(false);
    setBossGuarding(false);
    setBossCharging(false);
    setBossHeavyTelegraph(false);
    setTurnBusy(false);
    setClashActive(false);
    setUsedItemCounts({});
    setAutoReviveUsed(0);
    setAtkBuffTurns(0);
    setPierceBuffTurns(0);
    setEvadeNextHit(false);
    setShieldNextHit(false);
    const boss = getCharacterById(ch.bossCharId);
    const buffMsg =
      buff === 'honor'
        ? '🛡️ Escudo de Honor activo (-25% daño recibido).'
        : buff === 'fury'
        ? '🔥 Aura de Furia activa (+25% daño de ataque).'
        : buff === 'strategy'
        ? '🎯 Visión Estratégica activa (+30% prob. crítica).'
        : '⚔️ ¡Combate iniciado!';
    setBattleLog([
      `⚔️ ¡${warrior.name} (${st.stageName}) vs ${boss.name}!`,
      buffMsg,
    ]);
  };

  const handleChooseOption = (ch: StoryChapter, opt: StoryChoiceOption) => {
    const nextAlignment = {
      ...story.alignment,
      [opt.alignment]: (story.alignment[opt.alignment] || 0) + 1,
    };
    const nextStory: StoryProgress = {
      ...story,
      choices: { ...story.choices, [ch.id]: opt.alignment },
      alignment: nextAlignment,
      currentChapterId: ch.id,
      currentNodeIndex: nodeIdx,
    };
    onUpdateStory(nextStory);
    setSelectedBuff(opt.alignment);
    setPendingReply(opt);
  };

  const handleAdvanceDialogue = () => {
    if (!activeChapter) return;
    if (pendingReply) {
      setPendingReply(null);
    }
    const nextIdx = nodeIdx + 1;
    if (nextIdx < activeChapter.nodes.length) {
      setNodeIdx(nextIdx);
      onUpdateStory({
        ...story,
        currentChapterId: activeChapter.id,
        currentNodeIndex: nextIdx,
      });
    } else {
      startBattle(
        activeChapter,
        selectedBuff || story.choices[activeChapter.id] || null
      );
    }
  };

  const getStoryBattleActors = (ch: StoryChapter) => {
    const boss = getCharacterById(ch.bossCharId);
    const bossStageName =
      boss.stages[
        Math.min(boss.stages.length - 1, Math.floor((ch.number - 1) / 25))
      ]?.phase || boss.stages[0]?.phase;
    const bossLevel = Math.max(1, ch.minLevel);
    const pStageName = lockedBattleStage?.stageName || st.stageName;
    const pLevel = lockedBattleStage?.level || st.effectiveLevel;
    const pMoveset = getCharacterPhaseMoveset(warrior.id, pLevel, pStageName);
    const bMoveset = getCharacterPhaseMoveset(boss.id, bossLevel, bossStageName);
    return {
      boss,
      bossActor: {
        charId: boss.id,
        stageName: bossStageName,
        level: bossLevel,
        anime: boss.anime,
      },
      playerActor: {
        charId: warrior.id,
        stageName: pStageName,
        level: pLevel,
        anime: warrior.anime,
      },
      pMoveset,
      bMoveset,
    };
  };

  const handleFinishVictory = (ch: StoryChapter) => {
    clearBossTurnTimer();
    setPhase('victory');
    const updatedMedals = saveStoryMedal(user.username, ch.id, difficulty);
    setStoryMedals(updatedMedals);
    const res = onCompleteChapter(ch, { rewardMultiplier: diffCfg.rewardMult });
    const rewarded = typeof res === 'boolean' ? res : res.rewarded;
    const coinsEarned = typeof res === 'boolean' ? 0 : Math.max(0, Number(res.coinsEarned || 0));
    const secondaryEarned =
      typeof res === 'boolean' ? 0 : Math.max(0, Number(res.secondaryEarned || 0));
    setEarnedXpThisRun(rewarded ? Math.round(ch.xpReward * diffCfg.rewardMult) : 0);
    setEarnedCoinsThisRun(rewarded ? coinsEarned : 0);
    setEarnedSecondaryThisRun(rewarded ? secondaryEarned : 0);
    setStandardChestThisRun(typeof res === 'boolean' ? null : res.standardChest || null);
    setSagaChestThisRun(typeof res === 'boolean' ? null : res.sagaChest || null);
    setBodegaStandardThisRun(
      typeof res === 'boolean' ? null : res.bodegaStandardChest || null
    );
    setBodegaSagaThisRun(typeof res === 'boolean' ? null : res.bodegaSagaChest || null);

    if (!victoryHandledRunRef.current) {
      victoryHandledRunRef.current = true;
      const extraQuotes = getUserExtraVictoryQuotes(userRef.current);
      const picked = pickRotatingVictoryQuote(
        warrior.id,
        warrior.anime,
        warrior.gender,
        extraQuotes
      );
      setStoryVictoryQuote(picked.quote);
      const runKey = `${battleRunIdRef.current}:${ch.id}`;
      playTechniqueCombatSound({
        slot: 'victory',
        attacker: { charId: warrior.id, stageName: lockedBattleStage?.stageName || st.stageName, anime: warrior.anime },
        delayMs: 240,
        eventKey: `story_win:${runKey}`,
      });
      speakVictoryVoice(picked.quote, {
        ...picked.voice,
        gender: warrior.gender,
        delayMs: 650,
        eventKey: `story_voice:${runKey}`,
      });
    }
  };

  const capStoryEnemyDamage = (
    rawDmg: number,
    maxHp: number,
    severity: 'normal' | 'heavy' | 'ultimate'
  ): number => {
    const safeMaxHp = Math.max(80, maxHp);
    const pctCap =
      severity === 'ultimate'
        ? diffCfg.capUlt
        : severity === 'heavy'
        ? diffCfg.capHeavy
        : diffCfg.capNormal;
    const hardCap = Math.max(20, Math.round(safeMaxHp * pctCap));
    const knee = hardCap * diffCfg.kneeRatio;
    if (rawDmg <= knee) return Math.max(5, Math.round(rawDmg));
    const excess = rawDmg - knee;
    const headroom = Math.max(1, hardCap - knee);
    return Math.max(
      5,
      Math.round(knee + headroom * (excess / (excess + headroom * 1.15)))
    );
  };

  const runBossTurn = (
    ch: StoryChapter,
    currentPlayerHp: number,
    currentBossHp: number,
    isGuarding: boolean,
    wasCharging: boolean,
    wasHeavyTelegraph = false
  ) => {
    clearBossTurnTimer();
    bossTurnTimerRef.current = window.setTimeout(() => {
      bossTurnTimerRef.current = null;
      const { boss, bossActor, playerActor, bMoveset } = getStoryBattleActors(ch);
      const bossEnergy = getCharacterEnergyProfile(boss.id);

      if (wasCharging) {
        setBossCharging(false);
        setBossHeavyTelegraph(false);
        setBossGuarding(false);
        setClashKind('defend');
        clashPowerRef.current = 45;
        setClashPower(45);
        setClashTimeLeft(3400);
        setClashActive(true);
        triggerCombatAnim('boss', 'combat-anim-charge', bossEnergy.color);
        playTechniqueCombatSound({
          slot: 'charge',
          skillName: ch.bossSignatureMove,
          attacker: bossActor,
          defender: playerActor,
        });
        setBattleLog((prev) => [
          `⚡ ¡${boss.name} lanza ${ch.bossSignatureMove}! ¡Toca rápido para bloquear!`,
          ...prev.slice(0, 5),
        ]);
        return;
      }

      if (!wasHeavyTelegraph) {
        const roll = Math.random();
        const chargeChance = Math.min(0.46, 0.28 + ch.number * 0.002);
        const heavySetupChance =
          ch.number >= 2 ? Math.min(0.36, 0.2 + ch.number * 0.002) : 0.14;
        const guardChance = Math.min(0.28, 0.16 + ch.number * 0.0014);

        if (roll < chargeChance) {
          setBossCharging(true);
          setBossHeavyTelegraph(false);
          setBossGuarding(false);
          setGuarding(false);
          setTurnBusy(false);
          triggerCombatAnim('boss', 'combat-anim-charge', bossEnergy.color);
          playTechniqueCombatSound({
            slot: 'charge',
            skillName: ch.bossSignatureMove,
            attacker: bossActor,
            defender: playerActor,
          });
          setBattleLog((prev) => [
            `⚠️ ¡${boss.name} está concentrando ${bossEnergy.name} para ${ch.bossSignatureMove}!`,
            ...prev.slice(0, 5),
          ]);
          return;
        }

        if (roll < chargeChance + heavySetupChance) {
          setBossHeavyTelegraph(true);
          setBossCharging(false);
          setBossGuarding(false);
          setGuarding(false);
          setTurnBusy(false);
          triggerCombatAnim('boss', 'combat-anim-charge', '#EF4444');
          playTechniqueCombatSound({
            slot: 'charge',
            skillName: bMoveset.special.name,
            attacker: bossActor,
            defender: playerActor,
          });
          setBattleLog((prev) => [
            `💢 ¡${boss.name} prepara ${bMoveset.special.name}! ¡Prepara Guardia o Esquiva en el próximo turno!`,
            ...prev.slice(0, 5),
          ]);
          return;
        }

        if (roll < chargeChance + heavySetupChance + guardChance) {
          const healRate =
            ch.number % 10 === 0 ? diffCfg.bossHealSagaRate : diffCfg.bossHealRate;
          const bossHeal = Math.max(12, Math.round(ch.bossHp * healRate));
          setBossHp(Math.min(ch.bossHp, currentBossHp + bossHeal));
          setBossGuarding(true);
          setBossHeavyTelegraph(false);
          setGuarding(false);
          setTurnBusy(false);
          triggerCombatAnim('boss', 'combat-anim-guard');
          playTechniqueCombatSound({
            slot: 'guard',
            skillName: bMoveset.guard.name,
            attacker: bossActor,
          });
          setBattleLog((prev) => [
            `🛡️ ${boss.name} levanta guardia defensiva (+${bossHeal} HP, reduce tu próximo golpe físico).`,
            ...prev.slice(0, 5),
          ]);
          return;
        }
      }

      setBossGuarding(false);
      setBossHeavyTelegraph(false);
      if (evadeNextHitRef.current) {
        evadeNextHitRef.current = false;
        setEvadeNextHit(false);
        setGuarding(false);
        triggerCombatAnim('boss', 'combat-anim-attack-left');
        triggerCombatAnim('player', 'combat-anim-guard');
        setBattleLog((prev) => [
          `💨 ¡Shunpo activado! Esquivaste el golpe de ${boss.name} (0 HP).`,
          ...prev.slice(0, 5),
        ]);
        setTurnBusy(false);
        return;
      }

      const isEnraged =
        diffCfg.enrageBonus > 0 &&
        currentBossHp > 0 &&
        currentBossHp <= ch.bossHp * 0.45;
      if (isEnraged && !bossEnragedRef.current) {
        bossEnragedRef.current = true;
        setBattleLog((prev) => [
          `🔥 ¡FURIA DE JEFE! ${boss.name} entra en Fase 2 (+${Math.round(
            diffCfg.enrageBonus * 100
          )}% ATK).`,
          ...prev.slice(0, 5),
        ]);
      }
      const enrageMult = isEnraged ? 1 + diffCfg.enrageBonus : 1;
      const honorReduce = selectedBuff === 'honor' ? diffCfg.honorReduce : 1;
      const guardReduce = isGuarding ? diffCfg.guardReduce : 1;
      const shieldReduce = shieldNextHitRef.current ? 0.5 : 1;
      if (shieldNextHitRef.current) {
        shieldNextHitRef.current = false;
        setShieldNextHit(false);
      }
      const isBossHeavy = wasHeavyTelegraph;
      const rawBossHit =
        ch.bossAtk *
        enrageMult *
        (0.9 + Math.random() * 0.22) *
        (isBossHeavy ? diffCfg.heavyMult : 1) *
        honorReduce *
        guardReduce *
        shieldReduce;
      const dmg = capStoryEnemyDamage(
        rawBossHit,
        playerMaxHp,
        isBossHeavy ? 'heavy' : 'normal'
      );
      const nextHp = Math.max(0, currentPlayerHp - dmg);
      setPlayerHp(nextHp);
      setGuarding(false);
      triggerCombatAnim('boss', 'combat-anim-attack-left');
      triggerCombatAnim(
        'player',
        isGuarding ? 'combat-anim-guard' : 'combat-anim-hit',
        isBossHeavy ? '#EF4444' : undefined
      );
      playTechniqueCombatSound({
        slot: isBossHeavy ? 'special' : 'physical',
        skillName: isBossHeavy ? bMoveset.special.name : bMoveset.physical.name,
        attacker: bossActor,
        defender: playerActor,
        isCrit: isBossHeavy,
        isBlocked: isGuarding,
      });

      const counterDmg = isGuarding
        ? Math.round(playerBaseAtk * diffCfg.counterMult)
        : 0;
      let nextBossAfterCounter = currentBossHp;
      if (counterDmg > 0) {
        nextBossAfterCounter = Math.max(0, currentBossHp - counterDmg);
        setBossHp(nextBossAfterCounter);
      }

      setBattleLog((prev) => [
        isGuarding
          ? `🛡️ Bloqueaste a ${boss.name} (-${dmg} HP) y contraatacaste (-${counterDmg} HP).`
          : isBossHeavy
          ? `💢 ¡Golpe pesado ${bMoveset.special.name} de ${boss.name}! Te infligió -${dmg} HP.`
          : `💥 ${boss.name} te golpeó por ${dmg} HP.`,
        ...prev.slice(0, 5),
      ]);

      if (nextBossAfterCounter <= 0) {
        handleFinishVictory(ch);
        setTurnBusy(false);
        return;
      }

      if (nextHp <= 0) {
        const revived = tryTriggerStoryAutoRevive();
        if (!revived) {
          setPhase('defeat');
          playTechniqueCombatSound({
            slot: 'defeat',
            attacker: bossActor,
            defender: playerActor,
            delayMs: 220,
            eventKey: `story_lose:${battleRunIdRef.current}:${ch.id}`,
          });
        }
        setTurnBusy(false);
      } else {
        setTurnBusy(false);
      }
    }, 480);
  };

  useEffect(() => {
    if (!clashActive || !activeChapter) return;
    const started = Date.now();
    const duration = 3400;

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - started;
      const left = Math.max(0, duration - elapsed);
      setClashTimeLeft(left);

      const decay = Math.min(
        diffCfg.clashDecayMax,
        diffCfg.clashDecayBase + activeChapter.number * diffCfg.clashDecayPerCh
      );
      const nextP = Math.max(5, clashPowerRef.current - decay);
      clashPowerRef.current = nextP;
      setClashPower(nextP);

      if (nextP >= 100 || left <= 0) {
        window.clearInterval(timer);
        setClashActive(false);
        const won = clashPowerRef.current >= diffCfg.clashWinThreshold;
        const { boss, bossActor, playerActor, pMoveset } =
          getStoryBattleActors(activeChapter);
        const resistMult = 1 - (activeChapter.bossDefensePct || 0) * 0.5;

        if (clashKind === 'ultimate') {
          const furyMult = selectedBuff === 'fury' ? 1.25 : 1;
          const mult = won ? 2.4 : 1.45;
          const dmg = Math.max(
            12,
            Math.round(playerBaseAtk * mult * furyMult * resistMult)
          );
          const nextBossHp = Math.max(0, bossHp - dmg);
          setBossHp(nextBossHp);
          setBossGuarding(false);
          triggerCombatAnim(
            'player',
            'combat-anim-special',
            warriorMoveset.accentColor
          );
          triggerCombatAnim('boss', 'combat-anim-hit');
          playTechniqueCombatSound({
            slot: 'ultimate',
            skillName: pMoveset.ultimate.name,
            attacker: playerActor,
            defender: bossActor,
            isCrit: won,
          });
          setBattleLog((prev) => [
            won
              ? `🔥 ¡${warriorEnergy.clashLabel.toUpperCase()} GANADO! ${pMoveset.ultimate.name} (${lockedBattleStage?.stageName || st.stageName}): -${dmg} HP!`
              : `⚡ ${pMoveset.ultimate.name} conectada: -${dmg} HP.`,
            ...prev.slice(0, 5),
          ]);
          if (nextBossHp <= 0) {
            handleFinishVictory(activeChapter);
            setTurnBusy(false);
          } else {
            runBossTurn(activeChapter, playerHp, nextBossHp, false, false, false);
          }
        } else {
          const honorReduce = selectedBuff === 'honor' ? 0.75 : 1;
          const guardReduce = guarding ? 0.45 : 1;
          if (won) {
            const reflect = Math.round(playerBaseAtk * 1.15);
            const nextBossHp = Math.max(0, bossHp - reflect);
            setBossHp(nextBossHp);
            setGuarding(false);
            triggerCombatAnim('player', 'combat-anim-guard');
            triggerCombatAnim('boss', 'combat-anim-hit');
            playTechniqueCombatSound({
              slot: 'clash_reflect',
              skillName: pMoveset.guard.name,
              attacker: playerActor,
              defender: bossActor,
              isBlocked: true,
            });
            setBattleLog((prev) => [
              `💥 ¡DESVIASTE ${activeChapter.bossSignatureMove}! Contraataque de -${reflect} HP a ${boss.name}!`,
              ...prev.slice(0, 5),
            ]);
            if (nextBossHp <= 0) {
              handleFinishVictory(activeChapter);
            }
            setTurnBusy(false);
          } else {
            const rawClashDmg =
              activeChapter.bossAtk *
              diffCfg.clashFailMult *
              (bossEnragedRef.current ? 1 + diffCfg.enrageBonus : 1) *
              honorReduce *
              guardReduce *
              (shieldNextHitRef.current ? 0.5 : 1);
            const dmg = evadeNextHitRef.current
              ? 0
              : capStoryEnemyDamage(rawClashDmg, playerMaxHp, 'ultimate');
            evadeNextHitRef.current = false;
            shieldNextHitRef.current = false;
            setEvadeNextHit(false);
            setShieldNextHit(false);
            const nextPlayerHp = Math.max(0, playerHp - dmg);
            setPlayerHp(nextPlayerHp);
            setGuarding(false);
            triggerCombatAnim('boss', 'combat-anim-special', boss.auraColor);
            triggerCombatAnim('player', dmg === 0 ? 'combat-anim-guard' : 'combat-anim-hit');
            playTechniqueCombatSound({
              slot: 'ultimate',
              skillName: activeChapter.bossSignatureMove,
              attacker: bossActor,
              defender: playerActor,
              isCrit: dmg > 0,
              isBlocked: guarding || dmg === 0,
            });
            setBattleLog((prev) => [
              dmg === 0
                ? `💨 ¡Shunpo evitó ${activeChapter.bossSignatureMove} (0 HP)!`
                : `💢 ${boss.name} ganó el choque con ${activeChapter.bossSignatureMove}: -${dmg} HP.`,
              ...prev.slice(0, 5),
            ]);
            if (nextPlayerHp <= 0) {
              const revived = tryTriggerStoryAutoRevive();
              if (!revived) {
                setPhase('defeat');
                playTechniqueCombatSound({
                  slot: 'defeat',
                  attacker: bossActor,
                  defender: playerActor,
                  delayMs: 220,
                  eventKey: `story_lose:${battleRunIdRef.current}:${activeChapter.id}`,
                });
              }
            }
            setTurnBusy(false);
          }
        }
      }
    }, 90);

    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clashActive]);

  const handleTapClash = () => {
    if (!clashActive) return;
    unlockPvpAudio();
    const actors = activeChapter ? getStoryBattleActors(activeChapter) : null;
    playTechniqueCombatSound({
      slot: 'charge',
      skillName: activeChapter?.bossSignatureMove,
      attacker: actors?.playerActor,
    });
    const next = Math.min(100, clashPowerRef.current + diffCfg.clashTapGain);
    clashPowerRef.current = next;
    setClashPower(next);
  };

  const handleStrike = () => {
    if (!activeChapter || turnBusy || clashActive) return;
    setTurnBusy(true);
    const { boss, bossActor, playerActor, pMoveset } =
      getStoryBattleActors(activeChapter);
    const furyMult = (selectedBuff === 'fury' ? 1.25 : 1) * (atkBuffTurns > 0 ? 1.3 : 1);
    const critChance = (selectedBuff === 'strategy' ? 0.45 : 0.18) + (atkBuffTurns > 0 ? 0.18 : 0);
    const isCrit = Math.random() < critChance;
    const resistMult = pierceBuffTurns > 0 ? 1 : 1 - (activeChapter.bossDefensePct || 0);
    const wasBossGuarding = bossGuarding && pierceBuffTurns <= 0;
    const guardMult = wasBossGuarding ? 0.55 : 1;
    unlockPvpAudio();
    playTechniqueCombatSound({
      slot: 'physical',
      skillName: pMoveset.physical.name,
      attacker: playerActor,
      defender: bossActor,
      isCrit,
      isBlocked: wasBossGuarding,
    });
    const dmg = Math.max(
      4,
      Math.round(
        playerBaseAtk *
          (0.75 + Math.random() * 0.2) *
          furyMult *
          (isCrit ? 1.4 : 1) *
          resistMult *
          guardMult
      )
    );
    if (atkBuffTurns > 0) setAtkBuffTurns((t) => Math.max(0, t - 1));
    if (pierceBuffTurns > 0) setPierceBuffTurns((t) => Math.max(0, t - 1));
    const nextBossHp = Math.max(0, bossHp - dmg);
    setBossHp(nextBossHp);
    setBossGuarding(false);
    setAura((a) => Math.min(100, a + diffCfg.strikeAuraGain));
    triggerCombatAnim('player', 'combat-anim-attack-right');
    triggerCombatAnim('boss', wasBossGuarding ? 'combat-anim-guard' : 'combat-anim-hit');
    setBattleLog((prev) => [
      wasBossGuarding
        ? `🛡️ ${boss.name} cubrió parte de ${pMoveset.physical.name} (-${dmg} HP).`
        : isCrit
        ? `⚡ ¡CRÍTICO con ${pMoveset.physical.name}! -${dmg} HP (+${diffCfg.strikeAuraGain}% ${warriorEnergy.shortName}).`
        : `👊 ${pMoveset.physical.name}: -${dmg} HP (+${diffCfg.strikeAuraGain}% ${warriorEnergy.shortName}).`,
      ...prev.slice(0, 5),
    ]);

    if (nextBossHp <= 0) {
      handleFinishVictory(activeChapter);
      setTurnBusy(false);
      return;
    }
    runBossTurn(
      activeChapter,
      playerHp,
      nextBossHp,
      false,
      bossCharging,
      bossHeavyTelegraph
    );
  };

  const handleSpecial = () => {
    if (!activeChapter || turnBusy || clashActive || aura < diffCfg.specialCost) {
      return;
    }
    setTurnBusy(true);
    const { bossActor, playerActor, pMoveset } =
      getStoryBattleActors(activeChapter);
    const furyMult = (selectedBuff === 'fury' ? 1.25 : 1) * (atkBuffTurns > 0 ? 1.3 : 1);
    const critChance = (selectedBuff === 'strategy' ? 0.52 : 0.26) + (atkBuffTurns > 0 ? 0.18 : 0);
    const isCrit = Math.random() < critChance;
    unlockPvpAudio();
    playTechniqueCombatSound({
      slot: 'special',
      skillName: pMoveset.special.name,
      attacker: playerActor,
      defender: bossActor,
      isCrit,
      isBlocked: bossGuarding && pierceBuffTurns <= 0,
    });
    const resistMult = pierceBuffTurns > 0 ? 1 : 1 - (activeChapter.bossDefensePct || 0) * 0.6;
    const guardMult = pierceBuffTurns > 0 ? 1 : bossGuarding ? 0.8 : 1;
    const dmg = Math.max(
      8,
      Math.round(
        playerBaseAtk *
          (1.3 + Math.random() * 0.22) *
          furyMult *
          (isCrit ? 1.45 : 1) *
          resistMult *
          guardMult
      )
    );
    if (atkBuffTurns > 0) setAtkBuffTurns((t) => Math.max(0, t - 1));
    if (pierceBuffTurns > 0) setPierceBuffTurns((t) => Math.max(0, t - 1));
    const nextBossHp = Math.max(0, bossHp - dmg);
    setBossHp(nextBossHp);
    setBossGuarding(false);
    setAura((a) => Math.max(0, a - diffCfg.specialCost));
    triggerCombatAnim(
      'player',
      'combat-anim-special',
      warriorMoveset.accentColor
    );
    triggerCombatAnim('boss', 'combat-anim-hit');
    setBattleLog((prev) => [
      isCrit
        ? `✨ ¡CRÍTICO · ${pMoveset.special.name}! -${dmg} HP (-${diffCfg.specialCost}% ${warriorEnergy.shortName}).`
        : `✨ ${pMoveset.special.name}: -${dmg} HP (-${diffCfg.specialCost}% ${warriorEnergy.shortName}).`,
      ...prev.slice(0, 5),
    ]);

    if (nextBossHp <= 0) {
      handleFinishVictory(activeChapter);
      setTurnBusy(false);
      return;
    }
    runBossTurn(
      activeChapter,
      playerHp,
      nextBossHp,
      false,
      bossCharging,
      bossHeavyTelegraph
    );
  };

  const handleGuard = () => {
    if (!activeChapter || turnBusy || clashActive) return;
    setTurnBusy(true);
    setGuarding(true);
    const { playerActor, pMoveset } = getStoryBattleActors(activeChapter);
    unlockPvpAudio();
    playTechniqueCombatSound({
      slot: 'guard',
      skillName: pMoveset.guard.name,
      attacker: playerActor,
    });
    const heal = Math.round(playerMaxHp * 0.08);
    const nextHp = Math.min(playerMaxHp, playerHp + heal);
    setPlayerHp(nextHp);
    setAura((a) => Math.min(100, a + 20));
    triggerCombatAnim('player', 'combat-anim-guard');
    setBattleLog((prev) => [
      `🛡️ ${pMoveset.guard.name} · ${warriorEnergy.chargeLabel} (+${heal} HP, +20% ${warriorEnergy.shortName}).`,
      ...prev.slice(0, 5),
    ]);
    runBossTurn(
      activeChapter,
      nextHp,
      bossHp,
      true,
      bossCharging,
      bossHeavyTelegraph
    );
  };

  const handleUltimate = () => {
    if (!activeChapter || turnBusy || clashActive || aura < 100) return;
    const { playerActor, pMoveset } = getStoryBattleActors(activeChapter);
    unlockPvpAudio();
    playTechniqueCombatSound({
      slot: 'charge',
      skillName: pMoveset.ultimate.name,
      attacker: playerActor,
    });
    setTurnBusy(true);
    setAura(0);
    setClashKind('ultimate');
    clashPowerRef.current = 52;
    setClashPower(52);
    setClashTimeLeft(3400);
    setClashActive(true);
    triggerCombatAnim(
      'player',
      'combat-anim-charge',
      warriorMoveset.accentColor
    );
  };

  const handleUseStoryTacticalItem = (item: ShopItemDef) => {
    if (!activeChapter || turnBusy || clashActive || item.effectKind === 'cosmetic') return;
    const maxBattle = item.perBattleLimit ?? item.storyLimit ?? 1;
    const used = usedItemCounts[item.id] || 0;
    if (used >= maxBattle) return;
    const invEntry = (user.inventory || []).find((e) => e.itemId === item.id && e.quantity > 0);
    if (!invEntry) return;
    if (onConsumeItem && !onConsumeItem(item.id)) return;

    setUsedItemCounts((prev) => ({ ...prev, [item.id]: used + 1 }));
    unlockPvpAudio();
    const val = Number(item.effectValue || 0);
    if (item.effectKind === 'heal_hp') {
      const heal = Math.max(15, Math.round(playerMaxHp * (val > 1 ? val / 100 : val)));
      setPlayerHp((hp) => Math.min(playerMaxHp, hp + heal));
      playConsumeItemSound('heal');
      triggerCombatAnim('player', 'combat-anim-guard');
      setBattleLog((prev) => [`${item.icon} ${item.name}: +${heal} HP restaurados.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'charge_energy') {
      const charge = Math.round(val);
      setAura((a) => Math.min(100, a + charge));
      playConsumeItemSound('energy');
      triggerCombatAnim('player', 'combat-anim-charge', warriorEnergy.color);
      setBattleLog((prev) => [`${item.icon} ${item.name}: +${charge}% ${warriorEnergy.shortName}.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'temp_guard') {
      const heal = val > 0 ? Math.max(8, Math.round(playerMaxHp * (val > 1 ? val / 100 : val))) : 0;
      if (heal > 0) setPlayerHp((hp) => Math.min(playerMaxHp, hp + heal));
      shieldNextHitRef.current = true;
      setShieldNextHit(true);
      setGuarding(true);
      playConsumeItemSound('buff');
      triggerCombatAnim('player', 'combat-anim-guard');
      setBattleLog((prev) => [`${item.icon} ${item.name}: Escudo blindado${heal > 0 ? ` y +${heal} HP` : ''} listos.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'atk_crit_buff') {
      const turns = item.turns || 3;
      setAtkBuffTurns(turns);
      playConsumeItemSound('buff');
      triggerCombatAnim('player', 'combat-anim-charge', '#F59E0B');
      setBattleLog((prev) => [`${item.icon} ${item.name}: +25% ATK y Crítico por ${turns} turnos.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'evasion_agility') {
      evadeNextHitRef.current = true;
      setEvadeNextHit(true);
      playConsumeItemSound('buff');
      triggerCombatAnim('player', 'combat-anim-guard');
      setBattleLog((prev) => [`${item.icon} ${item.name}: Evasión garantizada contra el próximo ataque.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'accuracy_stability') {
      const turns = item.turns || 3;
      setPierceBuffTurns(turns);
      playConsumeItemSound('buff');
      triggerCombatAnim('player', 'combat-anim-charge', '#E62129');
      setBattleLog((prev) => [`${item.icon} ${item.name}: Tus ataques atraviesan guardia por ${turns} turnos.`, ...prev.slice(0, 5)]);
    } else if (item.effectKind === 'emergency_energy') {
      const boost = Math.round(val || 65);
      setAura((a) => Math.min(100, a + boost));
      playConsumeItemSound('energy');
      triggerCombatAnim('player', 'combat-anim-charge', '#EF4444');
      setBattleLog((prev) => [`${item.icon} ${item.name}: +${boost}% ${warriorEnergy.shortName} de emergencia.`, ...prev.slice(0, 5)]);
    }
  };

  const ownedStoryTacticalItems = useMemo(() => {
    const inv = user.inventory || [];
    return inv
      .filter((e) => Number(e.quantity || 0) > 0)
      .map((e) => ({ entry: e, item: getShopItemById(e.itemId) }))
      .filter(
        (row): row is { entry: (typeof inv)[number]; item: ShopItemDef } =>
          Boolean(
            row.item &&
              row.item.category === 'combat_consumable' &&
              row.item.effectKind !== 'auto_revive'
          )
      );
  }, [user.inventory]);

  const ownedStoryAutoReviveQty =
    (user.inventory || []).find((e) => e.itemId === 'tac_phoenix_autorevive')?.quantity || 0;

  if (activeChapter) {
    const boss = getCharacterById(activeChapter.bossCharId);
    const bossStageName =
      boss.stages[
        Math.min(
          boss.stages.length - 1,
          Math.floor((activeChapter.number - 1) / 25)
        )
      ]?.phase || boss.stages[0]?.phase;
    const activeDisplayStageName =
      phase === 'battle' && lockedBattleStage
        ? lockedBattleStage.stageName
        : st.stageName;
    const activeDisplayLevel =
      phase === 'battle' && lockedBattleStage
        ? lockedBattleStage.level
        : st.effectiveLevel;
    const ally = activeChapter.allyCharId
      ? getCharacterById(activeChapter.allyCharId)
      : null;
    const node = activeChapter.nodes[nodeIdx];
    const bossPct = Math.max(
      0,
      Math.round((bossHp / activeChapter.bossHp) * 100)
    );
    const playerPct = Math.max(0, Math.round((playerHp / playerMaxHp) * 100));

    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-[#FCA5A5]">
              Cap. {activeChapter.number} / {STORY_CHAPTERS.length} · {activeChapter.saga}
            </div>
            <h2 className="text-xl font-black text-[#F1F5F9]">
              {activeChapter.title}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? 'Silenciar combate' : 'Activar sonido'}
              title={soundEnabled ? 'Sonido activado' : 'Sonido silenciado'}
              className="min-h-[40px] w-[40px] rounded-xl bg-[#101218] border border-[#1B1E26] hover:border-[#E62129] flex items-center justify-center text-[#8A92A2] hover:text-[#F1F5F9]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#FCA5A5]" />
              ) : (
                <VolumeX className="w-4 h-4" />
              )}
            </button>
            <button
              type="button"
              onClick={exitChapter}
              className="min-h-[40px] px-3.5 rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#8A92A2] hover:text-[#F1F5F9]"
            >
              ← Mapa
            </button>
          </div>
        </div>

        <section
          className="relative overflow-hidden rounded-2xl border p-4 sm:p-5 bg-[radial-gradient(circle_at_50%_15%,rgba(230,33,41,0.08),#07080B_78%)]"
          style={{ borderColor: `${boss.auraColor}55` }}
        >
          {arenaFlashColor && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 pvp-tech-flash"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${arenaFlashColor}44, transparent 72%)`,
              }}
            />
          )}
          <MangaSpeedLinesOverlay
            triggerKey={arenaFlashColor ? `${activeChapter.id}_${playerHp}_${bossHp}_${arenaFlashColor}` : 0}
            color={arenaFlashColor || '#FACC15'}
          />
          {phase === 'battle' && (
            <AnimeVsBanner
              triggerKey={`story_vs_${activeChapter.id}`}
              label={activeChapter.saga}
              left={{
                charId: warrior.id,
                name: warrior.name,
                subtitle: activeDisplayStageName,
                stageName: activeDisplayStageName,
                level: activeDisplayLevel,
                auraColor: warrior.auraColor,
              }}
              right={{
                charId: boss.id,
                name: boss.name,
                subtitle: activeChapter.bossTitle,
                stageName: bossStageName,
                auraColor: boss.auraColor,
              }}
            />
          )}
          <div className="relative z-10 grid grid-cols-2 gap-4 items-center">
            <div className={`flex flex-col items-center text-center ${playerAnim}`}>
              <CharacterAvatar
                charId={warrior.id}
                stageName={activeDisplayStageName}
                level={activeDisplayLevel}
                frameId={user.equippedCosmetics?.frameId}
                size="lg"
                auraStyle="auto"
                showContactShadow
                pose={
                  playerAnim.includes('hit')
                    ? 'hit'
                    : guarding
                    ? 'guard'
                    : playerAnim.includes('attack') || playerAnim.includes('special')
                    ? 'attack'
                    : playerAnim.includes('charge')
                    ? 'charge'
                    : 'idle'
                }
              />
              <div className="text-xs font-extrabold text-[#F1F5F9] mt-2 truncate max-w-full">
                {warrior.name}
              </div>
              <div
                className="text-[11px] font-bold truncate max-w-full"
                style={{ color: warrior.auraColor }}
              >
                {activeDisplayStageName}
              </div>
              {phase === 'battle' && (
                <div className="w-full max-w-[150px] mt-2">
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mb-1">
                    <span className="text-[#22C55E]">HP</span>
                    <span>
                      {playerHp}/{playerMaxHp}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full bg-[#22C55E] transition-all duration-300"
                      style={{ width: `${playerPct}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mt-1.5 mb-0.5">
                    <span className="truncate" style={{ color: warriorEnergy.color }}>
                      {warriorEnergy.barLabel}
                    </span>
                    <span>{aura}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${aura}%`,
                        background: `linear-gradient(90deg, ${warriorEnergy.barGradientFrom}, ${warriorEnergy.barGradientTo})`,
                      }}
                    />
                  </div>
                  {guarding && (
                    <div className="mt-1.5 text-[11px] font-bold text-[#22C55E]">
                      🛡️ Guardia activa
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className={`flex flex-col items-center text-center ${bossAnim}`}>
              <CharacterAvatar
                charId={boss.id}
                stageName={bossStageName}
                size="lg"
                auraStyle="auto"
                showContactShadow
                pose={
                  bossAnim.includes('hit')
                    ? 'hit'
                    : bossAnim.includes('attack') || bossAnim.includes('special')
                    ? 'attack'
                    : bossAnim.includes('charge')
                    ? 'charge'
                    : 'idle'
                }
              />
              <div className="text-xs font-extrabold text-[#F1F5F9] mt-2 truncate max-w-full">
                {boss.name}
              </div>
              <div
                className="text-[11px] font-bold truncate max-w-full"
                style={{ color: boss.auraColor }}
              >
                {activeChapter.bossTitle}
              </div>
              {phase === 'battle' && (
                <div className="w-full max-w-[150px] mt-2">
                  <div className="flex justify-between text-[11px] font-bold tabular-nums mb-1">
                    <span className="text-[#EF4444]">HP Jefe</span>
                    <span>
                      {bossHp}/{activeChapter.bossHp}
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#EF4444] to-[#F97316] transition-all duration-300"
                      style={{ width: `${bossPct}%` }}
                    />
                  </div>
                  {activeChapter.bossDefensePct ? (
                    <div className="mt-1.5 text-[10px] font-bold text-[#8A92A2] tabular-nums">
                      ATK {activeChapter.bossAtk} · Res. {Math.round(activeChapter.bossDefensePct * 100)}%
                      {diffCfg.enrageBonus > 0 &&
                        bossHp > 0 &&
                        bossHp <= activeChapter.bossHp * 0.45 && (
                          <span className="ml-1 text-orange-300 font-black">· 🔥 Fase 2</span>
                        )}
                    </div>
                  ) : null}
                  {bossCharging && (
                    <div className="mt-1 text-[11px] font-black text-[#FACC15] animate-pulse">
                      ⚠️ Cargando Técnica
                    </div>
                  )}
                  {bossHeavyTelegraph && !bossCharging && (
                    <div className="mt-1 text-[11px] font-black text-[#EF4444] animate-pulse">
                      💢 Golpe Pesado Inminente
                    </div>
                  )}
                  {bossGuarding && !bossCharging && !bossHeavyTelegraph && (
                    <div className="mt-1 text-[11px] font-bold text-amber-300">
                      🛡️ Jefe en Guardia
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {ally && phase === 'dialogue' && (
            <div className="mt-4 pt-3 border-t border-[#1B1E26]/80 flex items-center justify-center gap-2.5 text-xs text-[#8A92A2]">
              <CharacterAvatar charId={ally.id} size="xs" />
              <span>
                Aliado en escena:{' '}
                <strong className="text-[#F1F5F9]">{ally.name}</strong>
              </span>
            </div>
          )}
        </section>

        {phase === 'dialogue' && node && (
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            {pendingReply ? (
              <>
                <div className="flex items-start gap-3">
                  <CharacterAvatar
                    charId={pendingReply.replySpeakerCharId}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-[#FACC15]">
                      {pendingReply.replySpeaker}
                    </div>
                    <p className="text-sm text-[#F1F5F9] mt-1 leading-relaxed">
                      “{interpolate(pendingReply.replyText)}”
                    </p>
                    <div className="mt-2.5 text-xs font-bold text-amber-300">
                      ✨ Ventaja obtenida: {pendingReply.buffLabel}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleAdvanceDialogue}
                  className="min-h-[48px] w-full rounded-xl af-crimson-btn text-white font-black text-sm inline-flex items-center justify-center gap-2"
                >
                  <Swords className="w-4 h-4" />
                  ¡Iniciar Combate!
                </button>
              </>
            ) : (
              <>
                <div className="flex items-start gap-3">
                  <CharacterAvatar charId={node.speakerCharId} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-extrabold text-[#FCA5A5]">
                      {node.speaker}
                    </div>
                    <p className="text-sm text-[#F1F5F9] mt-1 leading-relaxed">
                      “{interpolate(node.text)}”
                    </p>
                  </div>
                </div>

                {node.choices && node.choices.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <div className="text-xs font-bold text-[#8A92A2]">
                      Elige tu respuesta táctica:
                    </div>
                    {node.choices.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleChooseOption(activeChapter, opt)}
                        className="min-h-[48px] w-full text-left px-4 py-3 rounded-xl bg-[#07080B] border border-[#1B1E26] hover:border-[#FACC15] transition-colors flex items-center justify-between gap-3"
                      >
                        <span className="text-xs sm:text-sm font-bold text-[#F1F5F9]">
                          {opt.label}
                        </span>
                        <ChevronRight className="w-4 h-4 text-[#FACC15] shrink-0" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleAdvanceDialogue}
                    className="min-h-[46px] w-full rounded-xl bg-[#180B0E] border border-[#E62129]/60 text-[#F1F5F9] font-bold text-sm inline-flex items-center justify-center gap-2 hover:border-[#FACC15]"
                  >
                    Continuar
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </>
            )}
          </section>
        )}

        {phase === 'battle' && (
          <section className="bg-[#0A0B0F] border border-[#1B1E26] rounded-2xl p-4 sm:p-5 flex flex-col gap-4">
            {clashActive ? (
              <div className="rounded-2xl bg-[#07080B] border-2 border-[#FACC15] p-4 text-center flex flex-col gap-3">
                <div className="text-sm font-black text-[#FACC15]">
                  ⚡{' '}
                  {clashKind === 'ultimate'
                    ? `¡${warriorEnergy.clashLabel.toUpperCase()}: ${warriorMoveset.ultimate.name.toUpperCase()}!`
                    : `¡BLOQUEA ${activeChapter.bossSignatureMove}!`}
                </div>
                <div className="text-xs text-[#8A92A2] tabular-nums">
                  ¡Toca el botón rápidamente! Tiempo:{' '}
                  {(clashTimeLeft / 1000).toFixed(1)}s
                </div>
                <div className="h-5 rounded-full bg-[#101218] border border-[#1B1E26] overflow-hidden relative">
                  <div
                    className="h-full bg-gradient-to-r from-[#E62129] via-[#FACC15] to-[#22C55E] transition-all duration-75"
                    style={{ width: `${Math.round(clashPower)}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                    style={{ left: '62%' }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleTapClash}
                  className="min-h-[60px] w-full rounded-xl af-crimson-btn text-white font-black text-base active:scale-95 transition-transform shadow-[0_0_20px_rgba(230,33,41,0.35)]"
                >
                  ⚡ ¡{warriorEnergy.chargeLabel.toUpperCase()}! ({Math.round(clashPower)}%)
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  disabled={turnBusy}
                  onClick={handleStrike}
                  className="min-w-0 min-h-[58px] px-3 py-2 rounded-xl bg-[#180B0E] border border-[#E62129]/60 text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                    <Swords className="w-3.5 h-3.5 text-[#FCA5A5] shrink-0" />
                    <span className="truncate">{warriorMoveset.physical.name}</span>
                  </span>
                  <span className="text-[10px] font-semibold text-[#FCA5A5] truncate max-w-full">
                    Físico · +30% {warriorEnergy.shortName}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={turnBusy || aura < diffCfg.specialCost}
                  onClick={handleSpecial}
                  className={`min-w-0 min-h-[58px] px-3 py-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                    aura >= diffCfg.specialCost && !turnBusy
                      ? 'bg-[#101218] text-[#F1F5F9]'
                      : 'bg-[#07080B] border-[#1B1E26] text-[#8A92A2] opacity-45 cursor-not-allowed'
                  }`}
                  style={{
                    borderColor:
                      aura >= diffCfg.specialCost && !turnBusy
                        ? `${warriorMoveset.accentColor}99`
                        : '#1B1E26',
                  }}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                    <Sparkles
                      className="w-3.5 h-3.5 shrink-0"
                      style={{
                        color:
                          aura >= diffCfg.specialCost
                            ? warriorMoveset.accentColor
                            : '#8A92A2',
                      }}
                    />
                    <span className="truncate">{warriorMoveset.special.name}</span>
                  </span>
                  <span
                    className="text-[10px] font-semibold truncate max-w-full"
                    style={{
                      color:
                        aura >= diffCfg.specialCost ? warriorEnergy.color : '#8A92A2',
                    }}
                  >
                    {aura >= diffCfg.specialCost
                      ? `Especial · -${diffCfg.specialCost}% ${warriorEnergy.shortName}`
                      : `Especial (${aura}/${diffCfg.specialCost}% ${warriorEnergy.shortName})`}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={turnBusy}
                  onClick={handleGuard}
                  className="min-w-0 min-h-[58px] px-3 py-2 rounded-xl bg-[#101218] border border-[#22C55E]/50 text-[#F1F5F9] flex flex-col items-center justify-center gap-0.5 disabled:opacity-45 active:scale-[0.98] transition-transform"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                    <Shield className="w-3.5 h-3.5 text-[#22C55E] shrink-0" />
                    <span className="truncate">{warriorMoveset.guard.name}</span>
                  </span>
                  <span className="text-[10px] font-semibold text-[#22C55E] truncate max-w-full">
                    +HP · +20% {warriorEnergy.shortName}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={turnBusy || aura < 100}
                  onClick={handleUltimate}
                  className={`min-w-0 min-h-[58px] px-3 py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                    aura >= 100 && !turnBusy
                      ? 'af-crimson-btn text-white shadow-[0_0_16px_rgba(230,33,41,0.35)]'
                      : 'bg-[#07080B] border border-[#1B1E26] text-[#8A92A2] opacity-45 cursor-not-allowed'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-black max-w-full">
                    <Flame className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{warriorMoveset.ultimate.name}</span>
                  </span>
                  <span className="text-[10px] font-semibold opacity-90 truncate max-w-full">
                    {aura >= 100
                      ? `¡Definitiva · ${warriorEnergy.clashLabel}!`
                      : `Definitiva (${aura}/100%)`}
                  </span>
                </button>
              </div>
            )}

            {/* Mochila Táctica de Historia */}
            {!clashActive && (ownedStoryTacticalItems.length > 0 || ownedStoryAutoReviveQty > 0 || autoReviveUsed > 0) && (
              <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-amber-300">
                    Mochila Táctica (No gasta turno)
                  </span>
                  <span className="text-slate-400 tabular-nums">
                    🔥 Auto-Revivir: {autoReviveUsed}/{STORY_AUTOREVIVE_LIMIT} usado en batalla
                    {ownedStoryAutoReviveQty > 0 ? ` · x${ownedStoryAutoReviveQty} en mochila` : ''}
                  </span>
                </div>
                {ownedStoryTacticalItems.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {ownedStoryTacticalItems.map(({ entry, item }) => {
                      const maxBattle = item.perBattleLimit ?? item.storyLimit ?? 1;
                      const used = usedItemCounts[item.id] || 0;
                      const blocked = turnBusy || used >= maxBattle;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          disabled={blocked}
                          onClick={() => handleUseStoryTacticalItem(item)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 transition ${
                            blocked
                              ? 'bg-[#0A0B0F] border-[#1B1E26] text-slate-500 opacity-55 cursor-not-allowed'
                              : 'bg-[#101218] border-amber-500/40 hover:border-amber-400 text-white'
                          }`}
                        >
                          <span>{item.icon}</span>
                          <span>{item.name}</span>
                          <span className="text-[10px] text-amber-300 tabular-nums">
                            x{entry.quantity} ({used}/{maxBattle})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
                {(atkBuffTurns > 0 || pierceBuffTurns > 0 || evadeNextHit || shieldNextHit) && (
                  <div className="flex flex-wrap gap-3 text-[11px] text-amber-300 font-semibold">
                    {atkBuffTurns > 0 && <span>⚔️ +30% ATK/Crít ({atkBuffTurns}t)</span>}
                    {pierceBuffTurns > 0 && <span>🎯 Perforación ({pierceBuffTurns}t)</span>}
                    {evadeNextHit && <span>💨 Evasión lista</span>}
                    {shieldNextHit && <span>🛡️ Escudo -50% listo</span>}
                  </div>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 flex flex-col gap-1.5">
              {battleLog.map((entry, idx) => (
                <div
                  key={idx}
                  className={`text-xs ${
                    idx === 0 ? 'text-[#F1F5F9] font-bold' : 'text-[#8A92A2]'
                  }`}
                >
                  {entry}
                </div>
              ))}
            </div>
          </section>
        )}

        {(phase === 'victory' || phase === 'defeat') && (
          <section
            className={`rounded-2xl border p-5 text-center flex flex-col gap-4 ${
              phase === 'victory'
                ? 'bg-[radial-gradient(circle_at_50%_15%,rgba(202,138,4,0.07),#0A0B0F_75%)] border-[#FACC15]/55'
                : 'bg-[#0A0B0F] border-[#EF4444]/45'
            }`}
          >
            <div className="text-3xl" aria-hidden="true">
              {phase === 'victory' ? '🏆' : '💥'}
            </div>
            <h3 className="text-xl font-black text-[#F1F5F9]">
              {phase === 'victory'
                ? `¡Capítulo ${activeChapter.number} Superado!`
                : 'Derrota Táctica'}
            </h3>
            <p className="text-sm text-[#8A92A2] leading-relaxed">
              {interpolate(
                phase === 'victory'
                  ? activeChapter.victoryText
                  : activeChapter.defeatText
              )}
            </p>

            {phase === 'victory' && storyVictoryQuote && (
              <div
                className="rounded-xl bg-[#07080B] border px-3.5 py-2.5 text-left"
                style={{ borderColor: `${warriorEnergy.color}66` }}
              >
                <div
                  className="text-[11px] font-extrabold uppercase tracking-wider"
                  style={{ color: warriorEnergy.color }}
                >
                  {warrior.name} ({st.stageName}):
                </div>
                <p className="text-xs sm:text-sm font-bold text-[#F1F5F9] italic mt-0.5 leading-snug">
                  “{storyVictoryQuote}”
                </p>
              </div>
            )}

            {phase === 'victory' && earnedXpThisRun > 0 && (
              <div className="rounded-xl bg-[#07080B] border border-[#22C55E]/40 p-3 text-xs font-extrabold text-[#22C55E] tabular-nums">
                ⚡ Recompensa diaria acreditada: +{earnedXpThisRun} XP
                {earnedCoinsThisRun > 0 ? ` · 🪙 +${earnedCoinsThisRun} monedas` : ''}
                {earnedSecondaryThisRun > 0
                  ? ` · ${SECONDARY_CURRENCY_ICON} +${earnedSecondaryThisRun} ${SECONDARY_CURRENCY_NAME}`
                  : ''}{' '}
                para {warrior.name} · Próximo capítulo nuevo disponible mañana
              </div>
            )}

            {phase === 'victory' && earnedXpThisRun === 0 && (
              <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3 text-xs font-bold text-[#8A92A2]">
                Capítulo completado en modo práctica (ya habías reclamado su recompensa diaria).
              </div>
            )}

            {phase === 'victory' && sagaChestThisRun && (
              <ChestRewardCard chest={sagaChestThisRun} />
            )}
            {phase === 'victory' && standardChestThisRun && (
              <ChestRewardCard chest={standardChestThisRun} />
            )}
            {phase === 'victory' && (bodegaSagaThisRun || bodegaStandardThisRun) && (
              <div className="rounded-xl border border-[#FACC15]/55 bg-[#161306] p-3.5 text-left space-y-2">
                <div className="text-xs font-black text-[#FACC15]">
                  🎁 Cofre(s) enviados a tu Bodega
                </div>
                <div className="flex flex-wrap gap-2">
                  {[bodegaSagaThisRun, bodegaStandardThisRun]
                    .filter((c): c is BodegaChestItem => Boolean(c))
                    .map((chest) => (
                      <div
                        key={chest.uid}
                        className="px-2.5 py-1.5 rounded-lg bg-[#0A0B0F] border text-xs font-extrabold text-[#F8FAFC]"
                        style={{ borderColor: `${chest.accentColor}77` }}
                      >
                        {chest.name} ·{' '}
                        <span style={{ color: chest.accentColor }}>{chest.rarity}</span>
                      </div>
                    ))}
                </div>
                {onOpenBodega && (
                  <button
                    type="button"
                    onClick={() => {
                      exitChapter();
                      onOpenBodega();
                    }}
                    className="min-h-[38px] px-3.5 rounded-xl bg-gradient-to-br from-[#FACC15] to-[#D97706] text-[#030406] text-xs font-black"
                  >
                    Abrir ahora en Bodega
                  </button>
                )}
              </div>
            )}

            <div className="rounded-xl bg-[#07080B] border border-[#1B1E26] p-3.5 text-left space-y-2.5">
              <div className="text-xs font-extrabold text-[#FCA5A5] flex items-center gap-1.5">
                <Dumbbell className="w-3.5 h-3.5 shrink-0" />
                Misión Gym ·{' '}
                {activeRoutine
                  ? `Tu Rutina: ${activeRoutine.name}`
                  : activeChapter.missionName}
              </div>
              {activeRoutine ? (
                <>
                  <p className="text-xs text-[#8A92A2]">
                    Basada en tu rutina guardada ({activeRoutine.exercises.length} ejercicios):{' '}
                    <span className="text-[#F1F5F9]">
                      {activeRoutine.exercises
                        .slice(0, 4)
                        .map((re) => {
                          const ex = getExerciseById(re.exId, user);
                          return ex ? `${ex.name} (${re.sets}×${re.targetReps})` : '';
                        })
                        .filter(Boolean)
                        .join(' · ')}
                      {activeRoutine.exercises.length > 4
                        ? ` · +${activeRoutine.exercises.length - 4} más`
                        : ''}
                    </span>
                  </p>
                  {validRoutines.length > 1 && (
                    <select
                      aria-label="Seleccionar rutina para misión gym"
                      value={activeRoutine.id}
                      onChange={(e) => onSetStoryRoutine(e.target.value)}
                      className="w-full min-h-[38px] bg-[#0A0B0F] border border-[#1B1E26] rounded-lg px-2.5 text-xs font-semibold text-[#F1F5F9]"
                    >
                      {validRoutines.map((r) => (
                        <option key={r.id} value={r.id}>
                          Rutina: {r.name} ({r.exercises.length} ej.)
                        </option>
                      ))}
                    </select>
                  )}
                </>
              ) : (
                <p className="text-xs text-[#8A92A2]">
                  {activeChapter.missionDesc}
                </p>
              )}
              <button
                type="button"
                onClick={() =>
                  onStartMissionWorkout(activeChapter, activeRoutine?.id)
                }
                className="min-h-[44px] w-full rounded-xl af-crimson-btn text-white font-black text-xs inline-flex items-center justify-center gap-2"
              >
                <Dumbbell className="w-4 h-4" />
                {activeRoutine
                  ? `Entrenar "${activeRoutine.name}" (+XP Real)`
                  : 'Entrenar Misión en el Gimnasio (+XP Real)'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => openChapter(activeChapter)}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] inline-flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Rejugar
              </button>
              <button
                type="button"
                onClick={exitChapter}
                className="min-h-[44px] rounded-xl bg-[#180B0E] border border-[#E62129]/60 text-white text-xs font-black"
              >
                Volver al Mapa
              </button>
            </div>
          </section>
        )}
      </div>
    );
  }

  const completedCount = story.completedChapters.length;
  const pct = Math.round((completedCount / STORY_CHAPTERS.length) * 100);
  const medalTally = { normal: 0, hard: 0, nightmare: 0 };
  for (const chId of story.completedChapters) {
    const m = storyMedals[chId];
    if (m === 'nightmare') medalTally.nightmare += 1;
    else if (m === 'hard') medalTally.hard += 1;
    else if (m === 'normal') medalTally.normal += 1;
  }
  const sagaStartIdx = (selectedSaga - 1) * 10;
  const visibleChapters = STORY_CHAPTERS.slice(sagaStartIdx, sagaStartIdx + 10);
  const towerRecord = Math.max(
    0,
    Number(user.towerBestFloor || user.survivalBestWave || 0)
  );
  const roomRecord = Math.max(0, Number(user.roomBestFloor || 0));

  return (
    <div className="flex flex-col gap-5">
      {/* Combat Mode Switcher: Historia vs Torre vs Salas */}
      <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-[#080A10] border border-[#1E2432] shadow-[0_10px_28px_rgba(0,0,0,0.4)]">
        <button
          type="button"
          onClick={() => {
            clearBossTurnTimer();
            stopAllCombatAudio();
            setCombatSubMode('story');
          }}
          className={`min-h-[48px] px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-sm font-black flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-all text-center leading-tight ${
            combatSubMode === 'story'
              ? 'bg-gradient-to-br from-[#E62129] to-[#991B1B] text-white shadow-[0_0_14px_rgba(230,33,41,0.3)] border border-[#FB7185]/55'
              : 'text-[#8A92A2] hover:text-[#F1F5F9] hover:bg-[#10141E]'
          }`}
        >
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#FDE047]" />
            <span>Historia</span>
          </span>
          <span className="text-[9px] sm:text-[11px] font-bold opacity-85 tabular-nums">
            {completedCount}/{STORY_CHAPTERS.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            clearBossTurnTimer();
            stopAllCombatAudio();
            setCombatSubMode('tower_ascent');
          }}
          className={`min-h-[48px] px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-sm font-black flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-all text-center leading-tight ${
            combatSubMode === 'tower_ascent'
              ? 'bg-gradient-to-br from-[#E62129] to-[#991B1B] text-white shadow-[0_0_16px_rgba(230,33,41,0.32)] border border-[#FB7185]/55'
              : 'text-[#8A92A2] hover:text-rose-200 hover:bg-[#160B0E]'
          }`}
        >
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Flame className="w-3.5 h-3.5 shrink-0 text-[#FDE047]" />
            <span>Torre</span>
          </span>
          {towerRecord > 0 ? (
            <span className="text-[9px] sm:text-[11px] font-bold opacity-90 tabular-nums">
              Piso {towerRecord} · Alta
            </span>
          ) : (
            <span className="text-[9px] sm:text-[10px] font-bold opacity-80">
              Ascenso
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            clearBossTurnTimer();
            stopAllCombatAudio();
            setCombatSubMode('tower');
          }}
          className={`min-h-[48px] px-1.5 sm:px-3 rounded-xl text-[11px] sm:text-sm font-black flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 transition-all text-center leading-tight ${
            combatSubMode === 'tower'
              ? 'bg-gradient-to-br from-[#0F766E] to-[#115E59] text-[#F1F5F9] shadow-sm border border-[#2DD4BF]/55'
              : 'text-[#8A92A2] hover:text-teal-200 hover:bg-[#0B1415]'
          }`}
        >
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Swords className="w-3.5 h-3.5 shrink-0 text-[#2DD4BF]" />
            <span>Salas</span>
          </span>
          {roomRecord > 0 && (
            <span className="text-[9px] sm:text-[11px] font-bold opacity-85 tabular-nums">
              Sala {roomRecord}
            </span>
          )}
        </button>
      </div>

      {combatSubMode === 'tower_ascent' ? (
        <div className="space-y-3">
          <BattlePassPanel
            user={user}
            onClaimTier={onClaimBattlePassTier}
            onClaimAllTiers={onClaimAllBattlePassTiers}
          />
          <TowerAscentMode
          user={user}
          soundEnabled={soundEnabled}
          onToggleSound={toggleSound}
          onFloorCleared={onTowerFloorCleared}
          onAwardRunChest={
            onAwardRunChest
              ? (clearedFloors, sagaId, reason) =>
                  onAwardRunChest(clearedFloors, sagaId, reason, 'torre')
              : undefined
          }
          onOpenBodega={onOpenBodega}
          onAcknowledgeNewContent={onAcknowledgeNewContent}
          onBuyAccessory={onBuyAccessory}
          onEquipAccessory={onEquipAccessory}
          onEquipBestAccessories={onEquipBestAccessories}
          onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
          onBuyPet={onBuyPet}
          onEquipPet={onEquipPet}
          onToggleFavoritePet={onToggleFavoritePet}
          onOpenPetPack={onOpenPetPack}
          onDiscoverRoomCodex={onDiscoverRoomCodex}
          onAwardRunMissionReward={onAwardRunMissionReward}
          onConsumeSalasWorkoutBoost={onConsumeSalasWorkoutBoost}
          />
        </div>
      ) : combatSubMode === 'tower' ? (
        <div className="space-y-3">
          <BattlePassPanel
            user={user}
            onClaimTier={onClaimBattlePassTier}
            onClaimAllTiers={onClaimAllBattlePassTiers}
          />
          <RoomTowerMode
            user={user}
            soundEnabled={soundEnabled}
            onToggleSound={toggleSound}
            onRoomCleared={onRoomCleared}
            onAwardRunChest={
              onAwardRunChest
                ? (clearedRooms, sagaId, reason) =>
                    onAwardRunChest(clearedRooms, sagaId, reason, 'salas')
                : undefined
            }
            onOpenBodega={onOpenBodega}
            onAcknowledgeNewContent={onAcknowledgeNewContent}
            onBuyAccessory={onBuyAccessory}
            onEquipAccessory={onEquipAccessory}
            onEquipBestAccessories={onEquipBestAccessories}
            onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
            onBuyPet={onBuyPet}
            onEquipPet={onEquipPet}
            onToggleFavoritePet={onToggleFavoritePet}
            onOpenPetPack={onOpenPetPack}
            onDiscoverRoomCodex={onDiscoverRoomCodex}
            onAwardRunMissionReward={onAwardRunMissionReward}
            onConsumeSalasWorkoutBoost={onConsumeSalasWorkoutBoost}
            onSwitchCharacter={onSwitchCharacter}
          />
        </div>
      ) : (
        <>
          {/* Hero Warrior Combat Status + Daily Limit Card */}
          <section
            className="af-card-hero rounded-2xl p-5"
            style={{ borderColor: `${warrior.auraColor}55` }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CharacterAvatar
                  charId={warrior.id}
                  stageName={st.stageName}
                  level={st.effectiveLevel}
                  frameId={user.equippedCosmetics?.frameId}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase tracking-wider text-[#FACC15] flex flex-wrap items-center gap-1.5">
                    <span>Modo Historia · 100 Capítulos (1 por día)</span>
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[9.5px] font-black tracking-wide ${
                        difficulty === 'nightmare'
                          ? 'bg-red-500/20 border-red-400/50 text-red-200'
                          : difficulty === 'hard'
                          ? 'bg-orange-500/20 border-orange-400/50 text-orange-200'
                          : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                      }`}
                    >
                      {diffCfg.badge}
                    </span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
                    {warrior.name} — {alignmentTitle}
                  </h2>
                  <p className="text-xs text-[#8A92A2] mt-0.5 tabular-nums">
                    Nv.{lv.level} · {st.stageName} · HP {playerMaxHp} · ATK {playerBaseAtk}
                    {combatScaling.furyActive && (
                      <span className="ml-1.5 text-[#FB923C] font-black">
                        · 🔥 Furia +{combatScaling.furyAtkBonusPct}% ({formatFuryCountdown(combatScaling.furyRemainingMs)})
                      </span>
                    )}
                  </p>
                </div>
              </div>

          <div className="af-card rounded-xl px-4 py-2.5 text-center shrink-0">
            <div className="text-lg font-black text-[#FACC15] tabular-nums">
              <AnimatedCounter value={completedCount} durationMs={460} /> / {STORY_CHAPTERS.length}
            </div>
            <div className="text-[11px] font-semibold text-[#8A92A2]">
              Capítulos ({pct}%)
            </div>
          </div>
        </div>

        <div className="mt-4 af-progress-bar h-2.5">
          <div
            className="af-progress-fill bg-gradient-to-r from-[#E62129] via-[#F59E0B] to-[#FACC15]"
            style={{ width: `${pct}%`, color: '#F59E0B' }}
          />
        </div>

        {/* Difficulty Selector */}
        <div className="mt-3.5 rounded-xl bg-[#070910] border border-[#1E2534] p-2.5 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="font-black uppercase tracking-wider text-slate-300">
              Dificultad del combate
            </span>
            <span className="font-bold text-[#FACC15]">{diffCfg.desc}</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {(['normal', 'hard', 'nightmare'] as StoryDifficulty[]).map((diffKey) => {
              const cfg = STORY_DIFFICULTY_CONFIG[diffKey];
              const active = difficulty === diffKey;
              return (
                <button
                  key={diffKey}
                  type="button"
                  onClick={() => handleSelectDifficulty(diffKey)}
                  className={`min-h-[34px] rounded-lg border text-[11px] font-black transition-colors ${
                    active
                      ? diffKey === 'nightmare'
                        ? 'bg-red-500/25 border-red-400 text-red-100'
                        : diffKey === 'hard'
                        ? 'bg-orange-500/25 border-orange-400 text-orange-100'
                        : 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[#0C1018] border-[#1B2230] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cfg.badge}
                </button>
              );
            })}
          </div>
          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#181F2E] text-[10.5px]">
            <span className="font-bold uppercase tracking-wider text-slate-400">
              Medallas de jefes
            </span>
            <div className="flex items-center gap-2 font-black tabular-nums">
              <span className="text-sky-200" title="Normal">
                ⚔️ {medalTally.normal}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-orange-200" title="Difícil">
                🔥 {medalTally.hard}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-red-200" title="Pesadilla">
                ☠️ {medalTally.nightmare}
              </span>
            </div>
          </div>
        </div>

        {/* Daily Cooldown Banner */}
        <div
          className={`mt-4 rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 text-xs ${
            dailyStatus.canCompleteNewChapter
              ? 'bg-[#22C55E]/10 border-[#22C55E]/40 text-[#86EFAC]'
              : 'bg-[#FACC15]/10 border-[#FACC15]/40 text-[#FDE68A]'
          }`}
        >
          <CalendarClock className="w-4 h-4 shrink-0" />
          {dailyStatus.canCompleteNewChapter ? (
            <span>
              <strong>Capítulo diario disponible:</strong> completa 1 capítulo nuevo hoy para ganar su XP.
            </span>
          ) : (
            <span>
              <strong>Límite diario alcanzado (1/día):</strong> próximo capítulo nuevo en{' '}
              <strong className="tabular-nums">
                {formatDailyCountdown(dailyStatus.remainingMs)}
              </strong>{' '}
              ({dailyStatus.nextAvailableDate?.toLocaleDateString('es-ES', {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
              })}
              ). Puedes seguir haciendo misiones gym o rejugar capítulos completados.
            </span>
          )}
        </div>

        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#8A92A2] tabular-nums">
            <span>
              🛡️ Honor:{' '}
              <strong className="text-[#22C55E]">{story.alignment.honor}</strong>
            </span>
            <span>
              🔥 Furia:{' '}
              <strong className="text-[#EF4444]">{story.alignment.fury}</strong>
            </span>
            <span>
              🎯 Estrategia:{' '}
              <strong className="text-[#FCA5A5]">
                {story.alignment.strategy}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#8A92A2] font-semibold whitespace-nowrap">
              🏋️ Tu Rutina Gym:
            </span>
            {validRoutines.length > 1 && activeRoutine ? (
              <select
                aria-label="Tu rutina asignada al Modo Historia"
                value={activeRoutine.id}
                onChange={(e) => onSetStoryRoutine(e.target.value)}
                className="min-h-[34px] max-w-[220px] bg-[#07080B] border border-[#1B1E26] rounded-lg px-2.5 text-xs font-bold text-[#FACC15]"
              >
                {validRoutines.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            ) : (
              <span className="font-bold text-[#FACC15] truncate max-w-[200px]">
                {activeRoutine ? activeRoutine.name : 'Misión base'}
              </span>
            )}
          </div>
        </div>

        {/* Alignment Bonus Summary Bar */}
        {(() => {
          const { honor, fury, strategy } = story.alignment;
          const totalPts = Math.max(1, honor + fury + strategy);
          const honorPct = Math.round((honor / totalPts) * 100);
          const furyPct = Math.round((fury / totalPts) * 100);
          const stratPct = Math.round((strategy / totalPts) * 100);
          const dominant =
            honor === 0 && fury === 0 && strategy === 0
              ? 'none'
              : honor >= fury && honor >= strategy
              ? 'honor'
              : fury >= honor && fury >= strategy
              ? 'fury'
              : 'strategy';
          const dominantLabel =
            dominant === 'honor'
              ? '🛡️ Camino del Honor · Defensa y recuperación estable'
              : dominant === 'fury'
              ? '🔥 Camino de la Furia · Presión ofensiva y golpes críticos'
              : dominant === 'strategy'
              ? '🎯 Camino de Estrategia · Control táctico y precisión'
              : '⚖️ Aún sin camino dominante · Elige decisiones en cada capítulo';
          const completedDefs = STORY_CHAPTERS.filter((ch) =>
            story.completedChapters.includes(ch.id)
          );
          return (
            <div className="mt-3.5 space-y-2.5">
              <div className="rounded-xl border border-[#1E2432] bg-[#07090F] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-[#F1F5F9]">
                    Alineación activa
                  </span>
                  <span className="text-[10.5px] font-bold text-[#FACC15]">
                    {dominantLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10.5px] tabular-nums">
                  {[
                    { key: 'honor', label: 'Honor', val: honor, pct: honorPct, col: '#22C55E', bonus: '+Guardia' },
                    { key: 'fury', label: 'Furia', val: fury, pct: furyPct, col: '#EF4444', bonus: '+Daño' },
                    { key: 'strategy', label: 'Estrategia', val: strategy, pct: stratPct, col: '#38BDF8', bonus: '+Control' },
                  ].map((item) => (
                    <div key={item.key} className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-slate-300">{item.label}</span>
                        <span className="font-black" style={{ color: item.col }}>
                          {item.val}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#151A26] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${honor + fury + strategy === 0 ? 0 : Math.max(8, item.pct)}%`,
                            backgroundColor: item.col,
                          }}
                        />
                      </div>
                      <div className="text-[9.5px] text-slate-400">
                        {dominant === item.key ? `Activo: ${item.bonus}` : `Sube con ${item.label}`}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[10.5px] text-[#94A3B8] leading-snug">
                  Para cambiar tu título o bonus en próximas sagas, selecciona respuestas del otro camino al completar capítulos nuevos o rejugar escenas.
                </p>
              </div>

              {/* Collapsible Timeline / Scene Gallery */}
              <div className="rounded-xl border border-[#1E2432] bg-[#07090F] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setTimelineOpen((o) => !o)}
                  className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#0D111A] transition-colors"
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-[#E2E8F0]">
                    <History className="w-3.5 h-3.5 text-[#FACC15]" />
                    Línea de tiempo y decisiones ({completedDefs.length})
                  </span>
                  {timelineOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                {timelineOpen && (
                  <div className="px-3 pb-3 pt-1 border-t border-[#161B26] max-h-64 overflow-y-auto space-y-1.5">
                    {completedDefs.length === 0 ? (
                      <p className="text-[11px] text-slate-400 py-2">
                        Completa tu primer capítulo para desbloquear tu galería de escenas y decisiones.
                      </p>
                    ) : (
                      completedDefs.map((ch) => {
                        const choiceKey = story.choices[ch.id];
                        const badge =
                          choiceKey === 'honor'
                            ? { txt: '🛡️ Honor', cls: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10' }
                            : choiceKey === 'fury'
                            ? { txt: '🔥 Furia', cls: 'text-rose-300 border-rose-500/40 bg-rose-500/10' }
                            : choiceKey === 'strategy'
                            ? { txt: '🎯 Estrategia', cls: 'text-sky-300 border-sky-500/40 bg-sky-500/10' }
                            : { txt: '✓ Completado', cls: 'text-slate-300 border-slate-600/40 bg-slate-700/20' };
                        return (
                          <div
                            key={ch.id}
                            className="rounded-lg border border-[#19202D] bg-[#0B0F17] px-2.5 py-2 flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0">
                              <div className="font-bold text-[#F1F5F9] truncate">
                                Cap. {ch.number} · {ch.title}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {ch.saga} · +{ch.xpReward} XP
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-md border text-[10px] font-black shrink-0 ${badge.cls}`}
                            >
                              {badge.txt}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </section>

      {/* Saga-Themed Animated New Chapter / Boss Available Banner */}
      {dailyStatus.canCompleteNewChapter && (() => {
        const nextCh = STORY_CHAPTERS.find(
          (ch) => !story.completedChapters.includes(ch.id)
        );
        if (!nextCh) return null;
        const nextBoss = getCharacterById(nextCh.bossCharId);
        const bossAura = nextBoss.auraColor || '#FACC15';
        const targetSaga = Math.floor((nextCh.number - 1) / 10) + 1;
        return (
          <button
            type="button"
            onClick={() => setSelectedSaga(targetSaga)}
            className="af-shonen-shimmer relative w-full overflow-hidden rounded-2xl border p-3.5 text-left flex items-center justify-between gap-3 transition hover:brightness-110"
            style={{
              borderColor: `${bossAura}88`,
              background: `linear-gradient(115deg, ${bossAura}26 0%, rgba(11,14,24,0.96) 52%, rgba(9,12,20,0.98) 100%)`,
              boxShadow: `0 10px 28px -10px ${bossAura}55`,
            }}
          >
            <div
              aria-hidden="true"
              className="af-boss-banner-aura pointer-events-none absolute -right-6 -top-8 w-44 h-44 rounded-full blur-2xl"
              style={{ background: `${bossAura}38` }}
            />
            <div className="relative z-10 flex items-center gap-3 min-w-0">
              <div
                className="af-float-soft shrink-0 rounded-full p-0.5 border-2"
                style={{
                  borderColor: bossAura,
                  boxShadow: `0 0 14px ${bossAura}66`,
                }}
              >
                <CharacterAvatar
                  charId={nextBoss.id}
                  level={Math.max(1, nextCh.minLevel)}
                  size="sm"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="af-badge-pulse px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider text-slate-950"
                    style={{ backgroundColor: bossAura }}
                  >
                    Jefe Disponible
                  </span>
                  <span className="text-[10.5px] font-bold text-slate-300 truncate">
                    Saga {targetSaga} · {nextCh.saga}
                  </span>
                </div>
                <div className="text-sm font-black text-white truncate mt-0.5">
                  Cap. {nextCh.number}: {nextCh.title}
                </div>
                <div className="text-[11px] font-semibold text-slate-300 truncate">
                  Rival: <strong className="text-white">{nextBoss.name}</strong> · +{nextCh.xpReward} XP
                </div>
              </div>
            </div>
            <ChevronRight
              className="relative z-10 w-5 h-5 shrink-0"
              style={{ color: bossAura }}
            />
          </button>
        );
      })()}

      {/* 10 Sagas Selector */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {Array.from({ length: 10 }, (_, idx) => {
          const sagaNum = idx + 1;
          const slice = STORY_CHAPTERS.slice(idx * 10, idx * 10 + 10);
          const doneInSaga = slice.filter((c) =>
            story.completedChapters.includes(c.id)
          ).length;
          const active = selectedSaga === sagaNum;
          return (
            <button
              key={sagaNum}
              type="button"
              data-active={active ? 'true' : 'false'}
              onClick={() => setSelectedSaga(sagaNum)}
              className="af-tab-btn min-h-[40px] px-3.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 tabular-nums"
            >
              <span>Saga {sagaNum} ({doneInSaga}/10)</span>
            </button>
          );
        })}
      </div>

      {/* Chapters inside selected Saga */}
      <section className="flex flex-col gap-3 af-stagger-grid">
        {visibleChapters.map((ch) => {
          const globalIdx = ch.number - 1;
          const boss = getCharacterById(ch.bossCharId);
          const completed = story.completedChapters.includes(ch.id);
          const prevCompleted =
            globalIdx === 0 ||
            story.completedChapters.includes(STORY_CHAPTERS[globalIdx - 1].id);
          const levelMet = lv.level >= ch.minLevel;
          const canPlayNew =
            !completed &&
            prevCompleted &&
            levelMet &&
            dailyStatus.canCompleteNewChapter;

          return (
            <div
              key={ch.id}
              className={`af-card rounded-2xl border p-4 transition-colors ${
                completed
                  ? 'af-card-interactive !border-[#22C55E]/45'
                  : canPlayNew
                  ? 'af-card-interactive af-shonen-shimmer !border-[#FACC15]/75 shadow-[0_0_20px_rgba(250,204,21,0.12)]'
                  : 'opacity-75'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <CharacterAvatar charId={boss.id} size="md" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#FCA5A5] truncate">
                      Cap. {ch.number} / 100 · {ch.saga}
                    </div>
                    <h3 className="text-base font-black text-[#F1F5F9] truncate">
                      {ch.title}
                    </h3>
                    <p className="text-xs text-[#8A92A2] mt-0.5">
                      {ch.subtitle}
                    </p>
                    <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] font-bold tabular-nums">
                      <span className="text-[#FACC15]">
                        ⚡ +{Math.round(ch.xpReward * diffCfg.rewardMult)} XP diarios
                      </span>
                      <span className="text-[#8A92A2]">
                        Jefe: {boss.name} (HP {scaleChapterForDifficulty(ch, difficulty).bossHp})
                      </span>
                      <span
                        className={
                          levelMet ? 'text-[#22C55E]' : 'text-[#EF4444]'
                        }
                      >
                        {levelMet
                          ? `Nv.${ch.minLevel}+ listo`
                          : `Requiere Nv.${ch.minLevel}`}
                      </span>
                    </div>
                  </div>
                </div>

                {completed && (
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <Trophy className="w-5 h-5 text-[#22C55E]" />
                    {storyMedals[ch.id] && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md border text-[9.5px] font-black whitespace-nowrap ${
                          storyMedals[ch.id] === 'nightmare'
                            ? 'bg-red-500/20 border-red-400/50 text-red-200'
                            : storyMedals[ch.id] === 'hard'
                            ? 'bg-orange-500/20 border-orange-400/50 text-orange-200'
                            : 'bg-sky-500/20 border-sky-400/50 text-sky-200'
                        }`}
                      >
                        {STORY_DIFFICULTY_CONFIG[storyMedals[ch.id]].badge}
                      </span>
                    )}
                  </div>
                )}
                {!completed && !canPlayNew && (
                  <Lock className="w-5 h-5 text-[#8A92A2] shrink-0" />
                )}
              </div>

              <div className="mt-3.5 pt-3 border-t border-[#1B1E26]/70 flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  disabled={!completed && !canPlayNew}
                  onClick={() => openChapter(ch)}
                  className={`min-h-[44px] flex-1 px-4 rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 ${
                    completed
                      ? 'bg-[#101218] border border-[#22C55E]/40 text-[#F1F5F9]'
                      : canPlayNew
                      ? 'af-crimson-btn text-white'
                      : 'bg-[#101218] text-[#8A92A2] cursor-not-allowed'
                  }`}
                >
                  {completed ? (
                    <>
                      <Sparkles className="w-4 h-4 text-[#22C55E]" />
                      Rejugar Capítulo
                    </>
                  ) : !prevCompleted ? (
                    <>
                      <Lock className="w-4 h-4" />
                      Completa el Cap. {ch.number - 1} primero
                    </>
                  ) : !levelMet ? (
                    <>
                      <Lock className="w-4 h-4" />
                      Sube a Nivel {ch.minLevel} entrenando
                    </>
                  ) : !dailyStatus.canCompleteNewChapter ? (
                    <>
                      <CalendarClock className="w-4 h-4" />
                      Disponible en {formatDailyCountdown(dailyStatus.remainingMs)}
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      Jugar Capítulo Diario (+{Math.round(ch.xpReward * diffCfg.rewardMult)} XP)
                    </>
                  )}
                </button>

                {(completed || prevCompleted) && (
                  <button
                    type="button"
                    onClick={() =>
                      onStartMissionWorkout(ch, activeRoutine?.id)
                    }
                    title={
                      activeRoutine
                        ? `Entrenar tu rutina: ${activeRoutine.name}`
                        : ch.missionName
                    }
                    className="min-h-[44px] px-4 rounded-xl bg-[#180B0E] border border-[#E62129]/45 hover:border-[#E62129] text-xs font-bold text-[#FCA5A5] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Dumbbell className="w-4 h-4" />
                    Misión Gym
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </section>
        </>
      )}
    </div>
  );
}
