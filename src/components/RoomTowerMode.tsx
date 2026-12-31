import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  BookOpen,
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Flame,
  HeartPulse,
  Lock,
  LogOut,
  PackageOpen,
  Play,
  RotateCcw,
  Shield,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  RoomTowerCombatHud,
  type CombatHudSnapshot,
} from './roomTower/RoomTowerCombatHud';
import { getWeeklyChallengeModifier } from '../utils/appEnhancements';
import {
  combineBloodPactEffects,
  consumeDailyExpressTicket,
  getCurrentWeeklyTowerModifier,
  getExpressFloorOptions,
  getRemainingDailyExpressTickets,
  loadBuildMuseum,
  loadSelectedBloodPacts,
  loadTowerWeeklyRecord,
  type MuseumBuildRunEntry,
  recordTowerWeeklyRun,
  saveBuildMuseumEntry,
  saveSelectedBloodPacts,
} from '../utils/arenaExtras';
import { SalasMuseumAndPactsModal } from './SalasMuseumAndPactsModal';
import {
  BATTLE_PASS_TOKEN_ICON,
  BATTLE_PASS_TOKEN_NAME,
} from '../data/battlePassCatalog';
import {
  RoomWeatherOverlay,
  rollRoomWeather,
  type RoomWeatherKind,
} from './roomTower/RoomWeatherOverlay';
import {
  MilestoneUpgradeModal,
  StarterLoadoutModal,
  type MilestoneRewardStep,
} from './roomTower/RoomTowerRewardModals';
import {
  angleDiffRad,
  circleRectResolve,
  computeEnemyUnstuckSteering,
  distPointToRaySegment,
  doesBlockProjectiles,
  findBestConeTarget,
  isSolidObstacle,
  pointInRect,
  pushCappedFloat,
  pushCappedParticle,
  pushCappedProjectile,
  rayClipToSolidObstacles,
  resetPooledDomRegistry,
  resolveSafeArenaPoint,
} from '../utils/roomTowerCombat';
import {
  ARENA_H,
  ARENA_W,
  BOSS_MIN_ACTION_CD,
  ENEMY_MAX_DASH_SPEED,
  ENEMY_MAX_PROJ_SPEED,
  ENEMY_MAX_WALK_SPEED,
  ENEMY_MIN_ACTION_CD,
  HARD_MIN_SHOT_COOLDOWN,
  MAX_BERRIES_ON_SCREEN,
  MAX_ENEMY_PROJECTILES_ON_SCREEN,
  MAX_FLOATS_ON_SCREEN,
  MAX_PROJECTILES_PER_BURST,
  MAX_ROOM_ENEMIES,
  MILESTONE_10_CHEST_OPTIONS,
  PET_RARITY_LABELS,
  PET_ROLE_LABELS,
  PLAYER_MAX_DAMAGE_CAP,
  PLAYER_RADIUS,
  RISK_PACT_MAP,
  RISK_PACT_OPTIONS,
  SKILL_SLOT_LABELS,
  WALL_PAD,
  WALL_TOP,
  buildQuickRunMissions,
  buildRoomPathPair,
  createInitialPlayerRunState,
  getRoomSpotModifier,
  getWaveBracketModifier,
  rollRoomFlashChallenge,
  toEnemySnapshots,
  type ArenaHazardTelegraph,
  type EnemyBehavior,
  type FloatingText,
  type Milestone10ChestOption,
  type PetRuntimeState,
  type PlayerRunState,
  type RiskPactId,
  type RoomBeamEffect,
  type RoomBerry,
  type RoomCloneSummon,
  type RoomEnemy,
  type RoomFlashChallenge,
  type RoomParticle,
  type RoomPathOption,
  type RoomProjectile,
  type RoomTechAura,
  type RoomTechImpact,
  type RunQuickMission,
  type SpotRoomModifierDef,
  type TowerScreenState,
} from '../utils/roomTowerTypes';
import {
  createSeededRng,
  getAlmostReadyHint,
  getDailySeedInfo,
  loadCollectionMeta,
  pickShortCombatQuote,
  PRESET_SLOT_META,
  recordDailySeedProgress,
  RUN_SEALS_CATALOG,
  saveBuildPreset,
  toggleCombatQuotesMuted,
  unlockRunSeals,
  type BuildPresetSlot,
  type PresetSlotKey,
  type RunCollectionMeta,
  type RunSealDef,
} from '../utils/runCollectionStore';
import { BODEGA_CHEST_META } from '../data/bodegaCatalog';
import {
  ANIME_ACCESSORIES,
  computeAccessoryLoadoutSummary,
  formatAccessoryStatChips,
  getAccessoryById,
  getEquippedAccessoriesList,
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { getPhaseVisualProfile } from '../data/characterImages';
import { CHARACTERS } from '../data/characters';
import {
  getCharacterPhaseMoveset,
  rollTechniqueSwapCandidate,
  type RunAttackLoadout,
  type RunAttackSlot,
  type RunTechniqueCandidate,
} from '../data/movesets';
import {
  resolveRoomTowerTechnique,
  rollRoomTowerTechniques,
  type RoomTowerTechniqueDef,
} from '../data/roomTowerTechniques';
import {
  getEquippedPet,
  getFavoritePetIds,
  getOwnedPetIds,
  getPetDuplicateCount,
  getPetMasteryBonus,
  getPetTacticalRole,
  getPetUniqueSignature,
  MINI_PETS_CATALOG,
  PET_TACTICAL_ROLE_META,
  PET_WAVE_2_IDS,
  toEnemyPetRole,
  type MiniPetDef,
  type PetElementEffect,
  type PetFranchise,
  type PetPackId,
  type PetTacticalRole,
} from '../data/petsCatalog';
import {
  BOOST_SYNERGIES,
  getActiveBoostSynergies,
  getSynergiesUnlockedBy,
  getSynergyLinksForUpgrade,
  RUN_CAPS,
  RUN_UPGRADES_CATALOG,
  rollRunUpgradeChoices,
  rollTemporaryRunBuffChoices,
  UPGRADE_CATEGORY_LABELS,
  UPGRADE_RARITY_LABELS,
  type ActiveTemporaryRunBuff,
  type PlayerRunUpgradeStats,
  type RunUpgradeCategory,
  type RunUpgradeDef,
  type TemporaryRunBuffDef,
  type TemporaryRunBuffKind,
} from '../data/roomUpgrades';
import {
  buildWaveObstacles,
  computeWaveEnemyStats,
  evaluateDynamicObstacleBounds,
  getChibiVisualProfile,
  getEnemySignatureAttack,
  getTowerBiomeTheme,
  getWaveEncounterIdentity,
  resolvePlayerProjectileVisual,
  type ArenaObstacle,
  type ChibiVisualProfile,
  type EnemySignatureAttack,
  type EnemyTelegraphPattern,
  type ProjectileVisualStyle,
  type RoomSkillSlot,
  type WaveEncounterIdentity,
} from '../data/roomVisualCatalog';
import {
  ANIME_SAGAS,
  getSagaById,
  SAGA_CHECKPOINTS,
  TOTAL_WAVES_PER_SAGA,
} from '../data/sagasCatalog';
import {
  getNextEvolutionUnlockWave,
  getSteppedPhaseCapForWave,
  getTowerAscentFloorInfo,
  rollTowerBlessingChoices,
  TOWER_BLESSINGS_CATALOG,
  TOWER_CHECKPOINTS,
  type TowerBlessingDef,
  type TowerFloorModifier,
} from '../data/towerAscentCatalog';
import type {
  SyncBerryInput,
  SyncFlankThreatInput,
  SyncTerrainContactInput,
} from '../three/arenaScene3D';
import type {
  AccessorySlot,
  AnimeAccessoryDef,
  BodegaChestItem,
  BossMilestoneDropResult,
  ChestRewardSummary,
  NewContentIndicators,
  UserProfile,
} from '../types/animefit';
import {
  computeCrossSagaCarryover,
  computeEffectiveWarriorStatsSummary,
  computePlayerCombatScaling,
  computeTowerCrossSagaCarryover,
  formatFuryCountdown,
  getActiveCharacterStage,
  getLevelInfo,
  getNextBossWaveAfter,
  getNormalizedSagaProgress,
  getNormalizedTowerProgress,
  isTowerBossWave,
  isTowerRespiteWave,
  playRoomTowerSound,
  stopAllCombatAudio,
  triggerCombatHaptic,
  unlockPvpAudio,
  type AccessoryTransactionResult,
} from '../utils/animefit';
import { getStreakImpactVisual } from '../data/streakRewards';
import { loadDailyMissionsState } from '../utils/dailyMissions';
import { useHudPreferences } from '../utils/hudPreferences';
import {
  getTodayTrainingSessionBonus,
  type TodayTrainingSessionBonus,
} from '../utils/trainingDailyBonus';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { ChestRewardCard } from './ChestRewardCard';
import { ChibiPortrait3D } from './ChibiPortrait3D';
import { HudSettingsButton } from './HudSettingsControl';
import { PetAvatar } from './PetAvatar';
import {
  PetPackOpenerSection,
  type PetPackOpenResult,
} from './PetPackOpenerSection';
import {
  ChibiArenaStage,
  type ArenaDomRegistry,
  type ArenaFighterSnapshot,
} from './ChibiArenaStage';

export interface RoomClearRewardResult {
  totalSecondaryEarned: number;
  baseSecondary: number;
  firstBossBonus: number;
  isBossRoom: boolean;
  isFirstBossMilestone: boolean;
  isNewBestFloor: boolean;
  nextBestFloor: number;
  nextBossMilestones: number[];
  sagaId?: string;
  sagaBestWave?: number;
  unlockedCheckpoints?: number[];
  newlyUnlockedCheckpoint?: number | null;
  sagaCompletedNow?: boolean;
  unlockedNextSagaId?: string | null;
  unlockedNextSagaTitle?: string | null;
  milestoneChest?: ChestRewardSummary | null;
  bodegaMilestoneChest?: BodegaChestItem | null;
  bossMilestoneDrop?: BossMilestoneDropResult | null;
  zeniEarned?: number;
}

export interface RunMissionRewardPayload {
  missionId: string;
  title: string;
  coins: number;
  secondary: number;
  xp: number;
}

export interface RunAwardedChestResult {
  summary?: ChestRewardSummary | null;
  bodegaChest?: BodegaChestItem | null;
}

export interface TowerFloorClearResult extends RoomClearRewardResult {
  xpEarned?: number;
  coinsEarned?: number;
  towerCompletedNow?: boolean;
  blockCompletedNow?: boolean;
}

interface RoomTowerModeProps {
  mode?: 'salas' | 'torre';
  user: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRoomCleared: (
    clearedRoom: number,
    sagaId?: string,
    rewardMult?: number,
    clearedOnTime?: boolean
  ) => RoomClearRewardResult | TowerFloorClearResult;
  onAwardRunChest?: (
    clearedRooms: number,
    sagaId: string,
    reason: 'end' | 'exit'
  ) => RunAwardedChestResult | ChestRewardSummary | null;
  onOpenBodega?: () => void;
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
  onDiscoverRoomCodex?: (upgradeIds: string[], synergyIds: string[]) => void;
  onAwardRunMissionReward?: (reward: RunMissionRewardPayload) => void;
  onConsumeSalasWorkoutBoost?: () => boolean;
  onSwitchCharacter?: (charId: string) => void;
}

function rollSalasUpgradeChoices(
  playerState: PlayerRunUpgradeStats,
  count = 3,
  rarityBoost = false
): RunUpgradeDef[] {
  return rollRunUpgradeChoices(playerState, count, { synergyFocus: rarityBoost });
}

export function RoomTowerMode({
  mode = 'salas',
  user,
  soundEnabled,
  onToggleSound,
  onRoomCleared,
  onAwardRunChest,
  onOpenBodega,
  onAcknowledgeNewContent,
  onBuyAccessory,
  onEquipAccessory,
  onEquipBestAccessories,
  onOpenAccessorySupplyBox,
  onBuyPet,
  onEquipPet,
  onToggleFavoritePet,
  onOpenPetPack,
  onDiscoverRoomCodex,
  onAwardRunMissionReward,
  onConsumeSalasWorkoutBoost,
  onSwitchCharacter,
}: RoomTowerModeProps) {
  const isTorre = mode === 'torre';
  const { prefs: hudPrefs } = useHudPreferences();
  const hudPrefsRef = useRef(hudPrefs);
  hudPrefsRef.current = hudPrefs;
  const [screen, setScreen] = useState<TowerScreenState>('LOBBY');
  const [pauseSubView, setPauseSubView] = useState<'menu' | 'synergies'>('menu');
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [lobbyDrawer, setLobbyDrawer] = useState<
    'none' | 'technique' | 'pets' | 'accessories' | 'checkpoints' | 'missions'
  >('none');
  const [codexOpen, setCodexOpen] = useState(false);
  const [codexTab, setCodexTab] = useState<'synergies' | 'boosts'>('synergies');
  const [codexCatFilter, setCodexCatFilter] = useState<'all' | RunUpgradeCategory>('all');
  const [petFranchiseFilter, setPetFranchiseFilter] = useState<'Todas' | PetFranchise>('Todas');
  const [petRoleFilter, setPetRoleFilter] = useState<'Todas' | PetTacticalRole>('Todas');
  const [petFavOnly, setPetFavOnly] = useState(false);
  const [petNewOnly, setPetNewOnly] = useState(false);
  const [petShowPacks, setPetShowPacks] = useState(false);
  const [selectedSagaId, setSelectedSagaId] = useState<string>('saga_01_konoha');
  const [selectedRiskPact, setSelectedRiskPact] = useState<RiskPactId>('normal');
  const [pathChoices, setPathChoices] = useState<RoomPathOption[]>([]);
  const [collectionMeta, setCollectionMeta] = useState<RunCollectionMeta>(() =>
    loadCollectionMeta(user.username)
  );
  const [sealsModalOpen, setSealsModalOpen] = useState(false);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [milestone10Choices, setMilestone10Choices] = useState<Milestone10ChestOption[]>([]);
  const [runBannerQuote, setRunBannerQuote] = useState('');
  const [newlyUnlockedSeals, setNewlyUnlockedSeals] = useState<RunSealDef[]>([]);
  const dailySeedInfo = useMemo(() => getDailySeedInfo(), []);
  const onSwitchCharacterRef = useRef(onSwitchCharacter);
  onSwitchCharacterRef.current = onSwitchCharacter;
  const combatQuotesMutedRef = useRef(collectionMeta.combatQuotesMuted);
  combatQuotesMutedRef.current = collectionMeta.combatQuotesMuted;
  useEffect(() => {
    setCollectionMeta(loadCollectionMeta(user.username));
  }, [user.username]);
  const [finisherFlashKey, setFinisherFlashKey] = useState(0);
  const [finisherOverlay, setFinisherOverlay] = useState<{
    active: boolean;
    isBoss: boolean;
    label: string;
  }>({ active: false, isBoss: false, label: '' });
  const [runMissions, setRunMissions] = useState<RunQuickMission[]>(() =>
    buildQuickRunMissions(1)
  );

  const [selectedSkillSlot, setSelectedSkillSlot] = useState<RoomSkillSlot>(() => {
    if (typeof window === 'undefined') return 'special';
    try {
      const saved = window.localStorage.getItem(
        `animefit_room_skill_${user.username}`
      );
      if (saved === 'physical' || saved === 'special' || saved === 'ultimate') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'special';
  });

  const handleChangeSkillSlot = (slot: RoomSkillSlot) => {
    setSelectedSkillSlot(slot);
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(`animefit_room_skill_${user.username}`, slot);
      }
    } catch {
      // ignore storage errors
    }
  };

  const lv = getLevelInfo(user.xp);
  const profileStage = getActiveCharacterStage(user);
  const warrior = profileStage.char;
  const [runStageIndex, setRunStageIndex] = useState<number>(0);

  useEffect(() => {
    setRunStageIndex(0);
  }, [selectedSagaId]);

  const activeStage = useMemo(() => {
    const maxStageIdx = Math.max(0, warrior.stages.length - 1);
    if (screen === 'LOBBY') {
      const lobbySt = warrior.stages[0];
      return {
        ...profileStage,
        stageIndex: 0,
        stageName: lobbySt.phase,
        stageLevel: lobbySt.levelReq,
        effectiveLevel: Math.max(1, lobbySt.levelReq),
        nextStage: warrior.stages[1] || null,
      };
    }
    const clampedIdx = Math.max(0, Math.min(maxStageIdx, runStageIndex));
    const stObj = warrior.stages[clampedIdx] || warrior.stages[0];
    return {
      ...profileStage,
      stageIndex: clampedIdx,
      stageName: stObj.phase,
      stageLevel: stObj.levelReq,
      effectiveLevel: Math.max(profileStage.effectiveLevel, stObj.levelReq),
      nextStage: warrior.stages[clampedIdx + 1] || null,
    };
  }, [profileStage, runStageIndex, screen, warrior.stages]);

  const warriorMoveset = getCharacterPhaseMoveset(
    warrior.id,
    activeStage.effectiveLevel,
    activeStage.stageName
  );
  const playerProjVisual = useMemo(
    () =>
      resolvePlayerProjectileVisual(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel,
        selectedSkillSlot,
        warriorMoveset,
        activeStage.stageIndex
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.stageIndex,
      activeStage.effectiveLevel,
      selectedSkillSlot,
      warriorMoveset,
    ]
  );
  const playerPhaseVisual = useMemo(
    () =>
      getPhaseVisualProfile(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel
      ),
    [warrior.id, activeStage.stageName, activeStage.effectiveLevel]
  );
  const playerChibiProfile = useMemo(
    () =>
      getChibiVisualProfile(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel,
        playerPhaseVisual.auraColor || warriorMoveset.accentColor || warrior.auraColor
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.effectiveLevel,
      playerPhaseVisual.auraColor,
      warriorMoveset.accentColor,
      warrior.auraColor,
    ]
  );

  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(user.equippedAccessories),
    [user.equippedAccessories]
  );
  const accessoryLoadoutSummary = useMemo(
    () => computeAccessoryLoadoutSummary(user.equippedAccessories, user),
    [user]
  );
  const ownedPetIds = useMemo(() => getOwnedPetIds(user), [user]);
  const favoritePetIds = useMemo(() => getFavoritePetIds(user), [user]);
  const favoritePetSet = useMemo(() => new Set(favoritePetIds), [favoritePetIds]);
  const equippedPet = useMemo(() => getEquippedPet(user), [user]);
  const equippedPetMastery = useMemo(
    () =>
      getPetMasteryBonus(
        getPetDuplicateCount(user, equippedPet?.id)
      ),
    [user, equippedPet?.id]
  );

  const activeCheckpointsList = isTorre ? TOWER_CHECKPOINTS : SAGA_CHECKPOINTS;
  const sagaProgressMap = useMemo(
    () => (isTorre ? getNormalizedTowerProgress(user) : getNormalizedSagaProgress(user)),
    [isTorre, user]
  );
  const roomSagaProgressForCarry = useMemo(
    () => getNormalizedSagaProgress(user),
    [user]
  );
  const selectedSaga = useMemo(() => getSagaById(selectedSagaId), [selectedSagaId]);
  const selectedSagaEntry = sagaProgressMap[selectedSaga.id] || {
    unlocked: selectedSaga.order === 1,
    bestWave: 0,
    completed: false,
    checkpoints: [],
    bossMilestones: [],
  };

  const bestFloor = isTorre
    ? Math.max(
        0,
        Math.floor(Number(user.towerBestFloor || user.survivalBestWave || 0))
      )
    : Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const secondaryBalance = Math.max(
    0,
    Math.floor(Number(user.secondaryCoins || 0))
  );
  const primaryCoinsBalance = Math.max(0, Math.floor(Number(user.coins || 0)));

  const [hudState, setHudState] = useState<CombatHudSnapshot>({
    sagaId: 'saga_01_konoha',
    room: 1,
    hp: 200,
    maxHp: 200,
    shield: 0,
    dashReadyPct: 100,
    dashCdLeft: 0,
    justDodgeReady: true,
    justDodgeReadyPct: 100,
    justDodgeCdLeft: 0,
    justDodgeEmpowered: false,
    justDodgeReadyAlert: false,
    ultimateCharge: 0,
    ultimateName: warriorMoveset.ultimate.name,
    ultimateEffect: warriorMoveset.ultimate.effect,
    basicName: warriorMoveset.physical.name,
    isChargingKi: false,
    specialCharge: 0,
    specialName: warriorMoveset.special.name,
    isJustDodging: false,
    petBoostLabel: equippedPet ? `🐾 ${equippedPet.name}` : '',
    petReady: true,
    petCdLeft: 0,
    terrainComboKind: null as 'water' | 'wind' | 'ice' | null,
    orbCharges: 0,
    orbName: '',
    orbIcon: '💠',
    portalOpen: false,
    bossName: '' as string,
    bossStage: '' as string,
    bossMove: '' as string,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase2: false,
    enemiesLeft: 0,
    enemiesTotal: 0,
    runSecondaryEarned: 0,
    activeSynergyIds: [] as string[],
    activeBlessingIds: [] as string[],
    pauseReason: 'manual' as 'manual' | 'blur',
    bannerText: '',
    stageIndex: 0,
    stageName: warrior.stages[0]?.phase || 'Base',
    nextStageName: warrior.stages[1]?.phase || '',
    evolutionKi: 0,
    evolutionReady: false,
    isTransforming: false,
    transformLabel: '',
    evolutionMastery: 0,
    towerTimeLeft: 0,
    towerTimeLimit: 0,
    towerTimedExpired: false,
    towerModNotice: null as {
      floorTag: string;
      label: string;
      shortRule: string;
      color: string;
    } | null,
    obstacleNotice: null as {
      id: string;
      icon: string;
      label: string;
      desc: string;
      color: string;
    } | null,
    playerTerrainStatus: {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    },
    activeTempBuffs: [] as Array<{
      id: string;
      icon: string;
      title: string;
      remainingSec: number;
      remainingRooms: number;
      accent: string;
    }>,
    expiredBuffTitle: null as string | null,
    encounterTag: '' as string,
    encounterIcon: '' as string,
    encounterAccent: '#38BDF8',
    specialThreshold: 35,
    dailyTrainingBadge: null as string | null,
    spotModifier: null as { label: string; shortRule: string; color: string } | null,
    comboHits: 0,
    comboMult: 1 as 1 | 2 | 3 | 5,
    awakeningReady: false,
    awakeningActive: false,
    awakeningTimeLeft: 0,
    almostPerfectStreak: 0,
    weatherKind: 'clear' as RoomWeatherKind,
    isDailySeedRun: false,
    goldenChestTimeLeft: 0,
    flashChallenge: null as RoomFlashChallenge | null,
  });
  const [clashOverlay, setClashOverlay] = useState<{
    playerPower: number;
    timeLeft: number;
    maxDuration: number;
    playerMoveName: string;
    bossMoveName: string;
    color: string;
  } | null>(null);
  const [upgradeChoices, setUpgradeChoices] = useState<RunUpgradeDef[]>([]);
  const [upgradeIsTowerBlessing, setUpgradeIsTowerBlessing] = useState(false);
  const [checkpointBoostChoices, setCheckpointBoostChoices] = useState<RunUpgradeDef[]>([]);
  const [starterStep, setStarterStep] = useState<RunAttackSlot>('physical');
  const [starterStepOptions, setStarterStepOptions] = useState<RoomTowerTechniqueDef[]>([]);
  const [starterPickedSlots, setStarterPickedSlots] = useState<
    Partial<Record<RunAttackSlot, RoomTowerTechniqueDef>>
  >({});
  const [milestoneStep, setMilestoneStep] = useState<MilestoneRewardStep>('blessing');
  const [milestoneIs5Step, setMilestoneIs5Step] = useState(false);
  const [milestoneTempChoices, setMilestoneTempChoices] = useState<TemporaryRunBuffDef[]>([]);
  const [milestoneSwapOffer, setMilestoneSwapOffer] = useState<{
    slot: RunAttackSlot;
    current: RunTechniqueCandidate;
    candidate: RunTechniqueCandidate;
  } | null>(null);
  const [lastClearSummary, setLastClearSummary] =
    useState<TowerFloorClearResult | null>(null);
  const [runReport, setRunReport] = useState({
    sagaId: 'saga_01_konoha',
    startWave: 1,
    reachedRoom: 1,
    clearedRooms: 0,
    enemiesDefeated: 0,
    secondaryEarned: 0,
    zeniEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    isNewPersonalRecord: false,
    previousBest: 0,
    activeBlessingIds: [] as string[],
    totalDamageDealt: 0,
    critHits: 0,
    finishersCount: 0,
    berriesCollected: 0,
    peakSingleHit: 0,
    maxComboHits: 0,
    maxComboMult: 1 as 1 | 2 | 3 | 5,
    bestJustDodgeHpPct: 100,
    goldenChestCaught: 0,
    almostPerfectStreak: 0,
    isDailySeedRun: false,
  });
  const [runChest, setRunChest] = useState<ChestRewardSummary | null>(null);
  const [bodegaRunChest, setBodegaRunChest] = useState<BodegaChestItem | null>(null);
  const [exitChestSummary, setExitChestSummary] =
    useState<ChestRewardSummary | null>(null);
  const [bodegaExitChest, setBodegaExitChest] =
    useState<BodegaChestItem | null>(null);
  const [milestoneChestModal, setMilestoneChestModal] = useState<{
    chest: ChestRewardSummary;
    resumeTo: 'UPGRADE_PICK' | 'NEXT_ROOM';
  } | null>(null);
  const [bodegaMilestoneModal, setBodegaMilestoneModal] = useState<{
    chest: BodegaChestItem;
    resumeTo: 'UPGRADE_PICK' | 'NEXT_ROOM';
  } | null>(null);
  const [victoryMilestoneChest, setVictoryMilestoneChest] =
    useState<ChestRewardSummary | null>(null);
  const [bodegaVictoryMilestoneChest, setBodegaVictoryMilestoneChest] =
    useState<BodegaChestItem | null>(null);
  const [runBossDrops, setRunBossDrops] = useState<BossMilestoneDropResult[]>([]);
  const [milestoneFlashKey, setMilestoneFlashKey] = useState(0);
  const [selectedBloodPacts, setSelectedBloodPacts] = useState<string[]>(() =>
    loadSelectedBloodPacts(user.username, mode)
  );
  const [museumEntries, setMuseumEntries] = useState<MuseumBuildRunEntry[]>(() =>
    loadBuildMuseum(user.username)
  );
  const [weeklyTowerRecord, setWeeklyTowerRecord] = useState(() =>
    loadTowerWeeklyRecord(user.username)
  );
  const [expressRefreshKey, setExpressRefreshKey] = useState(0);
  const [extrasModalOpen, setExtrasModalOpen] = useState(false);
  const [extrasModalTab, setExtrasModalTab] = useState<'pacts' | 'museum'>('pacts');
  const recordedMuseumRunRef = useRef<string | null>(null);
  const weeklyTowerInfo = useMemo(() => getCurrentWeeklyTowerModifier(), []);
  const activeBloodEffects = useMemo(
    () => combineBloodPactEffects(selectedBloodPacts),
    [selectedBloodPacts]
  );
  const expressTicketsLeft = useMemo(() => {
    void expressRefreshKey;
    return getRemainingDailyExpressTickets(user);
  }, [user, expressRefreshKey]);
  const expressFloorOptions = useMemo(
    () => (isTorre ? getExpressFloorOptions(bestFloor) : []),
    [isTorre, bestFloor]
  );
  useEffect(() => {
    setSelectedBloodPacts(loadSelectedBloodPacts(user.username, mode));
    setMuseumEntries(loadBuildMuseum(user.username));
    setWeeklyTowerRecord(loadTowerWeeklyRecord(user.username));
  }, [user.username, mode]);
  const handleToggleBloodPact = useCallback(
    (pactId: string) => {
      setSelectedBloodPacts((prev) => {
        const next = prev.includes(pactId)
          ? prev.filter((id) => id !== pactId)
          : prev.length < 2
          ? [...prev, pactId]
          : prev;
        saveSelectedBloodPacts(user.username, mode, next);
        return next;
      });
    },
    [user.username, mode]
  );
  useEffect(() => {
    if (screen === 'LOBBY') {
      recordedMuseumRunRef.current = null;
      return;
    }
    if ((screen !== 'SAGA_VICTORY' && screen !== 'GAME_OVER') || !runReport) return;
    const dedupKey = `${screen}:${runReport.sagaId}:${runReport.reachedRoom}:${runReport.totalDamageDealt}`;
    if (recordedMuseumRunRef.current === dedupKey) return;
    recordedMuseumRunRef.current = dedupKey;
    const nextMuseum = saveBuildMuseumEntry(user.username, {
      mode,
      reachedFloor: runReport.reachedRoom,
      sagaTitle: getSagaById(runReport.sagaId).shortTitle,
      charId: profileStage.char.id,
      charName: profileStage.char.name,
      pactLabels: activeBloodEffects.active.map((p) => `${p.icon} ${p.label}`),
      blessingsCount: runReport.activeBlessingIds.length,
      totalDamage: runReport.totalDamageDealt,
      enemiesDefeated: runReport.enemiesDefeated,
      victory: screen === 'SAGA_VICTORY',
      weeklyModifierName: isTorre ? weeklyTowerInfo.modifier.name : undefined,
    });
    setMuseumEntries(nextMuseum);
    if (isTorre) {
      setWeeklyTowerRecord(recordTowerWeeklyRun(user.username, runReport.reachedRoom));
    }
  }, [
    screen,
    runReport,
    user.username,
    mode,
    profileStage.char.id,
    profileStage.char.name,
    activeBloodEffects.active,
    isTorre,
    weeklyTowerInfo.modifier.name,
  ]);
  const [lobbyNowTick, setLobbyNowTick] = useState(() => Date.now());
  useEffect(() => {
    if (screen !== 'LOBBY') return;
    const t = window.setInterval(() => setLobbyNowTick(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [screen]);
  const lobbyCombatScaling = useMemo(
    () => computePlayerCombatScaling(user, lobbyNowTick),
    [user, lobbyNowTick]
  );
  const lobbyEffectiveStats = useMemo(
    () => computeEffectiveWarriorStatsSummary(user, lobbyNowTick),
    [user, lobbyNowTick]
  );
  const dailyTrainingBonusLobby = useMemo(
    () => getTodayTrainingSessionBonus(user, new Date(lobbyNowTick)),
    [user, lobbyNowTick]
  );
  const dailyMissionsSnapshot = useMemo(
    () => loadDailyMissionsState(user.username),
    [
      user.username,
      user.workoutsDone,
      user.roomBestFloor,
      user.secondaryCoins,
      screen,
    ]
  );
  const [activeWaveMeta, setActiveWaveMeta] = useState<{
    waveKey: number;
    enemies: ArenaFighterSnapshot[];
    obstacles: ArenaObstacle[];
    portalOpen: boolean;
    room: number;
    sagaId: string;
  }>({
    waveKey: 0,
    enemies: [],
    obstacles: [],
    portalOpen: false,
    room: 1,
    sagaId: 'saga_01_konoha',
  });

  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const domRegistryRef = useRef<ArenaDomRegistry>({
    stageRoot: null,
    playerBarWrap: null,
    playerHpFill: null,
    hurtVignette: null,
    floatLayer: null,
    joystickWrap: null,
    joystickKnob: null,
    flankIndicators: [null, null],
    enemyBars: new Map(),
    syncThreeFrame: null,
    getDyingCount: null,
  });
  const runChestAwardedRef = useRef(false);
  const waveKeyCounterRef = useRef(0);
  const lastRenderedEnemyIdsRef = useRef('');
  const lastRenderedPortalOpenRef = useRef(false);
  const screenRef = useRef<TowerScreenState>('LOBBY');
  screenRef.current = screen;

  const nextEnemyIdRef = useRef(1);

  const playerRef = useRef<PlayerRunState>(createInitialPlayerRunState(200, 28));
  const playerHitRecoilRef = useRef<{ timer: number; fromAngle: number }>({
    timer: 0,
    fromAngle: 0,
  });

  const petStateRef = useRef<PetRuntimeState>({
    x: ARENA_W / 2 - 34,
    y: ARENA_H - 82,
    angle: Math.PI,
    cooldownTimer: 0.8,
    castFlashTimer: 0,
    shockwaveTimer: 0,
    shockwaveX: ARENA_W / 2,
    shockwaveY: ARENA_H - 82,
  });

  const roomStateRef = useRef({
    sagaId: 'saga_01_konoha',
    startWave: 1,
    room: 1,
    clearedRooms: 0,
    enemiesDefeated: 0,
    runSecondaryEarned: 0,
    runZeniEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    portalOpen: false,
    roomHandledClear: false,
    obstacles: [] as ArenaObstacle[],
    allObstacles: [] as ArenaObstacle[],
    terrainContacts: [] as SyncTerrainContactInput[],
    shockPads: [] as Array<{ id: string; charge: number; discharging: boolean }>,
    stairClimbProgress: 0,
    prevBestBeforeRun: 0,
    enemies: [] as RoomEnemy[],
    enemiesTotal: 0,
    projectiles: [] as RoomProjectile[],
    roomBeams: [] as RoomBeamEffect[],
    roomClones: [] as RoomCloneSummon[],
    roomTechAuras: [] as RoomTechAura[],
    roomTechImpacts: [] as RoomTechImpact[],
    pendingTechCast: null as {
      slot: 'special' | 'ultimate';
      tech: RoomTowerTechniqueDef;
      chargeRatio: number;
      dmg: number;
      isCrit: boolean;
      applyChill: number;
      aoeRadius: number;
      comboTags: string[];
    } | null,
    meteorStrikes: [] as ArenaHazardTelegraph[],
    meteorCooldown: 2.0,
    particles: [] as RoomParticle[],
    floats: [] as FloatingText[],
    bannerText: '',
    bannerTimer: 0,
    shakeTimer: 0,
    hitStopTimer: 0,
    animTime: 0,
    roomTookDamage: false,
    missions: buildQuickRunMissions(1) as RunQuickMission[],
    riskPact: 'normal' as RiskPactId,
    activeRoomPath: null as RoomPathOption | null,
    workoutBoostActive: false,
    finisherTimer: 0,
    finisherTriggered: false,
    finisherIsBoss: false,
    lastKillX: ARENA_W / 2,
    lastKillY: ARENA_H / 2,
    lastKillColor: '#FACC15',
    orbCharges: 0,
    orbActiveKind: null as AnimeAccessoryDef['orbActiveKind'] | null,
    orbActiveValue: 0,
    orbName: '',
    orbIcon: '💠',
    stageIndex: 0,
    evolutionKi: 0,
    evolutionReady: false,
    transformTimer: 0,
    transformDuration: 1.45,
    transformTargetStage: 0,
    transformSwapped: false,
    transformWaveTimer: 0,
    transformColor: '#FACC15',
    transformLabel: '',
    autoTransformDelay: 0,
    evolutionMastery: 0,
    towerModifier: null as TowerFloorModifier | null,
    towerModNotice: null as {
      floorTag: string;
      label: string;
      shortRule: string;
      color: string;
    } | null,
    towerModNoticeTimer: 0,
    towerTimeLeft: 0,
    towerTimeLimit: 0,
    towerTimedExpired: false,
    towerClearedOnTime: false,
    obstacleNotice: null as {
      id: string;
      icon: string;
      label: string;
      desc: string;
      color: string;
    } | null,
    obstacleNoticeTimer: 0,
    seenHazardKinds: new Set<string>(),
    slowMoTimer: 0,
    clash: {
      active: false,
      x: ARENA_W / 2,
      y: ARENA_H / 2,
      playerPower: 50,
      elapsed: 0,
      maxDuration: 3.8,
      lastTapTs: 0,
      drainRate: 18,
      tapGain: 12,
      bossId: -1,
      color: '#38BDF8',
      playerMoveName: 'Definitiva',
      bossMoveName: 'Impacto Jefe',
      playerDmg: 100,
      bossDmg: 24,
    },
    playerTerrainStatus: {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    },
    runLoadout: null as RunAttackLoadout | null,
    berries: [] as RoomBerry[],
    activeTempBuffs: [] as ActiveTemporaryRunBuff[],
    expiredBuffNotice: null as { id: string; title: string; timer: number } | null,
    encounterIdentity: null as WaveEncounterIdentity | null,
    ultCoverFloatCooldown: 0,
    obstacleRicochetCounts: {} as Record<string, number>,
    spotModifier: null as SpotRoomModifierDef | null,
    energizedPulseTimer: 0,
    dailyTrainingBonus: null as TodayTrainingSessionBonus | null,
    totalDamageDealt: 0,
    critHits: 0,
    finishersCount: 0,
    berriesCollected: 0,
    weatherKind: 'clear' as RoomWeatherKind,
    flashChallenge: null as RoomFlashChallenge | null,
    isDailySeedRun: false,
    dailyRng: null as (() => number) | null,
    goldenChestCaughtThisRun: 0,
    roomDirectHitsTaken: 0,
    roomMaxCombo: 0,
    roomStartElapsed: 0,
    awakeningSealUnlockedThisRun: false,
    lastMilestone10OfferedRoom: 0,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const basicHoldRef = useRef<{ active: boolean; pointerId: number | null }>({
    active: false,
    pointerId: null,
  });
  const joyRef = useRef<{
    active: boolean;
    source: 'stage' | null;
    pointerId: number | null;
    originX: number;
    originY: number;
    curX: number;
    curY: number;
    dx: number;
    dy: number;
  }>({
    active: false,
    source: null,
    pointerId: null,
    originX: 0,
    originY: 0,
    curX: 0,
    curY: 0,
    dx: 0,
    dy: 0,
  });

  const onRoomClearedRef = useRef(onRoomCleared);
  onRoomClearedRef.current = onRoomCleared;
  const onAwardRunChestRef = useRef(onAwardRunChest);
  onAwardRunChestRef.current = onAwardRunChest;
  const onDiscoverRoomCodexRef = useRef(onDiscoverRoomCodex);
  onDiscoverRoomCodexRef.current = onDiscoverRoomCodex;
  const onAwardRunMissionRewardRef = useRef(onAwardRunMissionReward);
  onAwardRunMissionRewardRef.current = onAwardRunMissionReward;
  const onConsumeSalasWorkoutBoostRef = useRef(onConsumeSalasWorkoutBoost);
  onConsumeSalasWorkoutBoostRef.current = onConsumeSalasWorkoutBoost;
  const userRef = useRef(user);
  userRef.current = user;
  const activeStageRef = useRef(activeStage);
  activeStageRef.current = activeStage;
  const warriorMovesetRef = useRef(warriorMoveset);
  warriorMovesetRef.current = warriorMoveset;
  const playerProjVisualRef = useRef(playerProjVisual);
  playerProjVisualRef.current = playerProjVisual;
  const playerChibiRef = useRef(playerChibiProfile);
  playerChibiRef.current = playerChibiProfile;
  const equippedRef = useRef<AnimeAccessoryDef[]>(equippedAccessories);
  equippedRef.current = equippedAccessories;
  const equippedPetRef = useRef<MiniPetDef | null>(equippedPet);
  equippedPetRef.current = equippedPet;
  const equippedPetMasteryRef = useRef(equippedPetMastery);
  equippedPetMasteryRef.current = equippedPetMastery;

  const advanceRunMission = useCallback(
    (missionId: RunQuickMission['id'], delta = 1) => {
      const rs = roomStateRef.current;
      let changed = false;
      rs.missions = rs.missions.map((m) => {
        if (m.id !== missionId || m.completed) return m;
        const nextProgress = Math.min(m.target, m.progress + delta);
        const nowDone = nextProgress >= m.target;
        changed = true;
        if (nowDone) {
          rs.runSecondaryEarned += m.secondary;
          rs.bannerText = `🎯 Misión: ${m.title} (+${m.coins} 🪙 · +${m.secondary} 🍇)`;
          rs.bannerTimer = 2.1;
          onAwardRunMissionRewardRef.current?.({
            missionId: m.id,
            title: m.title,
            coins: m.coins,
            secondary: m.secondary,
            xp: m.xp,
          });
          playRoomTowerSound('upgrade', {
            charId: activeStageRef.current.char.id,
            anime: activeStageRef.current.char.anime,
          });
        }
        return {
          ...m,
          progress: nextProgress,
          completed: nowDone,
        };
      });
      if (changed) {
        setRunMissions([...rs.missions]);
      }
    },
    []
  );

  const grantRunChestOnce = useCallback(
    (
      clearedRooms: number,
      sagaId: string,
      reason: 'end' | 'exit'
    ): RunAwardedChestResult | null => {
      if (runChestAwardedRef.current || clearedRooms <= 0 || !onAwardRunChestRef.current) {
        return null;
      }
      runChestAwardedRef.current = true;
      const raw = onAwardRunChestRef.current(clearedRooms, sagaId, reason);
      if (!raw) return null;
      const normalized: RunAwardedChestResult =
        'summary' in raw || 'bodegaChest' in raw
          ? raw
          : { summary: raw as ChestRewardSummary, bodegaChest: null };
      if (normalized.summary) {
        setRunChest(normalized.summary);
      }
      if (normalized.bodegaChest) {
        setBodegaRunChest(normalized.bodegaChest);
      }
      return normalized;
    },
    []
  );

  // All Salas fighters & pets render procedurally in 3D Chibi (no 2D asset preloading needed)

  const hasTempBuff = useCallback((kind: TemporaryRunBuffKind): boolean => {
    return roomStateRef.current.activeTempBuffs.some(
      (b) => b.kind === kind && b.remainingSec > 0 && b.remainingRooms > 0
    );
  }, []);

  const getTempSlotDmgMult = useCallback((slot: RunAttackSlot): number => {
    let bonusPct = 0;
    for (const b of roomStateRef.current.activeTempBuffs) {
      if (b.remainingSec > 0 && b.remainingRooms > 0 && b.boostedSlot === slot) {
        bonusPct = Math.max(bonusPct, b.boostedTechDmgBonusPct || 16);
      }
    }
    return 1 + bonusPct / 100;
  }, []);

  const spawnBerriesAt = useCallback(
    (cx: number, cy: number, count: number, isBossDrop = false) => {
      const rs = roomStateRef.current;
      const safe = resolveSafeArenaPoint(cx, cy, 14, rs.obstacles, rs.animTime);
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / Math.max(1, count) + (Math.random() - 0.5) * 0.55;
        const speed = (isBossDrop ? 84 : 62) + Math.random() * 40;
        rs.berries.push({
          id: nextEnemyIdRef.current++,
          x: safe.x,
          y: safe.y,
          z: 8,
          vz: (isBossDrop ? 128 : 102) + Math.random() * 26,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          healPct: isBossDrop ? 0.14 : 0.1,
          kiGain: isBossDrop ? 15 : 10,
          fruitBonus: isBossDrop ? 3 : 2,
          color: isBossDrop ? '#FB7185' : '#34D399',
          glowColor: isBossDrop ? '#FACC15' : '#5EEAD4',
          life: 16,
          absorbedScale: 1,
        });
      }
      if (rs.berries.length > MAX_BERRIES_ON_SCREEN) {
        rs.berries.splice(0, rs.berries.length - MAX_BERRIES_ON_SCREEN);
      }
    },
    []
  );

  const handleTriggerAwakening = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    const isReady =
      p.awakeningTimer <= 0 &&
      p.awakeningCooldown <= 0 &&
      (p.specialCharge >= 85 ||
        p.ultimateCharge >= 85 ||
        p.hp <= p.maxHp * 0.42 ||
        rs.evolutionKi >= 85);
    if (!isReady) return;
    unlockPvpAudio();
    triggerCombatHaptic(22);
    p.awakeningTimer = 8.0;
    p.awakeningCooldown = 24.0;
    p.awakeningReady = false;
    p.awakeningUsedTotal += 1;
    p.invulnTimer = Math.max(p.invulnTimer, 0.9);
    p.auraPulseTimer = 2.4;
    rs.shakeTimer = Math.max(rs.shakeTimer, 0.24);
    rs.bannerText = '🔥 ¡MODO DESPERTAR ACTIVO! (+28% Daño · +18% Vel.)';
    rs.bannerTimer = 1.95;
    rs.floats.push({
      x: p.x,
      y: p.y - 34,
      text: '🔥 ¡DESPERTAR INTERIOR!',
      color: '#FACC15',
      life: 1.05,
      vy: 30,
    });
    for (let i = 0; i < 16; i += 1) {
      const a = (Math.PI * 2 * i) / 16;
      pushCappedParticle(rs.particles, {
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 165,
        vy: Math.sin(a) * 165,
        radius: 4.0,
        color: i % 2 === 0 ? '#FACC15' : '#FB7185',
        life: 0.45,
        maxLife: 0.45,
      });
    }
    playRoomTowerSound('transform_wave', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
    if (!rs.awakeningSealUnlockedThisRun) {
      rs.awakeningSealUnlockedThisRun = true;
      const res = unlockRunSeals(userRef.current.username, ['seal_awakening']);
      setCollectionMeta(res.meta);
      if (res.newlyUnlocked.length > 0) {
        setNewlyUnlockedSeals((prev) => [
          ...prev,
          ...res.newlyUnlocked.filter((n) => !prev.some((x) => x.id === n.id)),
        ]);
      }
    }
  }, []);

  const handleSavePresetSlot = useCallback(
    (slotKey: PresetSlotKey) => {
      const slotMeta = PRESET_SLOT_META.find((m) => m.key === slotKey);
      const nextMeta = saveBuildPreset(userRef.current.username, slotKey, {
        label: slotMeta?.defaultLabel || slotKey,
        charId: activeStageRef.current.char.id,
        petId: equippedPetRef.current?.id || null,
        skillSlot: selectedSkillSlot,
        riskPact: selectedRiskPact,
      });
      setCollectionMeta(nextMeta);
      setPresetNotice(`✓ Preset «${slotMeta?.defaultLabel || slotKey}» guardado`);
      window.setTimeout(() => setPresetNotice(null), 2400);
    },
    [selectedRiskPact, selectedSkillSlot]
  );

  const handleApplyPresetSlot = useCallback(
    (preset: BuildPresetSlot) => {
      if (preset.charId && preset.charId !== activeStageRef.current.char.id) {
        onSwitchCharacterRef.current?.(preset.charId);
      }
      if (preset.petId && ownedPetIds.includes(preset.petId) && preset.petId !== equippedPetRef.current?.id) {
        onEquipPet?.(preset.petId);
      }
      handleChangeSkillSlot(preset.skillSlot);
      setSelectedRiskPact(preset.riskPact);
      setPresetNotice(`⚡ Preset «${preset.label}» aplicado`);
      window.setTimeout(() => setPresetNotice(null), 2400);
    },
    [onEquipPet, ownedPetIds]
  );

  const handleToggleMuteQuotes = useCallback(() => {
    const nextMeta = toggleCombatQuotesMuted(userRef.current.username);
    setCollectionMeta(nextMeta);
  }, []);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    basicHoldRef.current = { active: false, pointerId: null };
    const stageEl = domRegistryRef.current.stageRoot;
    const activePid = joyRef.current.pointerId;
    if (stageEl && activePid !== null) {
      try {
        if (stageEl.hasPointerCapture(activePid)) {
          stageEl.releasePointerCapture(activePid);
        }
      } catch {
        // Safe cleanup fallback
      }
    }
    joyRef.current.active = false;
    joyRef.current.source = null;
    joyRef.current.pointerId = null;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    playerRef.current.isChargingKi = false;
  }, []);

  const enterImmersiveFullscreen = useCallback((targetEl?: HTMLElement | null) => {
    if (typeof document === 'undefined') return;
    const el = targetEl || document.documentElement;
    if (!el) return;
    try {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      if (document.fullscreenElement || fsDoc.webkitFullscreenElement) return;
      const req =
        el.requestFullscreen ||
        (
          el as HTMLElement & {
            webkitRequestFullscreen?: () => Promise<void> | void;
          }
        ).webkitRequestFullscreen;
      if (typeof req === 'function') {
        Promise.resolve(req.call(el)).catch(() => {
          // Safe CSS portal fullscreen fallback on iOS/WebViews
        });
      }
    } catch {
      // Safe fallback
    }
  }, []);

  const exitImmersiveFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    try {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
        webkitExitFullscreen?: () => Promise<void> | void;
      };
      if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
        const exitFn = document.exitFullscreen || fsDoc.webkitExitFullscreen;
        if (typeof exitFn === 'function') {
          Promise.resolve(exitFn.call(document)).catch(() => {
            // ignore
          });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleImmersiveFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    const fsDoc = document as Document & {
      webkitFullscreenElement?: Element | null;
    };
    if (document.fullscreenElement || fsDoc.webkitFullscreenElement) {
      exitImmersiveFullscreen();
    } else {
      enterImmersiveFullscreen(
        fullscreenRootRef.current || document.documentElement
      );
    }
  }, [enterImmersiveFullscreen, exitImmersiveFullscreen]);

  const resetPooledDomLayers = useCallback(() => {
    resetPooledDomRegistry(domRegistryRef.current);
  }, []);

  const clearTransientArenaState = useCallback(() => {
    stopAllCombatAudio();
    basicHoldRef.current = { active: false, pointerId: null };
    const rs = roomStateRef.current;
    rs.portalOpen = false;
    rs.roomHandledClear = false;
    rs.enemies = [];
    rs.projectiles = [];
    rs.roomBeams = [];
    rs.roomClones = [];
    rs.roomTechAuras = [];
    rs.roomTechImpacts = [];
    rs.pendingTechCast = null;
    rs.berries = [];
    rs.meteorStrikes = [];
    rs.meteorCooldown = 2.0;
    rs.particles = [];
    rs.floats = [];
    rs.obstacles = [];
    rs.allObstacles = [];
    rs.terrainContacts = [];
    rs.shockPads = [];
    rs.stairClimbProgress = 0;
    rs.bannerText = '';
    rs.bannerTimer = 0;
    rs.shakeTimer = 0;
    rs.hitStopTimer = 0;
    rs.finisherTimer = 0;
    rs.finisherTriggered = false;
    rs.finisherIsBoss = false;
    rs.activeRoomPath = null;
    rs.transformTimer = 0;
    rs.transformWaveTimer = 0;
    rs.transformSwapped = false;
    rs.transformLabel = '';
    rs.autoTransformDelay = 0;
    rs.towerModifier = null;
    rs.towerModNotice = null;
    rs.towerModNoticeTimer = 0;
    rs.towerTimeLeft = 0;
    rs.towerTimeLimit = 0;
    rs.towerTimedExpired = false;
    rs.towerClearedOnTime = false;
    rs.obstacleNotice = null;
    rs.obstacleNoticeTimer = 0;
    rs.seenHazardKinds.clear();
    rs.slowMoTimer = 0;
    rs.clash.active = false;
    rs.clash.elapsed = 0;
    rs.expiredBuffNotice = null;
    rs.ultCoverFloatCooldown = 0;
    rs.obstacleRicochetCounts = {};
    rs.spotModifier = null;
    rs.energizedPulseTimer = 0;
    rs.weatherKind = 'clear';
    rs.flashChallenge = null;
    rs.roomDirectHitsTaken = 0;
    rs.roomMaxCombo = 0;
    rs.playerTerrainStatus = {
      wet: false,
      sinking: false,
      sinkingPct: 0,
      burning: false,
      slidingIce: false,
    };
    petStateRef.current.castFlashTimer = 0;
    petStateRef.current.shockwaveTimer = 0;
    playerRef.current.dashTimer = 0;
    playerRef.current.justDodgeFlashTimer = 0;
    playerRef.current.justDodgeReadyAlertTimer = 0;
    playerRef.current.justDodgeEmpowerTimer = 0;
    playerRef.current.justDodgeActiveTimer = 0;
    playerRef.current.ultimateBlastTimer = 0;
    playerRef.current.overheadOrbTimer = 0;
    playerRef.current.isGenkidamaCast = false;
    playerRef.current.attackTier = 0;
    playerRef.current.manualAttackCooldown = 0;
    playerRef.current.manualHitStreak = 0;
    playerRef.current.manualHitStreakTimer = 0;
    playerRef.current.terrainComboTimer = 0;
    playerRef.current.terrainComboKind = null;
    playerRef.current.techPoseId = undefined;
    playerRef.current.techCastPhase = 'none';
    playerRef.current.techCastTimer = 0;
    playerRef.current.techCastDuration = 0;
    playerRef.current.techPendingSlot = null;
    playerRef.current.techPendingFired = false;
    playerRef.current.techPattern = null;
    setFinisherOverlay({ active: false, isBoss: false, label: '' });
    setClashOverlay(null);
    setHudState((prev) => ({
      ...prev,
      portalOpen: false,
      enemiesLeft: 0,
      bannerText: '',
      activeSynergyIds: [],
      activeBlessingIds: [],
      towerModNotice: null,
      obstacleNotice: null,
      justDodgeEmpowered: false,
      justDodgeReadyAlert: false,
      isJustDodging: false,
      terrainComboKind: null,
      expiredBuffTitle: null,
      spotModifier: null,
      comboHits: 0,
      comboMult: 1,
      awakeningReady: false,
      awakeningActive: false,
      awakeningTimeLeft: 0,
      weatherKind: 'clear',
      goldenChestTimeLeft: 0,
      flashChallenge: null,
      playerTerrainStatus: {
        wet: false,
        sinking: false,
        sinkingPct: 0,
        burning: false,
        slidingIce: false,
      },
    }));
    lastRenderedEnemyIdsRef.current = '';
    lastRenderedPortalOpenRef.current = false;
    resetPooledDomLayers();
  }, [resetPooledDomLayers]);

  const finishExitToLobby = useCallback(() => {
    clearInputs();
    clearTransientArenaState();
    roomStateRef.current.activeTempBuffs = [];
    roomStateRef.current.runLoadout = null;
    playerRef.current.upgradeCounts = {};
    setActiveWaveMeta((prev) => ({
      ...prev,
      enemies: [],
      obstacles: [],
      portalOpen: false,
    }));
    setUpgradeChoices([]);
    setPathChoices([]);
    setCheckpointBoostChoices([]);
    setStarterStep('physical');
    setStarterStepOptions([]);
    setStarterPickedSlots({});
    setMilestoneStep('blessing');
    setMilestoneIs5Step(false);
    setMilestoneTempChoices([]);
    setMilestoneSwapOffer(null);
    setUpgradeIsTowerBlessing(false);
    setPauseSubView('menu');
    setExitChestSummary(null);
    setBodegaExitChest(null);
    setMilestoneChestModal(null);
    setBodegaMilestoneModal(null);
    setVictoryMilestoneChest(null);
    setBodegaVictoryMilestoneChest(null);
    exitImmersiveFullscreen();
    setScreen('LOBBY');
  }, [clearInputs, clearTransientArenaState, exitImmersiveFullscreen]);

  const exitTowerRun = useCallback(() => {
    clearInputs();
    const rs = roomStateRef.current;
    if (
      screenRef.current !== 'GAME_OVER' &&
      screenRef.current !== 'SAGA_VICTORY' &&
      !runChestAwardedRef.current &&
      rs.clearedRooms > 0
    ) {
      const awarded = grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'exit');
      if (awarded && (awarded.summary || awarded.bodegaChest)) {
        clearTransientArenaState();
        playerRef.current.upgradeCounts = {};
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: [],
          portalOpen: false,
        }));
        if (awarded.summary) setExitChestSummary(awarded.summary);
        if (awarded.bodegaChest) setBodegaExitChest(awarded.bodegaChest);
        return;
      }
    }
    finishExitToLobby();
  }, [clearInputs, clearTransientArenaState, finishExitToLobby, grantRunChestOnce]);

  const spawnRoom = useCallback(
    (roomNum: number, sagaIdArg?: string) => {
      clearInputs();
      const rs = roomStateRef.current;
      const activeSagaId = sagaIdArg || rs.sagaId;
      const saga = getSagaById(activeSagaId);
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(roomNum, saga.id);
      const towerFloorInfo = isTorre ? getTowerAscentFloorInfo(roomNum) : null;
      const isBossRoom = isTorre
        ? Boolean(towerFloorInfo?.isTowerBoss || towerFloorInfo?.isBlockGuardian)
        : isTowerBossWave(roomNum);
      const isRespiteRoom = isTorre ? false : isTowerRespiteWave(roomNum);

      rs.sagaId = saga.id;
      rs.room = roomNum;
      rs.portalOpen = false;
      rs.roomHandledClear = false;
      rs.roomTookDamage = false;
      rs.hitStopTimer = 0;
      rs.finisherTimer = 0;
      rs.finisherTriggered = false;
      rs.finisherIsBoss = false;
      rs.transformTimer = 0;
      rs.transformWaveTimer = 0;
      rs.transformSwapped = false;
      rs.autoTransformDelay = 0;
      const spotMod = isRespiteRoom
        ? null
        : getRoomSpotModifier(roomNum, isBossRoom, isTorre);
      rs.spotModifier = spotMod;
      rs.energizedPulseTimer = 1.6;
      const roomRng = rs.dailyRng || Math.random;
      rs.weatherKind = rollRoomWeather(
        roomNum,
        rs.isDailySeedRun ? dailySeedInfo.weatherBias : undefined,
        roomRng
      );
      rs.flashChallenge = rollRoomFlashChallenge(roomNum, isBossRoom, roomRng);
      rs.roomDirectHitsTaken = 0;
      rs.roomMaxCombo = p.comboHits;
      rs.roomStartElapsed = rs.animTime;
      rs.towerModifier = towerFloorInfo ? towerFloorInfo.modifier : null;
      rs.towerTimeLimit = towerFloorInfo?.modifier.timeLimitSec || 0;
      rs.towerTimeLeft = rs.towerTimeLimit;
      rs.towerTimedExpired = false;
      rs.towerClearedOnTime = false;
      rs.towerModNotice = towerFloorInfo
        ? {
            floorTag: `Torre ${towerFloorInfo.towerRoman} · Bloque ${towerFloorInfo.blockInTower} · Piso ${roomNum}`,
            label: spotMod
              ? `${towerFloorInfo.modifier.label} · ${spotMod.label}`
              : towerFloorInfo.modifier.label,
            shortRule: spotMod
              ? `${towerFloorInfo.modifier.shortRule} · ${spotMod.shortRule}`
              : towerFloorInfo.modifier.shortRule,
            color: spotMod ? spotMod.color : towerFloorInfo.modifier.color,
          }
        : spotMod
        ? {
            floorTag: `Sala ${roomNum} · Modificador`,
            label: spotMod.label,
            shortRule: spotMod.shortRule,
            color: spotMod.color,
          }
        : null;
      rs.towerModNoticeTimer = towerFloorInfo || spotMod ? 1.85 : 0;
      rs.obstacleNotice = null;
      rs.obstacleNoticeTimer = 0;
      rs.seenHazardKinds.clear();
      rs.slowMoTimer = 0;
      rs.clash.active = false;
      rs.clash.elapsed = 0;
      setClashOverlay(null);
      rs.playerTerrainStatus = {
        wet: false,
        sinking: false,
        sinkingPct: 0,
        burning: false,
        slidingIce: false,
      };
      setFinisherOverlay({ active: false, isBoss: false, label: '' });
      rs.projectiles = [];
      rs.roomBeams = [];
      rs.roomClones = [];
      rs.roomTechAuras = [];
      rs.roomTechImpacts = [];
      rs.pendingTechCast = null;
      rs.berries = [];
      rs.meteorStrikes = [];
      rs.meteorCooldown = 1.6;
      rs.particles = [];
      rs.floats = [];
      rs.enemies = [];
      rs.terrainContacts = [];
      rs.shockPads = [];
      rs.stairClimbProgress = 0;
      rs.ultCoverFloatCooldown = 0;
      rs.obstacleRicochetCounts = {};
      rs.encounterIdentity = isRespiteRoom
        ? null
        : getWaveEncounterIdentity(roomNum, isBossRoom, isTorre);
      rs.obstacles = buildWaveObstacles(
        roomNum,
        isBossRoom,
        isRespiteRoom,
        ARENA_W,
        ARENA_H,
        theme.hazardBias || 'balanced',
        isTorre,
        saga.order
      );
      if (spotMod?.id === 'energized_floor' && !rs.obstacles.some((o) => o.kind === 'shock')) {
        rs.obstacles.push(
          {
            id: `spot_elec_l_${roomNum}`,
            kind: 'shock',
            x: 78,
            y: ARENA_H * 0.44,
            w: 58,
            h: 48,
            hp: 9999,
            maxHp: 9999,
            destructible: false,
            phaseOffset: 0,
          },
          {
            id: `spot_elec_r_${roomNum}`,
            kind: 'shock',
            x: ARENA_W - 136,
            y: ARENA_H * 0.44,
            w: 58,
            h: 48,
            hp: 9999,
            maxHp: 9999,
            destructible: false,
            phaseOffset: 1.7,
          }
        );
      }
      rs.allObstacles = [...rs.obstacles];

      p.x = ARENA_W / 2;
      p.y = ARENA_H - 82;
      p.vx = 0;
      p.vy = 0;
      p.dashTimer = 0;
      p.dashCooldown = 0;
      p.justDodgeCooldown = 0;
      p.justDodgeFlashTimer = 0;
      p.justDodgeEmpowerTimer = 0;
      p.justDodgeReadyAlertTimer = 0;
      p.justDodgeActiveTimer = 0;
      p.ultimateBlastTimer = 0;
      p.overheadOrbTimer = 0;
      p.isGenkidamaCast = false;
      p.attackTier = 0;
      p.manualAttackCooldown = 0;
      p.manualHitStreak = 0;
      p.manualHitStreakTimer = 0;
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
      // Preserve accumulated specialCharge and ultimateCharge across rooms/floors until spent!
      p.techPoseId = undefined;
      p.techCastPhase = 'none';
      p.techCastTimer = 0;
      p.techCastDuration = 0;
      p.techPendingSlot = null;
      p.techPendingFired = false;
      p.techPattern = null;
      p.terrainComboKind = null;
      p.terrainComboTimer = 0;
      p.lastUsefulAimAngle = -Math.PI / 2;
      basicHoldRef.current = { active: false, pointerId: null };
      p.invulnTimer = 0.75;
      p.lavaBurnTimer = 0;
      p.quicksandTimer = 0;
      p.terrainVfxCooldown = 0;
      p.shockZapCooldown = 0;
      p.playerSinkY = 0;
      p.stationaryTimer = 0;
      rs.shakeTimer = 0;
      p.roomOpeningTimer = p.roomOpeningBoost > 0 ? 3.5 : 0;
      p.auraPulseTimer = 1.6;
      p.emergencyBarrierReady = p.emergencyBarrierEnabled;
      if (p.shieldPerRoomCap > 0) {
        p.shieldCharges = Math.min(
          RUN_CAPS.maxShieldPerRoomCap + 1,
          Math.max(p.shieldCharges, p.shieldPerRoomCap)
        );
      }

      const charNow = activeStageRef.current.char;
      const maxStageIdx = Math.max(0, charNow.stages.length - 1);
      const minStageForRoom = getSteppedPhaseCapForWave(roomNum, maxStageIdx);
      if (!isRespiteRoom) {
        if (rs.stageIndex < minStageForRoom && rs.stageIndex < maxStageIdx) {
          rs.evolutionKi = 100;
          rs.evolutionReady = true;
          rs.autoTransformDelay = 0.3;
        } else if (
          rs.evolutionKi >= 100 &&
          (rs.stageIndex < minStageForRoom || (isTorre && roomNum >= 90 && rs.stageIndex >= maxStageIdx))
        ) {
          rs.evolutionReady = true;
          rs.autoTransformDelay = 0.3;
        } else {
          rs.evolutionReady = false;
        }
      }

      const pet = equippedPetRef.current;
      petStateRef.current.x = p.x - (pet?.orbitRadius || 34);
      petStateRef.current.y = p.y;
      petStateRef.current.cooldownTimer = pet
        ? Math.min(0.9, pet.cooldownSec * p.petCooldownMult * 0.5)
        : 1;
      petStateRef.current.castFlashTimer = 0;
      petStateRef.current.shockwaveTimer = 0;

      if (isRespiteRoom) {
        rs.activeRoomPath = null;
        rs.bannerText = `Santuario · Sala ${roomNum}/${TOTAL_WAVES_PER_SAGA}`;
        rs.bannerTimer = 1.45;
        lastRenderedEnemyIdsRef.current = '';
        lastRenderedPortalOpenRef.current = false;
        resetPooledDomLayers();
        waveKeyCounterRef.current += 1;
        setActiveWaveMeta({
          waveKey: waveKeyCounterRef.current,
          enemies: [],
          obstacles: [...rs.obstacles],
          portalOpen: false,
          room: roomNum,
          sagaId: saga.id,
        });
        setScreen('RESPITE');
        playRoomTowerSound('respite', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        return;
      }

      const tierCandidates = CHARACTERS.filter(
        (c) =>
          c.id !== activeStageRef.current.char.id &&
          saga.enemyAnimePool.includes(c.anime)
      );
      const fallbackCandidates = CHARACTERS.filter(
        (c) => c.id !== activeStageRef.current.char.id
      );
      const pool = tierCandidates.length > 0 ? tierCandidates : fallbackCandidates;
      const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const pathDef = rs.activeRoomPath;
      const encounterId = rs.encounterIdentity;
      const rawWaveStats = computeWaveEnemyStats(roomNum, isBossRoom, saga.order, isTorre);
      const towerHpMult = towerFloorInfo
        ? towerFloorInfo.isBlockGuardian
          ? 0.84 * towerFloorInfo.modifier.enemyHpMult
          : towerFloorInfo.modifier.enemyHpMult
        : 1;
      const towerExtra = towerFloorInfo ? towerFloorInfo.modifier.extraEnemies : 0;
      const weeklyEnemyHp = isTorre ? weeklyTowerInfo.modifier.enemyHpMult : 1;
      const weeklyEnemyAtk = isTorre ? weeklyTowerInfo.modifier.enemyAtkMult : 1;
      const combinedHpMult =
        pactDef.enemyHpMult *
        (pathDef?.enemyHpMult || 1) *
        towerHpMult *
        (encounterId?.enemyHpMult || 1) *
        weeklyEnemyHp *
        activeBloodEffects.enemyHpMult;
      const combinedAtkMult =
        pactDef.enemyAtkMult *
        (pathDef?.enemyAtkMult || 1) *
        weeklyEnemyAtk *
        activeBloodEffects.enemyAtkMult;
      const waveStats = {
        ...rawWaveStats,
        hp: Math.round(rawWaveStats.hp * combinedHpMult),
        atk: Math.round(rawWaveStats.atk * combinedAtkMult),
        enemyCount: isBossRoom
          ? Math.min(MAX_ROOM_ENEMIES, Math.max(1, rawWaveStats.enemyCount))
          : Math.min(
              MAX_ROOM_ENEMIES,
              Math.max(
                2,
                rawWaveStats.enemyCount +
                  (pathDef?.extraEnemies || 0) +
                  towerExtra +
                  (encounterId?.enemyCountDelta || 0)
              )
            ),
      };

      const petPool = MINI_PETS_CATALOG.filter((mp) => mp.id !== pet?.id);
      const wave2PetPool = petPool.filter((mp) => PET_WAVE_2_IDS.has(mp.id));
      const spawnHostilePet = (
        petIdx: number,
        sx: number,
        sy: number,
        hpBase: number,
        atkBase: number,
        forcedRole?: 'harasser' | 'support' | 'flanker'
      ) => {
        const useWave2Pool =
          wave2PetPool.length > 0 &&
          (isTorre ? (roomNum + petIdx) % 3 !== 0 : (roomNum + petIdx) % 2 === 1);
        const activePool = useWave2Pool ? wave2PetPool : petPool;
        const chosenPet =
          activePool[(roomNum * 7 + petIdx * 11 + saga.order * 3) % activePool.length] ||
          MINI_PETS_CATALOG[0];
        const role = forcedRole || toEnemyPetRole(chosenPet);
        const petHp = Math.max(24, Math.round(hpBase * (isTorre ? 0.56 : 0.46)));
        const petAtk = Math.max(6, Math.round(atkBase * (isTorre ? 0.82 : 0.74)));
        const roleLabel =
          role === 'support' ? 'Apoyo' : role === 'flanker' ? 'Control' : 'Hostigador';
        const sigColor = chosenPet.accentColor || '#A855F7';
        const safePetPos = resolveSafeArenaPoint(sx, sy, 16, rs.obstacles, rs.animTime);
        const px = safePetPos.x;
        const py = safePetPos.y;
        const entryAng = Math.atan2(p.y - py, p.x - px);
        rs.enemies.push({
          id: nextEnemyIdRef.current++,
          charId: chosenPet.id,
          name: chosenPet.name,
          stageName: roleLabel,
          stageIndex: 0,
          effectiveLevel: Math.max(1, roomNum),
          anime: chosenPet.franchise,
          levelDisplay: `🐾 ${roleLabel}`,
          auraColor: sigColor,
          profile: getChibiVisualProfile(
            activeStageRef.current.char.id,
            'Base',
            1,
            sigColor
          ),
          signature: {
            moveName: chosenPet.abilityLabel,
            telegraph: role === 'flanker' ? 'dash_strike' : role === 'support' ? 'aoe_blast' : 'beam_line',
            style:
              chosenPet.elementEffect === 'shock'
                ? 'lightning_spear'
                : chosenPet.elementEffect === 'burn'
                ? 'flame_arc'
                : 'meteor_orb',
            primaryColor: sigColor,
            secondaryColor: chosenPet.secondaryColor || '#F8FAFC',
          },
          x: px,
          y: py,
          vx: Math.cos(entryAng) * 10,
          vy: Math.sin(entryAng) * 10,
          radius: 14,
          hp: petHp,
          maxHp: petHp,
          atk: petAtk,
          behavior: role === 'flanker' ? 'dasher' : 'shooter',
          actionTimer: 1.15 + petIdx * 0.35,
          telegraphKind: 'none',
          telegraphTimer: 0,
          telegraphMax: 0.5,
          targetX: px,
          targetY: py,
          aoePoints: [],
          bossPhase2Triggered: false,
          walkPhase: petIdx * 1.4,
          attackAnimTimer: 0,
          hitFlashTimer: 0.12,
          facingAngle: entryAng,
          burnTimer: 0,
          burnDps: 0,
          chillTimer: 0,
          poisonStacks: 0,
          poisonTimer: 0,
          poisonDps: 0,
          sweepAngle: 0,
          sweepEndAngle: 0,
          sweepActiveTimer: 0,
          sweepMaxTimer: 0.8,
          sweepHitCooldown: 0,
          punishTimer: 0,
          patternCursor: 0,
          isElite: false,
          isEnemyPet: true,
          enemyPetDef: chosenPet,
          enemyPetRole: role,
          aiFlankSign: petIdx % 2 === 0 ? 1 : -1,
          staggerTimer: 0,
          shooterShots: role === 'harasser' ? 2 : 1,
        });
      };

      if (isBossRoom) {
        const bossSlotIdx = Math.max(
          0,
          Math.min(saga.bossRoster.length - 1, Math.round(roomNum / 10) - 1)
        );
        const rosterId = saga.bossRoster[bossSlotIdx];
        const bossChar =
          CHARACTERS.find((c) => c.id === rosterId) ||
          pool[bossSlotIdx % pool.length] ||
          CHARACTERS[0];
        const stageIdx = Math.min(
          bossChar.stages.length - 1,
          Math.floor(roomNum / 18)
        );
        const stageObj = bossChar.stages[stageIdx] || bossChar.stages[0];
        const signature = getEnemySignatureAttack(
          bossChar.id,
          bossChar.anime,
          bossChar.auraColor,
          true
        );
        const profile = getChibiVisualProfile(
          bossChar.id,
          stageObj.phase,
          stageObj.levelReq,
          bossChar.auraColor
        );

        const bossSafe = resolveSafeArenaPoint(ARENA_W / 2, 132, 29, rs.obstacles, rs.animTime);
        rs.enemies.push({
          id: nextEnemyIdRef.current++,
          charId: bossChar.id,
          name: bossChar.name,
          stageName: stageObj.phase,
          stageIndex: stageIdx,
          effectiveLevel: stageObj.levelReq,
          anime: bossChar.anime,
          levelDisplay: `Lv ??`,
          auraColor: bossChar.auraColor,
          profile,
          signature,
          x: bossSafe.x,
          y: bossSafe.y,
          vx: 0,
          vy: 0,
          radius: 29,
          hp: waveStats.hp,
          maxHp: waveStats.hp,
          atk: waveStats.atk,
          behavior: 'boss',
          actionTimer: 1.25,
          telegraphKind: 'none',
          telegraphTimer: 0,
          telegraphMax: 0.88,
          targetX: ARENA_W / 2,
          targetY: ARENA_H / 2,
          aoePoints: [],
          bossPhase2Triggered: false,
          bossPhaseLevel: 0,
          walkPhase: 0,
          attackAnimTimer: 0,
          hitFlashTimer: 0,
          facingAngle: Math.PI / 2,
          burnTimer: 0,
          burnDps: 0,
          chillTimer: 0,
          poisonStacks: 0,
          poisonTimer: 0,
          poisonDps: 0,
          sweepAngle: Math.PI / 2,
          sweepEndAngle: Math.PI / 2,
          sweepActiveTimer: 0,
          sweepMaxTimer: 0.9,
          sweepHitCooldown: 0,
          punishTimer: 0,
          patternCursor: 0,
          aiFlankSign: 1,
          bossShieldHits: roomNum >= 10 ? 3 : 0,
          bossShieldMax: roomNum >= 10 ? 3 : 0,
        });

        // Boss / Guardian companion enemy pets (always within MAX_ROOM_ENEMIES = 5 cap)
        const bossPetCount = isTorre
          ? roomNum >= 20
            ? 2
            : 1
          : roomNum >= 10
          ? 1
          : 0;
        const bossPetSlots = [
          { x: ARENA_W / 2 - 94, y: 158 },
          { x: ARENA_W / 2 + 94, y: 158 },
        ];
        const basePetRefHp = Math.round(waveStats.hp * 0.42);
        for (let bp = 0; bp < bossPetCount && rs.enemies.length < MAX_ROOM_ENEMIES; bp += 1) {
          const slot = bossPetSlots[bp % bossPetSlots.length];
          spawnHostilePet(
            bp,
            slot.x,
            slot.y,
            basePetRefHp,
            waveStats.atk,
            bp === 0 ? 'support' : 'flanker'
          );
        }

        rs.bannerText = isTorre
          ? towerFloorInfo?.isTowerBoss
            ? `👑 JEFE TORRE ${towerFloorInfo.towerRoman} (Piso ${roomNum}) · ${bossChar.name}`
            : `🛡️ GUARDIÁN BLOQUE ${towerFloorInfo?.blockNumber} (Piso ${roomNum}) · ${bossChar.name}`
          : roomNum % 25 === 0
          ? `👑 JEFE HITO ${roomNum}/100 · ${bossChar.name} · Drop Épico/Legendario/Mítico`
          : roomNum >= 20
          ? `👑 JEFE ${roomNum}/100 · ${bossChar.name} · ¡Esquiva y castiga!`
          : `👑 JEFE ${roomNum}/100 · ${bossChar.name}`;
        rs.bannerTimer = 1.9;
        playRoomTowerSound('boss_warn', {
          charId: bossChar.id,
          anime: bossChar.anime,
        });
      } else {
        const totalCount = Math.min(
          MAX_ROOM_ENEMIES,
          Math.max(isTorre ? 3 : 2, waveStats.enemyCount)
        );
        const petCount = isTorre
          ? roomNum >= 10 && totalCount >= 4
            ? 2
            : totalCount >= 3
            ? 1
            : 0
          : roomNum >= 12 && totalCount >= 4
          ? 2
          : roomNum >= 2 && totalCount >= 3
          ? 1
          : 0;
        const humanCount = Math.max(1, totalCount - petCount);
        const formations = [
          {
            id: 'vanguard',
            label: '',
            slots: [
              { x: 86, y: 126 },
              { x: ARENA_W - 86, y: 126 },
              { x: ARENA_W / 2, y: 112 },
              { x: 74, y: 214 },
              { x: ARENA_W - 74, y: 214 },
            ],
          },
          {
            id: 'flank_pincer',
            label: 'Pinza Lateral',
            slots: [
              { x: 58, y: 152 },
              { x: ARENA_W - 58, y: 152 },
              { x: 58, y: 238 },
              { x: ARENA_W - 58, y: 238 },
              { x: ARENA_W / 2, y: 118 },
            ],
          },
          {
            id: 'crescent_arc',
            label: 'Arco de Emboscada',
            slots: [
              { x: ARENA_W / 2, y: 112 },
              { x: ARENA_W / 2 - 78, y: 138 },
              { x: ARENA_W / 2 + 78, y: 138 },
              { x: 64, y: 204 },
              { x: ARENA_W - 64, y: 204 },
            ],
          },
          {
            id: 'wedge',
            label: 'Cuña de Asalto',
            slots: [
              { x: ARENA_W / 2, y: 236 },
              { x: ARENA_W / 2 - 64, y: 184 },
              { x: ARENA_W / 2 + 64, y: 184 },
              { x: 64, y: 124 },
              { x: ARENA_W - 64, y: 124 },
            ],
          },
          {
            id: 'corner_surround',
            label: 'Cerco por Flancos',
            slots: [
              { x: 64, y: 118 },
              { x: ARENA_W - 64, y: 118 },
              { x: 60, y: 282 },
              { x: ARENA_W - 60, y: 282 },
              { x: ARENA_W / 2, y: 148 },
            ],
          },
        ];
        const formation =
          roomNum === 1
            ? formations[0]
            : formations[(roomNum + saga.order) % formations.length];
        const spawnSlots = formation.slots;
        const behaviors: EnemyBehavior[] = ['chaser', 'shooter', 'dasher'];

        const hexRgbDist = (aHex: string, bHex: string) => {
          const pa = parseInt((aHex || '#000000').replace('#', ''), 16) || 0;
          const pb = parseInt((bHex || '#000000').replace('#', ''), 16) || 0;
          const dr = ((pa >> 16) & 0xff) - ((pb >> 16) & 0xff);
          const dg = ((pa >> 8) & 0xff) - ((pb >> 8) & 0xff);
          const db = (pa & 0xff) - (pb & 0xff);
          return Math.sqrt(dr * dr + dg * dg + db * db);
        };

        const pickedIds = new Set<string>();
        const pickedProfiles: ChibiVisualProfile[] = [
          activeStageRef.current
            ? getChibiVisualProfile(
                activeStageRef.current.char.id,
                activeStageRef.current.stageName,
                activeStageRef.current.effectiveLevel,
                activeStageRef.current.char.auraColor
              )
            : getChibiVisualProfile('goku'),
        ];

        for (let i = 0; i < humanCount; i += 1) {
          const unused = pool.filter((c) => !pickedIds.has(c.id));
          const candidates = unused.length > 0 ? unused : pool;
          const startIdx = (roomNum * 5 + i * 3 + saga.order * 2) % candidates.length;
          let picked = candidates[startIdx] || CHARACTERS[0];
          let bestScore = -1;

          const stageBonus = i === 0 && roomNum >= 6 && roomNum % 2 === 0 ? 1 : 0;
          const scanCount = candidates.length;
          for (let k = 0; k < scanCount; k += 1) {
            const cand = candidates[(startIdx + k) % candidates.length];
            const candStageIdx = Math.min(
              cand.stages.length - 1,
              Math.floor(roomNum / 18) + stageBonus
            );
            const candStage = cand.stages[candStageIdx] || cand.stages[0];
            const prof = getChibiVisualProfile(
              cand.id,
              candStage.phase,
              candStage.levelReq,
              cand.auraColor
            );
            let minDist = 9999;
            for (const prev of pickedProfiles) {
              const colDist =
                hexRgbDist(prof.primaryColor, prev.primaryColor) * 1.05 +
                hexRgbDist(prof.hairColor, prev.hairColor) * 0.95 +
                hexRgbDist(prof.secondaryColor, prev.secondaryColor) * 0.55;
              const shapeBonus =
                (prof.hairStyle !== prev.hairStyle ? 110 : 0) +
                (prof.headgear !== prev.headgear ? 80 : 0) +
                (prof.outfitStyle !== prev.outfitStyle ? 75 : 0) +
                (prof.backGear !== prev.backGear ? 55 : 0) +
                (prof.handItem !== prev.handItem ? 45 : 0);
              minDist = Math.min(minDist, colDist + shapeBonus);
            }
            if (minDist > bestScore) {
              bestScore = minDist;
              picked = cand;
            }
          }
          pickedIds.add(picked.id);

          const stageIdx = Math.min(
            picked.stages.length - 1,
            Math.floor(roomNum / 18) + stageBonus
          );
          const stageObj = picked.stages[stageIdx] || picked.stages[0];
          const rawPos = spawnSlots[i % spawnSlots.length];
          let sx = rawPos.x;
          let sy = rawPos.y;
          const distFromPlayer = Math.hypot(sx - p.x, sy - p.y);
          if (distFromPlayer < 135) {
            sy = Math.max(WALL_TOP + 52, Math.min(sy, p.y - 138));
          }
          const safeEnemyPos = resolveSafeArenaPoint(sx, sy, 18, rs.obstacles, rs.animTime);
          sx = safeEnemyPos.x;
          sy = safeEnemyPos.y;

          const behavior =
            roomNum === 1 && i === 0
              ? 'chaser'
              : behaviors[(roomNum + i) % behaviors.length];

          const signature = getEnemySignatureAttack(
            picked.id,
            picked.anime,
            picked.auraColor,
            false
          );
          const profile = getChibiVisualProfile(
            picked.id,
            stageObj.phase,
            stageObj.levelReq,
            picked.auraColor
          );
          pickedProfiles.push(profile);

          const isEliteEnemy =
            roomNum >= 7 &&
            (i === 0 || (roomNum >= 40 && humanCount >= 3 && i === 2));
          const enemyHpFinal = isEliteEnemy
            ? Math.round(waveStats.hp * 1.38)
            : waveStats.hp;
          const enemyAtkFinal = isEliteEnemy
            ? Math.round(waveStats.atk * 1.15)
            : waveStats.atk;
          const entryAngle = Math.atan2(p.y - sy, p.x - sx);
          rs.enemies.push({
            id: nextEnemyIdRef.current++,
            charId: picked.id,
            name: picked.name,
            stageName: stageObj.phase,
            stageIndex: stageIdx,
            effectiveLevel: stageObj.levelReq,
            anime: picked.anime,
            levelDisplay: `${isEliteEnemy ? '★ ' : ''}Lv ${10 + roomNum + (saga.order - 1) * 15}`,
            auraColor: picked.auraColor,
            profile,
            signature,
            x: sx,
            y: sy,
            vx: Math.cos(entryAngle) * 14,
            vy: Math.sin(entryAngle) * 14,
            radius: isEliteEnemy ? 18 : 16,
            hp: enemyHpFinal,
            maxHp: enemyHpFinal,
            atk: enemyAtkFinal,
            behavior,
            actionTimer: 1.05 + i * 0.24,
            telegraphKind: 'none',
            telegraphTimer: 0,
            telegraphMax: 0.65,
            targetX: sx,
            targetY: sy,
            aoePoints: [],
            bossPhase2Triggered: false,
            walkPhase: i * 1.1,
            attackAnimTimer: 0,
            hitFlashTimer: 0.14,
            facingAngle: entryAngle,
            burnTimer: 0,
            burnDps: 0,
            chillTimer: 0,
            poisonStacks: 0,
            poisonTimer: 0,
            poisonDps: 0,
            sweepAngle: 0,
            sweepEndAngle: 0,
            sweepActiveTimer: 0,
            sweepMaxTimer: 0.9,
            sweepHitCooldown: 0,
            punishTimer: 0,
            patternCursor: 0,
            isElite: isEliteEnemy,
            aiFlankSign: i % 2 === 0 ? 1 : -1,
            staggerTimer: 0,
            shooterShots: 1,
          });
          for (let sp = 0; sp < 5; sp += 1) {
            const ang = (Math.PI * 2 * sp) / 5 + i * 0.4;
            pushCappedParticle(rs.particles, {
              x: sx,
              y: sy,
              vx: Math.cos(ang) * 72,
              vy: Math.sin(ang) * 72,
              radius: 3.4,
              life: 0.28,
              maxLife: 0.28,
              color: picked.auraColor || '#38BDF8',
            });
          }
        }

        // Spawn 3D Enemy Pets up to the 5-enemy cap
        for (let pi = 0; pi < petCount && rs.enemies.length < MAX_ROOM_ENEMIES; pi += 1) {
          const slot = spawnSlots[(humanCount + pi) % spawnSlots.length];
          spawnHostilePet(
            pi,
            slot.x,
            slot.y,
            waveStats.hp,
            waveStats.atk
          );
        }

        // Occasional fast fleeing Golden Chest enemy in non-boss rooms >= 2
        if (
          roomNum >= 2 &&
          rs.enemies.length < MAX_ROOM_ENEMIES &&
          roomRng() < 0.28
        ) {
          const gxSafe = resolveSafeArenaPoint(
            ARENA_W * (0.28 + roomRng() * 0.44),
            128,
            16,
            rs.obstacles,
            rs.animTime
          );
          const goldenHp = Math.max(36, Math.round(waveStats.hp * 0.72));
          rs.enemies.push({
            id: nextEnemyIdRef.current++,
            charId: 'golden_chest',
            name: 'Cofre Dorado',
            stageName: 'Tesoro Fugitivo',
            stageIndex: 0,
            effectiveLevel: roomNum,
            anime: 'Tesoro Dimensional',
            levelDisplay: '💰 ¡Bájalo antes que escape!',
            auraColor: '#FACC15',
            profile: getChibiVisualProfile(
              activeStageRef.current.char.id,
              'Base',
              1,
              '#FACC15'
            ),
            signature: {
              moveName: 'Fuga Dorada',
              telegraph: 'dash_strike',
              style: 'meteor_orb',
              primaryColor: '#FACC15',
              secondaryColor: '#FEF08A',
            },
            x: gxSafe.x,
            y: gxSafe.y,
            vx: 0,
            vy: 0,
            radius: 15,
            hp: goldenHp,
            maxHp: goldenHp,
            atk: 2,
            behavior: 'dasher',
            actionTimer: 2.5,
            telegraphKind: 'none',
            telegraphTimer: 0,
            telegraphMax: 0.6,
            targetX: gxSafe.x,
            targetY: gxSafe.y,
            aoePoints: [],
            bossPhase2Triggered: false,
            walkPhase: 0,
            attackAnimTimer: 0,
            hitFlashTimer: 0,
            facingAngle: Math.PI / 2,
            burnTimer: 0,
            burnDps: 0,
            chillTimer: 0,
            poisonStacks: 0,
            poisonTimer: 0,
            poisonDps: 0,
            sweepAngle: 0,
            sweepEndAngle: 0,
            sweepActiveTimer: 0,
            sweepMaxTimer: 0.8,
            sweepHitCooldown: 0,
            punishTimer: 0,
            patternCursor: 0,
            aiFlankSign: 1,
            isGoldenChest: true,
            goldenEscapeTimer: 14,
          });
        }

        rs.bannerText = isTorre
          ? `${towerFloorInfo?.modifier.label || '⚔️ Ascenso'} · Piso ${roomNum}/100`
          : pathDef
          ? `${pathDef.icon} ${pathDef.title} · Sala ${roomNum}/100`
          : rs.workoutBoostActive && roomNum === rs.startWave
          ? `🔥 ¡Impulso de Entreno Activo! · Sala ${roomNum}/100`
          : formation.label
          ? `Sala ${roomNum}/100 · ${formation.label} · ${theme.name}`
          : `Sala ${roomNum}/100 · ${theme.name}`;
        rs.bannerTimer =
          isTorre || pathDef || formation.label || (rs.workoutBoostActive && roomNum === rs.startWave)
            ? 1.75
            : 1.15;
      }

      // Pre-combat relaxation passes so enemies & hostile pets never overlap solid obstacles or crowd player
      for (let pass = 0; pass < 3; pass += 1) {
        for (let i = 0; i < rs.enemies.length; i += 1) {
          const ei = rs.enemies[i];
          for (let j = i + 1; j < rs.enemies.length; j += 1) {
            const ej = rs.enemies[j];
            const dx = ej.x - ei.x;
            const dy = ej.y - ei.y;
            const d = Math.hypot(dx, dy);
            const minSep = ei.radius + ej.radius + 10;
            if (d < minSep) {
              const overlap = minSep - d;
              const wi = ei.behavior === 'boss' ? 0.1 : ej.behavior === 'boss' ? 0.9 : 0.5;
              const wj = 1 - wi;
              const nx = d > 0.01 ? dx / d : Math.cos(i + j + 0.7);
              const ny = d > 0.01 ? dy / d : Math.sin(i + j + 0.7);
              ei.x -= nx * overlap * wi;
              ei.y -= ny * overlap * wi;
              ej.x += nx * overlap * wj;
              ej.y += ny * overlap * wj;
            }
          }
          const pdx = ei.x - p.x;
          const pdy = ei.y - p.y;
          const pDist = Math.hypot(pdx, pdy);
          if (pDist < 142) {
            const pnx = pDist > 0.01 ? pdx / pDist : 0;
            const pny = pDist > 0.01 ? pdy / pDist : -1;
            ei.x += pnx * (142 - pDist);
            ei.y += pny * (142 - pDist);
          }
          ei.x = Math.max(WALL_PAD + ei.radius, Math.min(ARENA_W - WALL_PAD - ei.radius, ei.x));
          ei.y = Math.max(WALL_TOP + ei.radius, Math.min(ARENA_H - WALL_PAD - ei.radius, ei.y));
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const res = circleRectResolve(ei.x, ei.y, ei.radius + 2, obs, rs.animTime);
            ei.x = res.x;
            ei.y = res.y;
          }
        }
      }

      if (spotMod?.id === 'orb_rain') {
        spawnBerriesAt(ARENA_W / 2, ARENA_H / 2, 3, false);
      }

      resetPooledDomLayers();
      waveKeyCounterRef.current += 1;
      lastRenderedEnemyIdsRef.current = rs.enemies.map((e) => e.id).join(',');
      lastRenderedPortalOpenRef.current = false;
      setActiveWaveMeta({
        waveKey: waveKeyCounterRef.current,
        enemies: toEnemySnapshots(rs.enemies),
        obstacles: [...rs.obstacles],
        portalOpen: false,
        room: roomNum,
        sagaId: saga.id,
      });

      rs.enemiesTotal = rs.enemies.length;
      const activeSynsNow = getActiveBoostSynergies(p.upgradeCounts).map((s) => s.id);
      const curCharObj = activeStageRef.current.char;
      const curStObj = curCharObj.stages[rs.stageIndex] || curCharObj.stages[0];
      const nextStObj = curCharObj.stages[rs.stageIndex + 1] || null;
      const activeLoadoutNow = rs.runLoadout;
      const activeMovesetNow = warriorMovesetRef.current;
      const hasDiscountNow = rs.activeTempBuffs.some(
        (b) => b.kind === 'ki_charge_discount' && b.remainingSec > 0 && b.remainingRooms > 0
      );
      setHudState((prev) => ({
        ...prev,
        sagaId: saga.id,
        room: roomNum,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: p.shieldCharges,
        portalOpen: false,
        enemiesLeft: rs.enemies.length,
        enemiesTotal: rs.enemiesTotal,
        activeSynergyIds: activeSynsNow,
        bossName: isBossRoom ? rs.enemies[0]?.name || '' : '',
        bossStage: isBossRoom ? rs.enemies[0]?.stageName || '' : '',
        bossMove: isBossRoom ? rs.enemies[0]?.signature.moveName || '' : '',
        bossHp: isBossRoom ? rs.enemies[0]?.hp || 0 : 0,
        bossMaxHp: isBossRoom ? rs.enemies[0]?.maxHp || 0 : 0,
        bossPhase2: false,
        bannerText: rs.bannerText,
        stageIndex: rs.stageIndex,
        stageName: curStObj?.phase || prev.stageName,
        nextStageName: nextStObj?.phase || '',
        evolutionKi: Math.round(rs.evolutionKi),
        evolutionReady: rs.evolutionReady,
        isTransforming: rs.transformTimer > 0,
        transformLabel: rs.transformLabel,
        evolutionMastery: rs.evolutionMastery,
        towerTimeLeft: Math.ceil(rs.towerTimeLeft),
        towerTimeLimit: rs.towerTimeLimit,
        towerTimedExpired: rs.towerTimedExpired,
        dashReadyPct: 100,
        dashCdLeft: 0,
        justDodgeReady: true,
        justDodgeReadyPct: 100,
        justDodgeCdLeft: 0,
        justDodgeEmpowered: false,
        justDodgeReadyAlert: false,
        ultimateCharge: Math.round(p.ultimateCharge),
        ultimateName: activeLoadoutNow?.ultimate.name || activeMovesetNow.ultimate.name,
        ultimateEffect: activeLoadoutNow?.ultimate.effect || activeMovesetNow.ultimate.effect,
        basicName: activeLoadoutNow?.physical.name || activeMovesetNow.physical.name,
        isChargingKi: false,
        specialCharge: Math.round(p.specialCharge),
        specialName: activeLoadoutNow?.special.name || activeMovesetNow.special.name,
        isJustDodging: false,
        petBoostLabel: equippedPetRef.current
          ? `🐾 ${equippedPetRef.current.name}`
          : '',
        petReady: petStateRef.current.cooldownTimer <= 0,
        petCdLeft: Number(Math.max(0, petStateRef.current.cooldownTimer).toFixed(1)),
        terrainComboKind: null,
        towerModNotice: rs.towerModNotice,
        obstacleNotice: null,
        playerTerrainStatus: rs.playerTerrainStatus,
        activeTempBuffs: rs.activeTempBuffs.map((b) => ({
          id: b.id,
          icon: b.icon,
          title: b.title,
          remainingSec: Math.ceil(b.remainingSec),
          remainingRooms: b.remainingRooms,
          accent: b.accent,
        })),
        expiredBuffTitle: rs.expiredBuffNotice?.title || null,
        encounterTag: rs.encounterIdentity?.label || '',
        encounterIcon: rs.encounterIdentity?.icon || '',
        encounterAccent: rs.encounterIdentity?.accent || '#38BDF8',
        specialThreshold: hasDiscountNow ? 22 : 35,
        dailyTrainingBadge:
          rs.dailyTrainingBonus?.active && roomNum === rs.startWave
            ? rs.dailyTrainingBonus.shortBadge
            : null,
        spotModifier: spotMod
          ? {
              label: spotMod.label,
              shortRule: spotMod.shortRule,
              color: spotMod.color,
            }
          : null,
        comboHits: p.comboHits,
        comboMult: p.comboMult,
        awakeningReady:
          p.awakeningTimer <= 0 &&
          p.awakeningCooldown <= 0 &&
          (p.specialCharge >= 85 ||
            p.ultimateCharge >= 85 ||
            p.hp <= p.maxHp * 0.42 ||
            rs.evolutionKi >= 85),
        awakeningActive: p.awakeningTimer > 0,
        awakeningTimeLeft: Math.max(0, Number(p.awakeningTimer.toFixed(1))),
        almostPerfectStreak: p.almostPerfectStreak,
        weatherKind: rs.weatherKind,
        isDailySeedRun: rs.isDailySeedRun,
        goldenChestTimeLeft: Math.ceil(
          rs.enemies.find((e) => e.isGoldenChest && e.hp > 0)?.goldenEscapeTimer || 0
        ),
        flashChallenge: rs.flashChallenge ? { ...rs.flashChallenge } : null,
      }));
    },
    [clearInputs, dailySeedInfo.weatherBias, isTorre, resetPooledDomLayers, spawnBerriesAt]
  );

  // IMPORTANT CHECKPOINT RULE:
  // Starting ANY new run (whether Wave 1 or from a saved post-boss checkpoint 26/51/76)
  // ALWAYS resets temporary run boosts to character/phase base values.
  // When entering from a checkpoint (26/51/76), the player picks 1 of 3 boosts right before entering!
  const startNewTowerRun = useCallback(
    (
      sagaIdArg = selectedSagaId,
      startWaveArg = 1,
      opts?: { dailySeed?: boolean }
    ) => {
      const saga = getSagaById(sagaIdArg);
      const startWave = Math.max(1, Math.min(TOTAL_WAVES_PER_SAGA, Math.floor(startWaveArg)));
      const cpList = isTorre ? TOWER_CHECKPOINTS : SAGA_CHECKPOINTS;
      const isCheckpointStart = !opts?.dailySeed && (cpList as readonly number[]).includes(startWave);

      unlockPvpAudio();
      clearInputs();
      enterImmersiveFullscreen(
        fullscreenRootRef.current ||
          (typeof document !== 'undefined' ? document.documentElement : null)
      );

      const u = userRef.current;
      const st = profileStage;
      const maxStageIdx = Math.max(0, st.char.stages.length - 1);
      const towerCarry = isTorre
        ? computeTowerCrossSagaCarryover(
            getNormalizedTowerProgress(u),
            getNormalizedSagaProgress(u),
            saga.id
          )
        : null;
      const sagaCarry = isTorre
        ? {
            carryoverKiPct: towerCarry?.carryoverKiPct || 0,
            carryoverDmgBonusPct: towerCarry?.carryoverDmgBonusPct || 0,
          }
        : computeCrossSagaCarryover(getNormalizedSagaProgress(u), saga.id);

      const checkpointStageIdx =
        startWave <= 1 ? 0 : getSteppedPhaseCapForWave(startWave, maxStageIdx);
      const initialStageIdx = Math.min(maxStageIdx, checkpointStageIdx);
      const initialMastery = isTorre
        ? (towerCarry?.inheritedMastery || 0) + Math.floor((startWave - 1) / 10)
        : 0;
      const initialStageObj = st.char.stages[initialStageIdx] || st.char.stages[0];
      const nextStageAfterInit = st.char.stages[initialStageIdx + 1] || null;

      const combatScaling = computePlayerCombatScaling(u);
      const pact = RISK_PACT_MAP[selectedRiskPact] || RISK_PACT_MAP.normal;
      const accSummary = computeAccessoryLoadoutSummary(u.equippedAccessories, u);
      const accStats = accSummary.totalStats;

      const weeklyPlayerHpMult = isTorre ? weeklyTowerInfo.modifier.playerMaxHpMult : 1;
      const weeklyPlayerDmgMult = isTorre ? weeklyTowerInfo.modifier.playerDmgMult : 1;
      const startMaxHp = Math.max(
        110,
        Math.round(
          (combatScaling.maxHp * 0.72 +
            initialStageIdx * 18 +
            initialMastery * 10 +
            accStats.hp) *
            pact.startMaxHpMult *
            weeklyPlayerHpMult *
            activeBloodEffects.playerMaxHpMult
        )
      );
      const baseSalasDmg =
        (16 +
          Math.max(0, combatScaling.atkWithoutFury - 24) * 0.36 +
          initialStageIdx * 4 +
          initialMastery * 2.5 +
          accStats.atk +
          accStats.kiBonus * 0.16) *
        (1 + sagaCarry.carryoverDmgBonusPct / 100) *
        weeklyPlayerDmgMult *
        activeBloodEffects.playerDmgMult;
      const startDmg = Math.round(
        baseSalasDmg *
          (combatScaling.furyActive ? 1 + combatScaling.furyAtkBonusPct / 100 : 1)
      );

      const nextPlayer = createInitialPlayerRunState(startMaxHp, startDmg);
      if (initialMastery > 0) {
        nextPlayer.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((nextPlayer.damageMult + initialMastery * 0.05).toFixed(3))
        );
        nextPlayer.critChance = Math.min(
          0.65,
          Number((nextPlayer.critChance + initialMastery * 0.015).toFixed(3))
        );
      }
      if (accStats.def > 0) {
        nextPlayer.damageReduction = Math.min(
          0.26,
          Number((nextPlayer.damageReduction + accStats.def / 100).toFixed(3))
        );
      }
      if (accStats.moveSpeedPct > 0) {
        nextPlayer.moveSpeed = Math.round(
          nextPlayer.moveSpeed * (1 + accStats.moveSpeedPct / 100)
        );
      }
      if (accStats.atkSpeedPct > 0) {
        nextPlayer.attackRate = Number(
          (nextPlayer.attackRate * (1 + accStats.atkSpeedPct / 100)).toFixed(3)
        );
      }
      if (accStats.critPct > 0) {
        nextPlayer.critChance = Math.min(
          0.65,
          Number((nextPlayer.critChance + accStats.critPct / 100).toFixed(3))
        );
      }
      if (accStats.cooldownPct > 0) {
        nextPlayer.dashCooldownMult = Math.max(
          0.55,
          Number(
            (
              nextPlayer.dashCooldownMult *
              (1 - Math.min(35, accStats.cooldownPct) / 100)
            ).toFixed(3)
          )
        );
      }
      if (accStats.roomWaveDmgPct > 0) {
        nextPlayer.damageMult = Number(
          (nextPlayer.damageMult + accStats.roomWaveDmgPct / 100).toFixed(3)
        );
      }
      if (accStats.roomHealPct > 0) {
        nextPlayer.portalHealPct = Math.min(
          0.2,
          Number((nextPlayer.portalHealPct + accStats.roomHealPct / 100).toFixed(3))
        );
      }
      if (accStats.roomShield > 0) {
        const clampedRoomShield = Math.min(1, accStats.roomShield);
        nextPlayer.shieldPerRoomCap = Math.min(
          RUN_CAPS.maxShieldPerRoomCap,
          nextPlayer.shieldPerRoomCap + clampedRoomShield
        );
        nextPlayer.shieldCharges += Math.min(2, accStats.roomShield);
      }
      if (pact.startShieldBonus > 0) {
        nextPlayer.shieldCharges += pact.startShieldBonus;
      }

      const consumedBoost = isCheckpointStart
        ? false
        : Boolean(onConsumeSalasWorkoutBoostRef.current?.());
      if (consumedBoost) {
        nextPlayer.maxHp += 25;
        nextPlayer.hp = nextPlayer.maxHp;
        nextPlayer.damageMult = Number((nextPlayer.damageMult + 0.12).toFixed(3));
        nextPlayer.shieldCharges += 1;
        nextPlayer.roomOpeningBoost = Math.min(2, nextPlayer.roomOpeningBoost + 1);
      }
      const todayBonus = getTodayTrainingSessionBonus(u);
      roomStateRef.current.dailyTrainingBonus = todayBonus;
      if (todayBonus.active && todayBonus.kiBonusPct > 0) {
        nextPlayer.specialCharge = Math.min(100, todayBonus.kiBonusPct);
        nextPlayer.ultimateCharge = Math.min(100, todayBonus.kiBonusPct);
      }
      const extraCrit =
        (isTorre ? weeklyTowerInfo.modifier.playerCritBonus : 0) +
        activeBloodEffects.playerCritBonus;
      if (extraCrit > 0) {
        nextPlayer.critChance = Math.min(
          0.75,
          Number((nextPlayer.critChance + extraCrit).toFixed(3))
        );
      }
      if (activeBloodEffects.damageReductionDelta !== 0) {
        nextPlayer.damageReduction = Math.max(
          -0.2,
          Math.min(0.45, Number((nextPlayer.damageReduction + activeBloodEffects.damageReductionDelta).toFixed(3)))
        );
      }
      const extraAura =
        (isTorre ? weeklyTowerInfo.modifier.startingAuraBonus : 0) +
        activeBloodEffects.startingAuraBonus;
      if (extraAura > 0) {
        nextPlayer.specialCharge = Math.min(100, nextPlayer.specialCharge + extraAura);
        nextPlayer.ultimateCharge = Math.min(100, nextPlayer.ultimateCharge + Math.round(extraAura * 0.6));
      }
      playerRef.current = nextPlayer;

      const equippedOrb = getAccessoryById(u.equippedAccessories?.orbId);
      const initialOrbCharges = equippedOrb
        ? equippedOrb.rarity === 'mítico'
          ? 4
          : equippedOrb.rarity === 'legendario'
          ? 3
          : 2
        : 0;
      roomStateRef.current.orbCharges = initialOrbCharges;
      roomStateRef.current.orbActiveKind = equippedOrb?.orbActiveKind || null;
      roomStateRef.current.orbActiveValue = equippedOrb?.orbActiveValue || 0;
      roomStateRef.current.orbName = equippedOrb?.name || '';
      roomStateRef.current.orbIcon = equippedOrb?.icon || '💠';

      const pet = equippedPetRef.current;
      petStateRef.current = {
        x: ARENA_W / 2 - (pet?.orbitRadius || 34),
        y: ARENA_H - 82,
        angle: Math.PI,
        cooldownTimer: pet ? Math.min(1.0, pet.cooldownSec * 0.5) : 1.0,
        castFlashTimer: 0,
        shockwaveTimer: 0,
        shockwaveX: ARENA_W / 2,
        shockwaveY: ARENA_H - 82,
      };

      const activeProgressMap = isTorre
        ? getNormalizedTowerProgress(u)
        : getNormalizedSagaProgress(u);
      roomStateRef.current.prevBestBeforeRun = Math.max(
        0,
        activeProgressMap[saga.id]?.bestWave || 0
      );
      roomStateRef.current.stairClimbProgress = 0;
      roomStateRef.current.allObstacles = [];
      roomStateRef.current.terrainContacts = [];
      roomStateRef.current.shockPads = [];
      roomStateRef.current.sagaId = saga.id;
      roomStateRef.current.startWave = startWave;
      roomStateRef.current.room = startWave;
      roomStateRef.current.riskPact = selectedRiskPact;
      roomStateRef.current.activeRoomPath = null;
      roomStateRef.current.workoutBoostActive = consumedBoost;
      roomStateRef.current.hitStopTimer = 0;
      roomStateRef.current.finisherTimer = 0;
      roomStateRef.current.finisherTriggered = false;
      roomStateRef.current.finisherIsBoss = false;
      roomStateRef.current.stageIndex = initialStageIdx;
      roomStateRef.current.evolutionMastery = initialMastery;
      roomStateRef.current.evolutionKi =
        initialStageIdx >= maxStageIdx && !isTorre
          ? 100
          : sagaCarry.carryoverKiPct;
      roomStateRef.current.evolutionReady = false;
      roomStateRef.current.transformTimer = 0;
      roomStateRef.current.transformDuration = 1.45;
      roomStateRef.current.transformTargetStage = initialStageIdx;
      roomStateRef.current.transformSwapped = false;
      roomStateRef.current.transformWaveTimer = 0;
      roomStateRef.current.transformLabel = '';
      roomStateRef.current.autoTransformDelay = 0;
      roomStateRef.current.towerModifier = null;
      roomStateRef.current.towerModNotice = null;
      roomStateRef.current.towerModNoticeTimer = 0;
      roomStateRef.current.towerTimeLeft = 0;
      roomStateRef.current.towerTimeLimit = 0;
      roomStateRef.current.towerTimedExpired = false;
      roomStateRef.current.towerClearedOnTime = false;
      setRunStageIndex(initialStageIdx);
      roomStateRef.current.runSecondaryEarned = 0;
      roomStateRef.current.runZeniEarned = 0;
      roomStateRef.current.clearedRooms = 0;
      roomStateRef.current.enemiesDefeated = 0;
      roomStateRef.current.bossesDefeatedThisRun = [];
      roomStateRef.current.totalDamageDealt = 0;
      roomStateRef.current.critHits = 0;
      roomStateRef.current.finishersCount = 0;
      roomStateRef.current.berriesCollected = 0;
      roomStateRef.current.spotModifier = null;
      roomStateRef.current.energizedPulseTimer = 0;
      roomStateRef.current.meteorStrikes = [];
      roomStateRef.current.meteorCooldown = 2.0;
      roomStateRef.current.roomTookDamage = false;
      roomStateRef.current.isDailySeedRun = Boolean(opts?.dailySeed);
      roomStateRef.current.dailyRng = opts?.dailySeed
        ? createSeededRng(`${dailySeedInfo.seedKey}_${isTorre ? 'torre' : 'salas'}`)
        : null;
      roomStateRef.current.goldenChestCaughtThisRun = 0;
      roomStateRef.current.roomDirectHitsTaken = 0;
      roomStateRef.current.roomMaxCombo = 0;
      roomStateRef.current.awakeningSealUnlockedThisRun = false;
      roomStateRef.current.lastMilestone10OfferedRoom = 0;
      roomStateRef.current.weatherKind = 'clear';
      roomStateRef.current.flashChallenge = null;
      setNewlyUnlockedSeals([]);
      setMilestone10Choices([]);
      setRunBannerQuote(
        collectionMeta.combatQuotesMuted ? '' : pickShortCombatQuote('intro', Date.now())
      );
      const freshMissions = buildQuickRunMissions(startWave);
      roomStateRef.current.missions = freshMissions;
      setRunMissions(freshMissions);
      setPathChoices([]);
      setUpgradeIsTowerBlessing(false);
      setFinisherOverlay({ active: false, isBoss: false, label: '' });
      runChestAwardedRef.current = false;
      setRunChest(null);
      setBodegaRunChest(null);
      setExitChestSummary(null);
      setBodegaExitChest(null);
      setMilestoneChestModal(null);
      setBodegaMilestoneModal(null);
      setVictoryMilestoneChest(null);
      setBodegaVictoryMilestoneChest(null);
      setRunBossDrops([]);
      setSelectedSagaId(saga.id);
      setLastClearSummary(null);
      setPauseSubView('menu');
      setLobbyDrawer('none');
      setCodexOpen(false);

      roomStateRef.current.activeTempBuffs = [];
      roomStateRef.current.expiredBuffNotice = null;
      roomStateRef.current.berries = [];
      roomStateRef.current.runLoadout = null;
      setStarterStep('physical');
      setStarterPickedSlots({});
      setStarterStepOptions(rollRoomTowerTechniques('physical', 3));
      setMilestoneStep('blessing');
      setMilestoneIs5Step(false);
      setMilestoneTempChoices([]);
      setMilestoneSwapOffer(null);

      if (isCheckpointStart) {
        const theme = getTowerBiomeTheme(startWave, saga.id);
        const isBossCp = isTorre
          ? startWave % 5 === 0
          : isTowerBossWave(startWave);
        const isRespiteCp = isTorre ? false : isTowerRespiteWave(startWave);
        const preObstacles = buildWaveObstacles(
          startWave,
          isBossCp,
          isRespiteCp,
          ARENA_W,
          ARENA_H,
          theme.hazardBias || 'balanced',
          isTorre,
          saga.order
        );
        roomStateRef.current.enemies = [];
        roomStateRef.current.obstacles = preObstacles;
        roomStateRef.current.allObstacles = [...preObstacles];
        roomStateRef.current.portalOpen = false;
        resetPooledDomLayers();
        waveKeyCounterRef.current += 1;
        lastRenderedEnemyIdsRef.current = '';
        lastRenderedPortalOpenRef.current = false;
        setActiveWaveMeta({
          waveKey: waveKeyCounterRef.current,
          enemies: [],
          obstacles: preObstacles,
          portalOpen: false,
          room: startWave,
          sagaId: saga.id,
        });
        setHudState((prev) => ({
          ...prev,
          sagaId: saga.id,
          room: startWave,
          hp: nextPlayer.hp,
          maxHp: nextPlayer.maxHp,
          shield: nextPlayer.shieldCharges,
          dashReadyPct: 100,
          dashCdLeft: 0,
          justDodgeReady: true,
          justDodgeReadyPct: 100,
          justDodgeCdLeft: 0,
          justDodgeEmpowered: false,
          justDodgeReadyAlert: false,
          ultimateCharge: 0,
          ultimateName: warriorMovesetRef.current.ultimate.name,
          ultimateEffect: warriorMovesetRef.current.ultimate.effect,
          basicName: warriorMovesetRef.current.physical.name,
          terrainComboKind: null,
          orbCharges: initialOrbCharges,
          orbName: equippedOrb?.name || '',
          orbIcon: equippedOrb?.icon || '💠',
          portalOpen: false,
          enemiesLeft: 0,
          enemiesTotal: 0,
          activeSynergyIds: [],
          activeBlessingIds: [],
          bossName: '',
          bossStage: '',
          bossMove: '',
          bossHp: 0,
          bossMaxHp: 0,
          bossPhase2: false,
          runSecondaryEarned: 0,
          bannerText: '',
          stageIndex: initialStageIdx,
          stageName: initialStageObj.phase,
          nextStageName: nextStageAfterInit?.phase || '',
          evolutionKi: Math.round(roomStateRef.current.evolutionKi),
          evolutionReady: roomStateRef.current.evolutionReady,
          isTransforming: false,
          transformLabel: '',
          evolutionMastery: initialMastery,
          towerTimeLeft: 0,
          towerTimeLimit: 0,
          towerTimedExpired: false,
          towerModNotice: null,
          obstacleNotice: null,
          isChargingKi: false,
          specialCharge: 0,
          specialName: warriorMovesetRef.current.special.name,
          isJustDodging: false,
          petBoostLabel: equippedPetRef.current
            ? `🐾 ${equippedPetRef.current.name}`
            : '',
          petReady: true,
          petCdLeft: 0,
          activeTempBuffs: [],
          expiredBuffTitle: null,
          encounterTag: '',
          encounterIcon: '',
          encounterAccent: '#38BDF8',
          specialThreshold: 35,
          playerTerrainStatus: {
            wet: false,
            sinking: false,
            sinkingPct: 0,
            burning: false,
            slidingIce: false,
          },
          comboHits: 0,
          comboMult: 1,
          awakeningReady: false,
          awakeningActive: false,
          awakeningTimeLeft: 0,
          almostPerfectStreak: 0,
          weatherKind: 'clear',
          isDailySeedRun: Boolean(opts?.dailySeed),
          goldenChestTimeLeft: 0,
          flashChallenge: null,
        }));
        setCheckpointBoostChoices(
          rollSalasUpgradeChoices(nextPlayer, 3, pact.rarityBoost)
        );
        setScreen('CHECKPOINT_BOOST_PICK');
        return;
      }

      setCheckpointBoostChoices([]);
      setScreen('STARTER_LOADOUT_PICK');
    },
    [
      clearInputs,
      collectionMeta.combatQuotesMuted,
      dailySeedInfo.seedKey,
      enterImmersiveFullscreen,
      isTorre,
      profileStage,
      resetPooledDomLayers,
      selectedRiskPact,
      selectedSagaId,
    ]
  );

  const handlePickStarterLoadout = useCallback(
    (loadout: RunAttackLoadout) => {
      clearInputs();
      unlockPvpAudio();
      triggerCombatHaptic(16);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      rs.runLoadout = loadout;
      setStarterStepOptions([]);
      setStarterPickedSlots({});
      setHudState((prev) => ({
        ...prev,
        basicName: loadout.physical.name,
        specialName: loadout.special.name,
        ultimateName: loadout.ultimate.name,
        ultimateEffect: loadout.ultimate.effect,
      }));
      setScreen('PLAYING');
      spawnRoom(rs.startWave, rs.sagaId);
    },
    [clearInputs, spawnRoom]
  );

  const handleSelectStarterStepOption = useCallback(
    (tech: RoomTowerTechniqueDef) => {
      unlockPvpAudio();
      triggerCombatHaptic(10);
      const nextPicked: Partial<Record<RunAttackSlot, RoomTowerTechniqueDef>> = {
        ...starterPickedSlots,
        [starterStep]: tech,
      };
      setStarterPickedSlots(nextPicked);

      if (starterStep === 'physical') {
        playRoomTowerSound('upgrade', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        setStarterStep('special');
        setStarterStepOptions(rollRoomTowerTechniques('special', 3));
        return;
      }
      if (starterStep === 'special') {
        playRoomTowerSound('upgrade', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        setStarterStep('ultimate');
        setStarterStepOptions(rollRoomTowerTechniques('ultimate', 3));
        return;
      }

      const basicTech = nextPicked.physical || rollRoomTowerTechniques('physical', 1)[0];
      const specTech = nextPicked.special || rollRoomTowerTechniques('special', 1)[0];
      const ultTech = tech;
      handlePickStarterLoadout({
        setId: `seq_${basicTech.id}_${specTech.id}_${ultTech.id}`,
        setLabel: 'Arsenal Elegido',
        styleTag: `${basicTech.styleTag} · ${ultTech.styleTag}`,
        accentColor: ultTech.accentColor || '#FACC15',
        animeLabel: `${basicTech.anime} · ${ultTech.anime}`,
        physical: basicTech,
        special: specTech,
        ultimate: ultTech,
      });
    },
    [handlePickStarterLoadout, starterPickedSlots, starterStep]
  );

  const handleJumpStarterStep = useCallback(
    (targetSlot: RunAttackSlot) => {
      if (targetSlot === starterStep) return;
      const excludeName = starterPickedSlots[targetSlot]?.name;
      setStarterStep(targetSlot);
      setStarterStepOptions(
        rollRoomTowerTechniques(targetSlot, 3, excludeName ? [excludeName] : [])
      );
    },
    [starterPickedSlots, starterStep]
  );

  const handlePickCheckpointBoost = useCallback(
    (choice: RunUpgradeDef) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });

      const rs = roomStateRef.current;
      const p = playerRef.current;
      p.upgradeCounts[choice.id] = (p.upgradeCounts[choice.id] || 0) + 1;
      choice.apply(p);

      const consumedNow = Boolean(onConsumeSalasWorkoutBoostRef.current?.());
      if (consumedNow) {
        p.maxHp += 25;
        p.hp = Math.min(p.maxHp, p.hp + 25);
        p.damageMult = Number((p.damageMult + 0.12).toFixed(3));
        p.shieldCharges += 1;
        p.roomOpeningBoost = Math.min(2, p.roomOpeningBoost + 1);
        rs.workoutBoostActive = true;
      }

      const activeSyns = getActiveBoostSynergies(p.upgradeCounts);
      if (activeSyns.length > 0) {
        advanceRunMission('m_synergy', 1);
      }
      setHudState((prev) => ({
        ...prev,
        hp: Math.round(p.hp),
        maxHp: Math.round(p.maxHp),
        shield: p.shieldCharges,
        activeSynergyIds: activeSyns.map((s) => s.id),
      }));
      onDiscoverRoomCodexRef.current?.(
        [choice.id],
        activeSyns.map((s) => s.id)
      );

      setCheckpointBoostChoices([]);
      setStarterStep('physical');
      setStarterPickedSlots({});
      setStarterStepOptions(rollRoomTowerTechniques('physical', 3));
      setScreen('STARTER_LOADOUT_PICK');
    },
    [advanceRunMission]
  );

  const handleRoomClearedTransition = useCallback(() => {
    const rs = roomStateRef.current;
    if (rs.roomHandledClear) return;
    rs.roomHandledClear = true;

    const p = playerRef.current;
    if (p.portalHealPct > 0 && p.hp > 0) {
      const rawPortalHeal = Math.max(4, Math.round(p.maxHp * p.portalHealPct));
      const portalHeal = isTorre
        ? Math.max(2, Math.round(rawPortalHeal * 0.55))
        : rawPortalHeal;
      p.hp = Math.min(p.maxHp, p.hp + portalHeal);
    }

    const clearedRoom = rs.room;
    const isRespiteWave = isTorre ? false : isTowerRespiteWave(clearedRoom);
    if (!isRespiteWave && !rs.roomTookDamage) {
      advanceRunMission('m_no_hit', 1);
    }
    if (!isRespiteWave) {
      if (rs.roomDirectHitsTaken <= 1) {
        p.almostPerfectStreak += 1;
      } else {
        p.almostPerfectStreak = 0;
      }
    }
    let flashBonusSecondary = 0;
    if (rs.flashChallenge && rs.flashChallenge.status === 'active') {
      const fc = rs.flashChallenge;
      const succeeded =
        (fc.id === 'flash_speed' && fc.elapsedSec <= fc.timeLimitSec) ||
        (fc.id === 'flash_no_hit' && rs.roomDirectHitsTaken === 0) ||
        (fc.id === 'flash_combo' && Math.max(p.comboHits, rs.roomMaxCombo) >= fc.targetValue);
      if (succeeded) {
        fc.status = 'completed';
        flashBonusSecondary = fc.bonusSecondary;
        p.specialCharge = Math.min(100, p.specialCharge + fc.bonusSpecialPct);
      } else {
        fc.status = 'failed';
      }
    }
    const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
    const activePath = rs.activeRoomPath;
    const torreMod = rs.towerModifier;
    const timedDoneOnTime =
      isTorre && rs.towerTimeLimit > 0 && !rs.towerTimedExpired && rs.towerTimeLeft > 0;
    rs.towerClearedOnTime = timedDoneOnTime;
    const spotMod = rs.spotModifier;
    if (spotMod?.id === 'orb_rain') {
      rs.orbCharges = Math.min(6, rs.orbCharges + 1);
    }
    const weeklyBonusMult = isTorre
      ? 1 + weeklyTowerInfo.modifier.rewardBonusPct / 100
      : 1;
    const bloodBonusMult = 1 + activeBloodEffects.rewardBonusPct / 100;
    const combinedRewardMult =
      pactDef.rewardMult *
      (activePath?.rewardMult || 1) *
      (torreMod?.bonusRewardMult || 1) *
      (spotMod?.id === 'boss_overdrive' ? 1.25 : 1) *
      (rs.isDailySeedRun ? dailySeedInfo.rewardMult : 1) *
      weeklyBonusMult *
      bloodBonusMult;
    const reward = onRoomClearedRef.current(
      clearedRoom,
      rs.sagaId,
      combinedRewardMult,
      timedDoneOnTime
    ) as TowerFloorClearResult;
    rs.clearedRooms += 1;
    rs.runSecondaryEarned +=
      reward.totalSecondaryEarned +
      flashBonusSecondary +
      (spotMod?.id === 'boss_overdrive' ? 12 : 0);
    rs.runZeniEarned += Math.max(0, Number(reward.zeniEarned || 0));

    const candidateSeals: string[] = [];
    if (reward.isBossRoom) {
      if (clearedRoom >= 10) candidateSeals.push('seal_boss_10');
      if (clearedRoom >= 20) candidateSeals.push('seal_boss_20');
      if (clearedRoom >= 25) candidateSeals.push('seal_boss_25');
      if (clearedRoom >= 50) candidateSeals.push('seal_boss_50');
      if (clearedRoom >= 75) candidateSeals.push('seal_boss_75');
      if (clearedRoom >= 100) candidateSeals.push('seal_boss_100');
    }
    if (p.almostPerfectStreak >= 3) {
      candidateSeals.push('seal_almost_perfect');
    }
    if (rs.isDailySeedRun) {
      recordDailySeedProgress(userRef.current.username, clearedRoom, dailySeedInfo.goalWave);
      if (clearedRoom >= dailySeedInfo.goalWave) {
        candidateSeals.push('seal_daily_seed');
      }
    }
    if (candidateSeals.length > 0 || p.almostPerfectStreak > 0) {
      const sealRes = unlockRunSeals(userRef.current.username, candidateSeals, {
        almostPerfectStreak: p.almostPerfectStreak,
      });
      setCollectionMeta(sealRes.meta);
      if (sealRes.newlyUnlocked.length > 0) {
        setNewlyUnlockedSeals((prev) => [
          ...prev,
          ...sealRes.newlyUnlocked.filter((n) => !prev.some((x) => x.id === n.id)),
        ]);
      }
    }

    const maxStageIdx = Math.max(0, activeStageRef.current.char.stages.length - 1);
    const steppedCap = getSteppedPhaseCapForWave(clearedRoom, maxStageIdx);
    const nextRoomCap = getSteppedPhaseCapForWave(Math.min(TOTAL_WAVES_PER_SAGA, clearedRoom + 1), maxStageIdx);
    if (isTorre || rs.stageIndex < maxStageIdx) {
      const timedKiBonus = timedDoneOnTime ? 18 : 0;
      const encounterKiBonus = rs.encounterIdentity?.kiGainBonusPct || 0;
      const waveKiBonus =
        Math.round(
          (reward.isBossRoom ? 28 : 18) *
            (torreMod?.kiGainMult || 1) *
            (1 + encounterKiBonus / 100)
        ) + timedKiBonus;
      rs.evolutionKi = Math.min(100, rs.evolutionKi + waveKiBonus);
      if (
        rs.evolutionKi >= 100 &&
        (rs.stageIndex < Math.max(steppedCap, nextRoomCap) || (isTorre && clearedRoom >= 90 && rs.stageIndex >= maxStageIdx))
      ) {
        rs.evolutionReady = true;
      }
    }

    // Decrement room-based temporary buff duration and notify on expiration
    if (rs.activeTempBuffs.length > 0) {
      const stillActive: ActiveTemporaryRunBuff[] = [];
      let expiredNowTitle: string | null = null;
      for (const b of rs.activeTempBuffs) {
        const nextRooms = b.remainingRooms - 1;
        if (nextRooms <= 0 || b.remainingSec <= 0) {
          expiredNowTitle = b.title;
        } else {
          stillActive.push({ ...b, remainingRooms: nextRooms });
        }
      }
      rs.activeTempBuffs = stillActive;
      if (expiredNowTitle) {
        rs.expiredBuffNotice = {
          id: `exp_${Date.now()}`,
          title: expiredNowTitle,
          timer: 2.8,
        };
        playRoomTowerSound('buff_expire');
      }
    }
    rs.berries = [];
    rs.projectiles = [];
    rs.roomBeams = [];
    rs.roomClones = [];
    rs.roomTechAuras = [];
    rs.roomTechImpacts = [];
    rs.pendingTechCast = null;
    rs.meteorStrikes = [];
    if (isTorre && (clearedRoom % 5 === 0 || clearedRoom % 10 === 0)) {
      const mGain = clearedRoom % 10 === 0 ? 1 : 0;
      if (mGain > 0) {
        rs.evolutionMastery += mGain;
        p.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((p.damageMult + mGain * 0.05).toFixed(3))
        );
      }
    }

    if (reward.isBossRoom) {
      rs.bossesDefeatedThisRun = [...rs.bossesDefeatedThisRun, clearedRoom];
      advanceRunMission('m_boss_slayer', 1);
      playRoomTowerSound('boss_defeat', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
    } else {
      playRoomTowerSound('room_clear', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
    }

    setLastClearSummary(reward);
    if (reward.bossMilestoneDrop) {
      setRunBossDrops((prev) => [...prev, reward.bossMilestoneDrop!]);
    }
    clearInputs();

    if (clearedRoom >= TOTAL_WAVES_PER_SAGA) {
      grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'end');
      setVictoryMilestoneChest(reward.milestoneChest || null);
      setBodegaVictoryMilestoneChest(reward.bodegaMilestoneChest || null);
      const earnedBlessings = TOWER_BLESSINGS_CATALOG.filter(
        (b) => (playerRef.current.upgradeCounts[b.id] || 0) > 0
      ).map((b) => b.id);
      const finalReport = {
        sagaId: rs.sagaId,
        startWave: rs.startWave,
        reachedRoom: clearedRoom,
        clearedRooms: rs.clearedRooms,
        enemiesDefeated: rs.enemiesDefeated,
        secondaryEarned: rs.runSecondaryEarned,
        zeniEarned: rs.runZeniEarned,
        bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
        isNewPersonalRecord: clearedRoom > rs.prevBestBeforeRun,
        previousBest: rs.prevBestBeforeRun,
        activeBlessingIds: earnedBlessings,
        totalDamageDealt: rs.totalDamageDealt,
        critHits: rs.critHits,
        finishersCount: rs.finishersCount,
        berriesCollected: rs.berriesCollected,
        peakSingleHit: p.peakSingleHit,
        maxComboHits: p.maxComboHits,
        maxComboMult: p.maxComboMult,
        bestJustDodgeHpPct: p.bestJustDodgeHpPct,
        goldenChestCaught: rs.goldenChestCaughtThisRun,
        almostPerfectStreak: p.almostPerfectStreak,
        isDailySeedRun: rs.isDailySeedRun,
      };
      if (!collectionMeta.combatQuotesMuted) {
        setRunBannerQuote(pickShortCombatQuote('victory', clearedRoom));
      }
      clearTransientArenaState();
      setRunReport(finalReport);
      setScreen('SAGA_VICTORY');
      return;
    }

    const isMilestone5 = clearedRoom % 5 === 0;
    if (isMilestone5) {
      const slots: RunAttackSlot[] = ['physical', 'special', 'ultimate'];
      const tempSlot = slots[Math.floor(Math.random() * slots.length)];
      const swapSlot = slots[Math.floor(Math.random() * slots.length)];
      const loadout = rs.runLoadout;
      const curMoves = warriorMovesetRef.current;
      const curCandidate: RunTechniqueCandidate =
        loadout?.[swapSlot] || {
          id: `cur_${swapSlot}`,
          slot: swapSlot,
          name: curMoves[swapSlot].name,
          effect: curMoves[swapSlot].effect,
          dmgPct: 100,
          styleTag: curMoves.styleLabel,
          anime: activeStageRef.current.char.anime,
          accentColor: curMoves.accentColor,
          charId: activeStageRef.current.char.id,
        };
      const rolledCandidate = rollTechniqueSwapCandidate(
        swapSlot,
        curCandidate.name,
        clearedRoom,
        curCandidate.charId
      );
      setMilestoneSwapOffer({
        slot: swapSlot,
        current: curCandidate,
        candidate: rolledCandidate,
      });
      setMilestoneTempChoices(
        rollTemporaryRunBuffChoices(3, Boolean(equippedPetRef.current), tempSlot)
      );
      setMilestoneIs5Step(true);
      setMilestoneStep('temp_buff');
    } else {
      setMilestoneSwapOffer(null);
      setMilestoneTempChoices([]);
      setMilestoneIs5Step(false);
      setMilestoneStep('blessing');
    }

    const isBlockOrTowerReward = isTorre && clearedRoom % 5 === 0;
    if (isBlockOrTowerReward) {
      setUpgradeIsTowerBlessing(true);
      setUpgradeChoices(rollTowerBlessingChoices(playerRef.current.upgradeCounts, 3));
    } else {
      setUpgradeIsTowerBlessing(false);
      const useRarityBoost = Boolean(pactDef.rarityBoost || activePath?.rarityBoost);
      setUpgradeChoices(rollSalasUpgradeChoices(playerRef.current, 3, useRarityBoost));
    }
    if (reward.bodegaMilestoneChest) {
      setMilestoneFlashKey((k) => k + 1);
      setBodegaMilestoneModal({
        chest: reward.bodegaMilestoneChest,
        resumeTo: 'UPGRADE_PICK',
      });
    } else if (reward.milestoneChest) {
      setMilestoneFlashKey((k) => k + 1);
      setMilestoneChestModal({
        chest: reward.milestoneChest,
        resumeTo: 'UPGRADE_PICK',
      });
    }
    setScreen('UPGRADE_PICK');
  }, [
    advanceRunMission,
    clearInputs,
    clearTransientArenaState,
    collectionMeta.combatQuotesMuted,
    dailySeedInfo.goalWave,
    dailySeedInfo.rewardMult,
    grantRunChestOnce,
    isTorre,
  ]);

  const proceedToPathOrNextRoom = useCallback(
    (nextRoom: number) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      rs.activeRoomPath = null;
      const shouldOfferTwoPaths =
        nextRoom % 3 === 0 &&
        nextRoom % 5 !== 0 &&
        nextRoom < TOTAL_WAVES_PER_SAGA &&
        p.hp > 0 &&
        pactDef.id !== undefined;
      if (shouldOfferTwoPaths) {
        setPathChoices(buildRoomPathPair(nextRoom, isTorre));
        setScreen('PATH_CHOICE');
        return;
      }
      setScreen('PLAYING');
      spawnRoom(nextRoom, rs.sagaId);
    },
    [isTorre, spawnRoom]
  );

  const advanceAfterUpgradeModal = useCallback(() => {
    const rs = roomStateRef.current;
    const p = playerRef.current;
    setMilestoneSwapOffer(null);
    setMilestoneTempChoices([]);
    setMilestoneIs5Step(false);
    setMilestoneStep('blessing');
    setHudState((prev) => ({
      ...prev,
      basicName: rs.runLoadout?.physical.name || prev.basicName,
      specialName: rs.runLoadout?.special.name || prev.specialName,
      ultimateName: rs.runLoadout?.ultimate.name || prev.ultimateName,
      ultimateEffect: rs.runLoadout?.ultimate.effect || prev.ultimateEffect,
    }));

    const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
    if (
      rs.room % 10 === 0 &&
      rs.room < TOTAL_WAVES_PER_SAGA &&
      p.hp > 0 &&
      rs.lastMilestone10OfferedRoom !== rs.room
    ) {
      rs.lastMilestone10OfferedRoom = rs.room;
      setMilestone10Choices([...MILESTONE_10_CHEST_OPTIONS]);
      setScreen('MILESTONE_10_CHEST');
      return;
    }
    proceedToPathOrNextRoom(nextRoom);
  }, [proceedToPathOrNextRoom]);

  const handlePickMilestone10Chest = useCallback(
    (opt: Milestone10ChestOption) => {
      unlockPvpAudio();
      triggerCombatHaptic(16);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      const p = playerRef.current;
      if (opt.healPct > 0) {
        p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * opt.healPct));
      }
      if (opt.shieldBonus > 0) {
        p.shieldCharges += opt.shieldBonus;
      }
      if (opt.dmgMultAdd > 0) {
        p.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((p.damageMult + opt.dmgMultAdd).toFixed(3))
        );
      }
      if (opt.kiGain > 0) {
        p.specialCharge = Math.min(100, p.specialCharge + opt.kiGain);
      }
      rs.runSecondaryEarned += opt.bonusSecondary;
      setMilestone10Choices([]);
      setHudState((prev) => ({
        ...prev,
        hp: Math.round(p.hp),
        shield: p.shieldCharges,
        specialCharge: Math.round(p.specialCharge),
        runSecondaryEarned: rs.runSecondaryEarned,
      }));
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
      proceedToPathOrNextRoom(nextRoom);
    },
    [proceedToPathOrNextRoom]
  );

  const handleStartDailySeedRun = useCallback(() => {
    startNewTowerRun(dailySeedInfo.sagaId, 1, { dailySeed: true });
  }, [dailySeedInfo.sagaId, startNewTowerRun]);

  const handlePickTempBuffStep = useCallback((buff: TemporaryRunBuffDef) => {
    unlockPvpAudio();
    triggerCombatHaptic(10);
    playRoomTowerSound('upgrade', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
    const rs = roomStateRef.current;
    const filtered = rs.activeTempBuffs.filter((b) => b.kind !== buff.kind);
    rs.activeTempBuffs = [
      ...filtered,
      {
        ...buff,
        remainingSec: buff.durationSec,
        remainingRooms: buff.durationRooms,
      },
    ].slice(0, 3);
    setHudState((prev) => ({
      ...prev,
      activeTempBuffs: rs.activeTempBuffs.map((b) => ({
        id: b.id,
        icon: b.icon,
        title: b.title,
        remainingSec: Math.ceil(b.remainingSec),
        remainingRooms: b.remainingRooms,
        accent: b.accent,
      })),
      specialThreshold: rs.activeTempBuffs.some(
        (b) => b.kind === 'ki_charge_discount' && b.remainingSec > 0 && b.remainingRooms > 0
      )
        ? 22
        : 35,
    }));
    setMilestoneTempChoices([]);
    setMilestoneStep('blessing');
  }, []);

  const handlePickUpgradeChoice = useCallback(
    (choice: RunUpgradeDef) => {
      unlockPvpAudio();
      triggerCombatHaptic(12);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      const p = playerRef.current;
      p.upgradeCounts[choice.id] = (p.upgradeCounts[choice.id] || 0) + 1;
      choice.apply(p);

      const maybeBlessing = choice as Partial<TowerBlessingDef>;
      if (isTorre && maybeBlessing.masteryBonus !== undefined) {
        const mBonus = Math.max(0, maybeBlessing.masteryBonus || 0);
        if (mBonus > 0) {
          rs.evolutionMastery += mBonus;
          p.damageMult = Math.min(
            RUN_CAPS.maxDamageMult,
            Number((p.damageMult + mBonus * 0.04).toFixed(3))
          );
        }
        if ((maybeBlessing.healPct || 0) > 0 && p.hp > 0) {
          p.hp = Math.min(p.maxHp, p.hp + Math.round(p.maxHp * (maybeBlessing.healPct || 0)));
        }
        if ((maybeBlessing.evolutionKiGrant || 0) > 0) {
          rs.evolutionKi = Math.min(100, rs.evolutionKi + (maybeBlessing.evolutionKiGrant || 0));
          if (rs.evolutionKi >= 100) {
            rs.evolutionReady = true;
          }
        }
      }

      const activeSyns = getActiveBoostSynergies(p.upgradeCounts);
      const activeBlessingsNow = TOWER_BLESSINGS_CATALOG.filter(
        (b) => (p.upgradeCounts[b.id] || 0) > 0
      ).map((b) => b.id);
      if (activeSyns.length > 0) {
        advanceRunMission('m_synergy', 1);
      }
      setHudState((prev) => ({
        ...prev,
        activeSynergyIds: activeSyns.map((s) => s.id),
        activeBlessingIds: activeBlessingsNow,
        evolutionMastery: rs.evolutionMastery,
        evolutionKi: Math.round(rs.evolutionKi),
        evolutionReady: rs.evolutionReady,
      }));
      onDiscoverRoomCodexRef.current?.(
        [choice.id],
        activeSyns.map((s) => s.id)
      );

      if (milestoneIs5Step && milestoneSwapOffer) {
        setMilestoneStep('tech_swap');
        return;
      }
      advanceAfterUpgradeModal();
    },
    [advanceAfterUpgradeModal, advanceRunMission, isTorre, milestoneIs5Step, milestoneSwapOffer]
  );

  const handleResolveTechSwap = useCallback(
    (decision: 'keep' | 'equip') => {
      unlockPvpAudio();
      triggerCombatHaptic(12);
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const rs = roomStateRef.current;
      if (decision === 'equip' && milestoneSwapOffer && rs.runLoadout) {
        rs.runLoadout = {
          ...rs.runLoadout,
          [milestoneSwapOffer.slot]: milestoneSwapOffer.candidate,
        };
      }
      advanceAfterUpgradeModal();
    },
    [advanceAfterUpgradeModal, milestoneSwapOffer]
  );

  const handleChooseRoomPath = useCallback(
    (path: RoomPathOption) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const p = playerRef.current;
      if (path.healPct > 0 && p.hp > 0) {
        const healAmt = Math.max(4, Math.round(p.maxHp * path.healPct));
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
      }
      if (path.grantShield > 0) {
        p.shieldCharges += path.grantShield;
      }
      roomStateRef.current.activeRoomPath = path;
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, roomStateRef.current.room + 1);
      setPathChoices([]);
      setScreen('PLAYING');
      spawnRoom(nextRoom, roomStateRef.current.sagaId);
    },
    [spawnRoom]
  );

  const handleRespiteChoice = useCallback(
    (mode: 'heal' | 'focus') => {
      unlockPvpAudio();
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const healMult = 1 + p.respiteBonusPct;
      if (mode === 'heal') {
        const healAmt = Math.round(p.maxHp * 0.32 * healMult);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
      } else {
        const healAmt = Math.round(p.maxHp * 0.14 * healMult);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        const step = p.damageMult > 1.4 ? 0.06 : 0.09;
        p.damageMult = Math.min(
          RUN_CAPS.maxDamageMult,
          Number((p.damageMult + step).toFixed(3))
        );
      }
      const pactDef = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const reward = onRoomClearedRef.current(rs.room, rs.sagaId, pactDef.rewardMult);
      rs.clearedRooms += 1;
      rs.runSecondaryEarned += reward.totalSecondaryEarned;
      rs.runZeniEarned += Math.max(0, Number(reward.zeniEarned || 0));
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      if (reward.bodegaMilestoneChest) {
        setMilestoneFlashKey((k) => k + 1);
        setBodegaMilestoneModal({
          chest: reward.bodegaMilestoneChest,
          resumeTo: 'NEXT_ROOM',
        });
        return;
      }
      if (reward.milestoneChest) {
        setMilestoneFlashKey((k) => k + 1);
        setMilestoneChestModal({
          chest: reward.milestoneChest,
          resumeTo: 'NEXT_ROOM',
        });
        return;
      }
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
      setScreen('PLAYING');
      spawnRoom(nextRoom, rs.sagaId);
    },
    [spawnRoom]
  );

  const findConeTargetEnemy = useCallback(
    (p: PlayerRunState, enemies: RoomEnemy[]): RoomEnemy | null =>
      findBestConeTarget(
        p,
        enemies,
        roomStateRef.current.obstacles,
        roomStateRef.current.animTime
      ),
    []
  );

  const getActiveMoveDirection = useCallback((p: PlayerRunState) => {
    if (joyRef.current.active && Math.hypot(joyRef.current.dx, joyRef.current.dy) > 0.1) {
      const mag = Math.hypot(joyRef.current.dx, joyRef.current.dy);
      return { x: joyRef.current.dx / mag, y: joyRef.current.dy / mag };
    }
    const keys = keysRef.current;
    let kx = 0;
    let ky = 0;
    if (keys.has('w') || keys.has('arrowup')) ky -= 1;
    if (keys.has('s') || keys.has('arrowdown')) ky += 1;
    if (keys.has('a') || keys.has('arrowleft')) kx -= 1;
    if (keys.has('d') || keys.has('arrowright')) kx += 1;
    const km = Math.hypot(kx, ky);
    if (km > 0.1) {
      return { x: kx / km, y: ky / km };
    }
    const fallbackAng = p.lastUsefulAimAngle ?? p.facingAngle;
    return { x: Math.cos(fallbackAng), y: Math.sin(fallbackAng) };
  }, []);

  const pushTechImpact = useCallback(
    (
      x: number,
      y: number,
      radius: number,
      color: string,
      coreColor: string,
      kind: RoomTechImpact['kind'],
      angle = 0,
      maxLife = 0.34
    ) => {
      const rs = roomStateRef.current;
      rs.roomTechImpacts.push({
        id: nextEnemyIdRef.current++,
        x,
        y,
        radius,
        color,
        coreColor,
        kind,
        life: maxLife,
        maxLife,
        angle,
      });
      if (rs.roomTechImpacts.length > 14) {
        rs.roomTechImpacts.shift();
      }
    },
    []
  );

  const registerPlayerComboHit = useCallback(
    (p: PlayerRunState, rs: typeof roomStateRef.current, dmg: number) => {
      p.comboHits += 1;
      p.comboTimer = 4.2;
      const nextMult: 1 | 2 | 3 | 5 =
        p.comboHits >= 24 ? 5 : p.comboHits >= 14 ? 3 : p.comboHits >= 6 ? 2 : 1;
      p.comboMult = nextMult;
      p.maxComboHits = Math.max(p.maxComboHits, p.comboHits);
      p.maxComboMult = Math.max(p.maxComboMult, nextMult) as 1 | 2 | 3 | 5;
      rs.roomMaxCombo = Math.max(rs.roomMaxCombo, p.comboHits);
      p.peakSingleHit = Math.max(p.peakSingleHit, Math.round(dmg));
      if (rs.flashChallenge?.id === 'flash_combo' && rs.flashChallenge.status === 'active') {
        rs.flashChallenge.progressValue = Math.max(rs.flashChallenge.progressValue, p.comboHits);
      }
      const comboSpecialBonus = nextMult === 5 ? 2.6 : nextMult === 3 ? 1.6 : nextMult === 2 ? 0.8 : 0;
      if (comboSpecialBonus > 0) {
        p.specialCharge = Math.min(100, p.specialCharge + comboSpecialBonus);
      }
    },
    []
  );

  const computeEnemyIncomingDamage = useCallback(
    (
      e: RoomEnemy,
      rawDmg: number,
      shieldBreakPower: number,
      rs: typeof roomStateRef.current
    ): number => {
      if ((e.bossShieldHits || 0) > 0) {
        e.bossShieldHits = Math.max(0, (e.bossShieldHits || 0) - shieldBreakPower);
        if (e.bossShieldHits <= 0) {
          e.punishTimer = Math.max(e.punishTimer, 1.4);
          e.staggerTimer = Math.max(e.staggerTimer || 0, 0.9);
          rs.shakeTimer = Math.max(rs.shakeTimer, 0.22);
          pushCappedFloat(rs.floats, {
            x: e.x,
            y: e.y - e.radius - 24,
            text: '💥 ¡ESCUDO ROTO!',
            color: '#FACC15',
            life: 0.95,
            vy: 32,
          });
        }
        return Math.max(4, Math.round(rawDmg * 0.55));
      }
      return rawDmg;
    },
    []
  );

  const grantSpecialChargeFromDamage = useCallback(
    (p: PlayerRunState, rs: typeof roomStateRef.current, hitDmg: number, enemyMaxHp: number) => {
      const specThreshold = hasTempBuff('ki_charge_discount') ? 22 : 35;
      const specSurgeMult = hasTempBuff('special_rapid_surge') ? 1.55 : 1;
      const spotKiMult = rs.spotModifier?.kiGainMult ?? 1;
      const prevSpec = p.specialCharge;
      const specGain =
        (Math.min(
          26,
          Math.max(4, (hitDmg / Math.max(18, enemyMaxHp)) * 42 + 4.5) * specSurgeMult + 2.5
        )) * spotKiMult;
      p.specialCharge = Math.min(100, p.specialCharge + specGain);
      if (prevSpec < specThreshold && p.specialCharge >= specThreshold) {
        pushCappedFloat(rs.floats, {
          x: p.x,
          y: p.y - 30,
          text: '⚡ ¡ESPECIAL READY!',
          color: '#34D399',
          life: 0.8,
          vy: 26,
        });
      }
    },
    [hasTempBuff]
  );

  const executeTechniqueRelease = useCallback(
    (
      slot: 'physical' | 'special' | 'ultimate',
      tech: RoomTowerTechniqueDef,
      rawDmgInput: number,
      isCrit: boolean,
      chargeRatio: number,
      applyChill = 0,
      aoeRadiusOverride = 0
    ) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const projVis = playerProjVisualRef.current;
      const firstRoomBonusMult =
        rs.room === rs.startWave && rs.dailyTrainingBonus?.active
          ? 1 + rs.dailyTrainingBonus.firstRoomDmgPct / 100
          : 1;
      const awakeningDmgMult = p.awakeningTimer > 0 ? 1.28 : 1;
      const comboDmgMult =
        p.comboMult === 5 ? 1.18 : p.comboMult === 3 ? 1.1 : p.comboMult === 2 ? 1.05 : 1;
      const dmg = Math.max(
        8,
        Math.round(rawDmgInput * firstRoomBonusMult * awakeningDmgMult * comboDmgMult)
      );
      const ang = p.facingAngle;
      const streakImpact = getStreakImpactVisual(
        userRef.current.equippedCosmetics?.streakImpactId
      );
      const accent =
        streakImpact?.color ||
        (isCrit && slot === 'physical' ? '#FACC15' : tech.accentColor);
      const coreCol = streakImpact?.coreColor || tech.coreColor || '#FFFFFF';
      const hasBounceTemp = slot === 'physical' && hasTempBuff('basic_burst_bounce');
      const hasRapidSurge = slot === 'special' && hasTempBuff('special_rapid_surge');
      const beamClipLen = rayClipToSolidObstacles(
        p.x,
        p.y,
        ang,
        Math.max(190, tech.beamLength),
        rs.obstacles,
        rs.animTime
      );

      // 1. Beams (Kamehameha sky-blue/white wave, Final Flash twin rails, Cero Oscuras, Makankosappo)
      if (
        tech.visualPattern === 'kamehameha_beam' ||
        tech.visualPattern === 'twin_rail_beam'
      ) {
        const beamLife = slot === 'ultimate' ? 0.92 : slot === 'special' ? 0.72 : 0.38;
        const beamW = tech.beamWidth * (slot === 'ultimate' ? 1.15 : 1);
        const beamObj: RoomBeamEffect = {
          id: nextEnemyIdRef.current++,
          x: p.x + Math.cos(ang) * 16,
          y: p.y + Math.sin(ang) * 16,
          angle: ang,
          length: beamClipLen,
          width: beamW,
          color: accent,
          coreColor: coreCol,
          visualPattern: tech.visualPattern,
          life: beamLife,
          maxLife: beamLife,
          dmg,
          hitEnemyIds: new Set(),
          slot,
          isCrit,
          impactKind: tech.impactKind,
        };
        rs.roomBeams.push(beamObj);
        if (rs.roomBeams.length > 6) rs.roomBeams.shift();

        // Instant piercing line check across beam trajectory
        for (const e of rs.enemies) {
          if (e.hp <= 0) continue;
          const distToRay = distPointToRaySegment(p.x, p.y, ang, beamClipLen, e.x, e.y);
          if (distToRay <= e.radius + beamW * 0.72) {
            beamObj.hitEnemyIds.add(e.id);
            const hasSyn =
              slot === 'special' &&
              (e.burnTimer > 0 || e.chillTimer > 0 || e.poisonStacks > 0 || (e.markedTimer || 0) > 0);
            const rawBeamDmg = Math.max(
              12,
              Math.round(dmg * (e.behavior === 'boss' ? 0.92 : 1) * (hasSyn ? 1.25 : 1))
            );
            const hitDmg = computeEnemyIncomingDamage(
              e,
              rawBeamDmg,
              slot === 'ultimate' ? 2 : 1,
              rs
            );
            e.hp = Math.max(0, e.hp - hitDmg);
            rs.totalDamageDealt += hitDmg;
            if (isCrit) rs.critHits += 1;
            registerPlayerComboHit(p, rs, hitDmg);
            e.hitFlashTimer = 0.24;
            if (applyChill > 0) e.chillTimer = Math.max(e.chillTimer, applyChill);
            if (slot === 'physical') grantSpecialChargeFromDamage(p, rs, hitDmg, e.maxHp);
            if ((slot === 'special' || slot === 'ultimate') && e.hp <= 0) {
              advanceRunMission('m_dash_kills', 1);
            }
            pushTechImpact(e.x, e.y, beamW * 1.45, accent, coreCol, tech.impactKind, ang, 0.36);
            pushCappedFloat(rs.floats, {
              x: e.x,
              y: e.y - e.radius - 8,
              text: hasSyn ? `🔗 ¡SINERGIA! ${hitDmg}` : isCrit ? `⚡ CRIT ${hitDmg}!` : `🌊 ${hitDmg}`,
              color: hasSyn ? '#5EEAD4' : accent,
              life: 0.68,
              vy: 30,
            });
          }
        }
        const tipX = p.x + Math.cos(ang) * beamClipLen;
        const tipY = p.y + Math.sin(ang) * beamClipLen;
        pushTechImpact(tipX, tipY, beamW * 1.65, accent, coreCol, tech.impactKind, ang, 0.38);
      } else if (tech.visualPattern === 'shadow_clones') {
        // 2. Real 3D Articulated Shadow Clones / Summon Fighters
        const cloneTotal = Math.min(8, Math.max(2, tech.cloneCount + (slot === 'ultimate' ? 1 : 0)));
        const aliveList = rs.enemies.filter((e) => e.hp > 0);
        const cloneLife = slot === 'ultimate' ? 1.24 : slot === 'special' ? 0.96 : 0.72;
        const perCloneDmg = Math.max(12, Math.round(dmg / Math.max(1.35, cloneTotal * 0.62)));
        for (let c = 0; c < cloneTotal; c += 1) {
          const targetEnemy = aliveList.length > 0 ? aliveList[c % aliveList.length] : null;
          const ringAng = ang + ((c - (cloneTotal - 1) / 2) * 0.75);
          const spawnX = Math.max(WALL_PAD + 14, Math.min(ARENA_W - WALL_PAD - 14, p.x + Math.cos(ringAng) * 26));
          const spawnY = Math.max(WALL_TOP + 14, Math.min(ARENA_H - WALL_PAD - 14, p.y + Math.sin(ringAng) * 26));
          const tx = targetEnemy ? targetEnemy.x : Math.max(WALL_PAD + 20, Math.min(ARENA_W - WALL_PAD - 20, p.x + Math.cos(ringAng) * 145));
          const ty = targetEnemy ? targetEnemy.y : Math.max(WALL_TOP + 20, Math.min(ARENA_H - WALL_PAD - 20, p.y + Math.sin(ringAng) * 145));
          rs.roomClones.push({
            id: nextEnemyIdRef.current++,
            x: spawnX,
            y: spawnY,
            targetX: tx,
            targetY: ty,
            targetEnemyId: targetEnemy ? targetEnemy.id : null,
            angle: Math.atan2(ty - spawnY, tx - spawnX),
            color: accent,
            life: cloneLife,
            maxLife: cloneLife,
            damage: perCloneDmg,
            strikeDone: false,
            variantSeed: tech.variantSeed + c,
            slot,
          });
        }
        if (rs.roomClones.length > 8) {
          rs.roomClones.splice(0, rs.roomClones.length - 8);
        }
        pushTechImpact(p.x, p.y, 26, accent, coreCol, 'clone_poof', ang, 0.3);
      } else {
        // 3. Domain / Dragon Helix / Orbiting Petals / Crescents / Spiral Orbs / Meteors / Flurries
        if (
          tech.visualPattern === 'void_domain_collapse' ||
          tech.visualPattern === 'dragon_helix_surge' ||
          tech.visualPattern === 'petal_storm_orbit'
        ) {
          const auraR = Math.max(tech.aoeRadius, aoeRadiusOverride || 120);
          const auraLife = slot === 'ultimate' ? 1.35 : slot === 'special' ? 1.05 : 0.66;
          rs.roomTechAuras.push({
            id: nextEnemyIdRef.current++,
            x: tech.visualPattern === 'dragon_helix_surge' ? p.x + Math.cos(ang) * 48 : p.x,
            y: tech.visualPattern === 'dragon_helix_surge' ? p.y + Math.sin(ang) * 48 : p.y,
            radius: auraR,
            color: accent,
            coreColor: coreCol,
            visualPattern: tech.visualPattern,
            life: auraLife,
            maxLife: auraLife,
            dmgPerTick: Math.max(10, Math.round(dmg * 0.34)),
            tickTimer: 0.16,
            angle: ang,
            followPlayer: tech.visualPattern === 'petal_storm_orbit',
            impactKind: tech.impactKind,
          });
          if (rs.roomTechAuras.length > 6) rs.roomTechAuras.shift();
        }

        const baseCount =
          slot === 'physical'
            ? Math.min(MAX_PROJECTILES_PER_BURST, RUN_CAPS.maxMultiShot, Math.max(tech.projCount, p.multiShot))
            : slot === 'special'
            ? Math.min(4, Math.max(tech.projCount, chargeRatio >= 0.8 ? 2 : 1) + (hasRapidSurge ? 1 : 0))
            : Math.min(5, Math.max(1, tech.projCount));
        const spread = Math.max(0.09, tech.spreadRad);
        const speedBase = slot === 'ultimate' ? 176 : slot === 'special' ? 198 : 182;
        const projSpeed =
          speedBase *
          tech.speedMult *
          projVis.speedMult *
          p.projSpeedMult *
          (hasBounceTemp ? 1.15 : 1);
        const isGenkidama = tech.id === 'ult_db_genkidama' || /genkidama|spirit\s*bomb/i.test(tech.name);

        for (let i = 0; i < baseCount; i += 1) {
          const offset = (i - (baseCount - 1) / 2) * spread;
          const shotAng = ang + offset;
          pushCappedProjectile(rs.projectiles, {
            fromPlayer: true,
            fromPet: false,
            isSpecialKi: slot !== 'physical',
            attackTier: slot === 'ultimate' ? 3 : slot === 'special' ? 2 : 1,
            isGenkidama: slot === 'ultimate' && isGenkidama,
            x: p.x + Math.cos(shotAng) * 18,
            y: p.y + Math.sin(shotAng) * 18,
            vx: Math.cos(shotAng) * projSpeed,
            vy: Math.sin(shotAng) * projSpeed,
            radius:
              (slot === 'ultimate' ? (isGenkidama ? 22 : 14) : slot === 'special' ? 9.4 + chargeRatio * 3.4 : isCrit ? 6.8 : 5.4) +
              tech.radiusBonus,
            damage:
              i === Math.floor(baseCount / 2)
                ? dmg
                : Math.max(10, Math.round(dmg * 0.76)),
            style: isGenkidama ? 'meteor_orb' : tech.projStyle,
            color: accent,
            coreColor: coreCol,
            pierceLeft:
              slot === 'ultimate'
                ? 6
                : Math.min(RUN_CAPS.maxPierce, p.pierce + tech.pierce + (chargeRatio >= 0.75 ? 1 : 0)),
            bounceLeft: Math.min(
              RUN_CAPS.maxBounce + (hasBounceTemp ? 1 : 0),
              p.bounce + tech.bounce + (hasBounceTemp ? 1 : 0)
            ),
            hitEnemyIds: new Set(),
            isCrit,
            life: slot === 'physical' ? (hasBounceTemp ? 4.2 : 3.6) : 3.8,
            visualPattern: tech.visualPattern,
            impactKind: tech.impactKind,
            soundArch: tech.soundArch,
            variantSeed: tech.variantSeed + i,
          });
        }

        if (tech.visualPattern === 'meteor_sky_drop') {
          const tEnemy = rs.enemies.find((e) => e.hp > 0);
          const ix = tEnemy ? tEnemy.x : p.x + Math.cos(ang) * 115;
          const iy = tEnemy ? tEnemy.y : p.y + Math.sin(ang) * 115;
          pushTechImpact(ix, iy, Math.max(46, tech.aoeRadius * 0.45), accent, coreCol, tech.impactKind, ang, 0.48);
        }
      }
    },
    [advanceRunMission, computeEnemyIncomingDamage, grantSpecialChargeFromDamage, hasTempBuff, pushTechImpact, registerPlayerComboHit]
  );

  const triggerManualBasicAttack = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (
      rs.enemies.length === 0 ||
      rs.portalOpen ||
      rs.transformTimer > 0 ||
      rs.clash.active ||
      rs.pendingTechCast ||
      p.manualAttackCooldown > 0
    ) {
      return;
    }

    unlockPvpAudio();
    triggerCombatHaptic(8);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
      p.lastUsefulAimAngle = p.facingAngle;
    } else {
      p.facingAngle = p.lastUsefulAimAngle ?? p.facingAngle;
    }

    const tech = resolveRoomTowerTechnique(
      rs.runLoadout?.physical || warriorMovesetRef.current.physical.name,
      'physical'
    );
    const projVis = playerProjVisualRef.current;
    const effRate = Math.min(RUN_CAPS.maxAttackRate, Math.max(0.7, p.attackRate));
    p.manualAttackCooldown = Math.max(
      HARD_MIN_SHOT_COOLDOWN,
      (0.52 / effRate) * (p.awakeningTimer > 0 ? 0.86 : 1)
    );
    p.attackTier = 1;
    p.attackAnimTimer = 0.42;
    p.techPoseId = tech.poseId;
    p.techCastPhase = 'release';
    p.techCastDuration = 0.42;
    p.techCastTimer = 0.42;
    p.techAccentColor = tech.accentColor;
    p.techPattern = tech.visualPattern;

    const loadoutMult = (rs.runLoadout?.physical.dmgPct || tech.dmgPct || 100) / 100;
    const tempSlotMult = getTempSlotDmgMult('physical');
    const hasBounceTemp = hasTempBuff('basic_burst_bounce');
    const hasSyncEmpower = hasTempBuff('just_dodge_dash_sync');
    const forcedDashCrit = p.dashCritReady;
    p.dashCritReady = false;
    const usedJustDodgeEmpower = !forcedDashCrit && p.justDodgeEmpowerTimer > 0;
    if (usedJustDodgeEmpower) {
      p.justDodgeEmpowerTimer = 0;
    }
    const isCrit =
      forcedDashCrit || usedJustDodgeEmpower || Math.random() < p.critChance;
    const dmg = Math.min(
      PLAYER_MAX_DAMAGE_CAP,
      Math.max(
        8,
        Math.round(
          p.baseDmg *
            p.damageMult *
            projVis.damageMult *
            loadoutMult *
            tempSlotMult *
            (isCrit ? p.critMult : 1) *
            (usedJustDodgeEmpower ? (hasSyncEmpower ? 1.32 : 1.24) : 1) *
            (hasBounceTemp ? 1.06 : 1)
        )
      )
    );

    executeTechniqueRelease('physical', tech, dmg, isCrit, 0.5);

    // Strict charge rule: Attack 1 casting NEVER grants Especial or Definitiva charge!
    playRoomTowerSound('shot', {
      charId: activeStageRef.current.char.id,
      stageName: activeStageRef.current.stageName,
      anime: activeStageRef.current.char.anime,
      skillName: tech.name,
    });
  }, [executeTechniqueRelease, findConeTargetEnemy, getTempSlotDmgMult, hasTempBuff]);

  const triggerPlayerDash = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || p.dashCooldown > 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(12);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const dir = getActiveMoveDirection(p);
    const hasSyncBuff = hasTempBuff('just_dodge_dash_sync');
    const hasAuraBarrier = hasTempBuff('aura_ki_barrier');
    p.dashDirX = dir.x;
    p.dashDirY = dir.y;
    p.facingAngle = Math.atan2(dir.y, dir.x);
    p.dashTimer = 0.28 * Math.max(0.85, p.dashDistanceMult || 1);
    p.dashCooldown = Math.max(0.55, 2.9 * p.dashCooldownMult * (hasSyncBuff ? 0.72 : 1));
    p.invulnTimer = Math.max(p.invulnTimer, 0.24);
    p.postDashKillTimer = 1.8;
    if (p.dashCritEnabled || hasSyncBuff) {
      p.dashCritReady = true;
    }
    // Strict charge rule: Especial charges ONLY from damage dealt to enemies (never free charge without hitting)
    if (hasAuraBarrier && rs.enemies.length > 0) {
      const waveDmg = Math.max(14, Math.round(p.baseDmg * p.damageMult * 0.75));
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= 92 + e.radius) {
          e.hp = Math.max(0, e.hp - waveDmg);
          e.hitFlashTimer = 0.16;
          grantSpecialChargeFromDamage(p, rs, waveDmg, e.maxHp);
          pushCappedFloat(rs.floats, {
            x: e.x,
            y: e.y - e.radius - 6,
            text: `💠 ${waveDmg}`,
            color: '#2DD4BF',
            life: 0.55,
          });
        }
      }
      pushTechImpact(p.x, p.y, 52, '#2DD4BF', '#FFFFFF', 'shock_dome', 0, 0.28);
    }

    const dashColor =
      playerChibiRef.current.trimColor ||
      playerChibiRef.current.auraColor ||
      '#2DD4BF';
    for (let i = 0; i < 8; i += 1) {
      const a = p.facingAngle + Math.PI + (Math.random() - 0.5) * 0.9;
      rs.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * (95 + Math.random() * 65),
        vy: Math.sin(a) * (95 + Math.random() * 65),
        radius: 3.4,
        color: dashColor,
        life: 0.3,
        maxLife: 0.3,
      });
    }
    playRoomTowerSound('dash', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, [getActiveMoveDirection, grantSpecialChargeFromDamage, hasTempBuff, pushTechImpact]);

  const triggerPlayerJustDodge = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || p.justDodgeCooldown > 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(16);
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }

    const dir = getActiveMoveDirection(p);
    const hasSyncBuff = hasTempBuff('just_dodge_dash_sync');
    p.dashDirX = dir.x;
    p.dashDirY = dir.y;
    p.facingAngle = Math.atan2(dir.y, dir.x);
    p.dashTimer = 0.24;
    p.justDodgeActiveTimer = 0.34;
    p.justDodgeFlashTimer = 0.48;
    p.justDodgeCooldown = (p.justDodgeMaxCooldown || 4.5) * (hasSyncBuff ? 0.72 : 1);
    if (hasSyncBuff && p.dashCooldown > 0) {
      p.dashCooldown = Math.max(0, p.dashCooldown * 0.5);
    }
    p.justDodgeReadyAlertTimer = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 0.54);
    p.justDodgeEmpowerTimer = 3.2;
    rs.slowMoTimer = Math.max(rs.slowMoTimer, 0.48);
    p.bestJustDodgeHpPct = Math.min(
      p.bestJustDodgeHpPct,
      Math.max(1, Math.round((p.hp / Math.max(1, p.maxHp)) * 100))
    );
    let markedCount = 0;
    for (const e of rs.enemies) {
      if (e.hp <= 0) continue;
      if (Math.hypot(e.x - p.x, e.y - p.y) <= 155 + e.radius) {
        e.markedTimer = Math.max(e.markedTimer || 0, 4.5);
        markedCount += 1;
        if ((e.bossShieldHits || 0) > 0) {
          computeEnemyIncomingDamage(e, 0, 2, rs);
        }
      }
    }

    rs.floats.push({
      x: p.x,
      y: p.y - 30,
      text: markedCount > 0 ? '⚡ ¡ESQUIVA JUSTA + MARCA!' : '⚡ ¡ESQUIVA JUSTA!',
      color: '#2DD4BF',
      life: 0.85,
      vy: 30,
    });
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      rs.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * 140,
        vy: Math.sin(a) * 140,
        radius: 3.6,
        color: i % 2 === 0 ? '#2DD4BF' : '#FACC15',
        life: 0.38,
        maxLife: 0.38,
      });
    }
    playRoomTowerSound('dash', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, [computeEnemyIncomingDamage, getActiveMoveDirection, hasTempBuff]);

  const triggerOrbActive = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || rs.orbCharges <= 0) return;

    unlockPvpAudio();
    triggerCombatHaptic(18);
    rs.orbCharges = Math.max(0, rs.orbCharges - 1);
    const kind = rs.orbActiveKind || 'shockwave';
    const val = rs.orbActiveValue || 20;

    if (kind === 'heal') {
      const healAmt = Math.max(16, Math.round(p.maxHp * Math.max(0.18, val / 100)));
      p.hp = Math.min(p.maxHp, p.hp + healAmt);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +${healAmt} HP`, color: '#34D399', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#34D399', 12, 130);
    } else if (kind === 'shield') {
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 2, p.shieldCharges + 1);
      p.invulnTimer = Math.max(p.invulnTimer, 0.85);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +1 ESCUDO`, color: '#38BDF8', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#38BDF8', 12, 130);
    } else if (kind === 'overdrive') {
      p.tacticalBuffTimer = Math.max(p.tacticalBuffTimer, 5.2);
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} +OVERDRIVE`, color: '#FACC15', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#FACC15', 14, 145);
    } else if (kind === 'barrier') {
      p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 2, p.shieldCharges + 1);
      p.invulnTimer = Math.max(p.invulnTimer, 0.65);
      const pulseDmg = Math.max(18, Math.round(p.baseDmg * p.damageMult * 1.1));
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) <= 110 + e.radius) {
          e.hp = Math.max(0, e.hp - pulseDmg);
          e.hitFlashTimer = 0.18;
          p.specialCharge = Math.min(100, p.specialCharge + 8);
          rs.floats.push({ x: e.x, y: e.y - e.radius - 8, text: `🛡️ ${pulseDmg}`, color: '#2DD4BF', life: 0.65, vy: 26 });
        }
      }
      rs.floats.push({ x: p.x, y: p.y - 26, text: `${rs.orbIcon} BARRERA +1 🛡️`, color: '#2DD4BF', life: 0.9, vy: 28 });
      spawnParticles(p.x, p.y, '#2DD4BF', 14, 145);
    } else {
      const blastDmg = Math.max(24, Math.round(p.baseDmg * p.damageMult * 1.85));
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 165 + e.radius) {
          e.hp = Math.max(0, e.hp - blastDmg);
          e.hitFlashTimer = 0.22;
          p.specialCharge = Math.min(100, p.specialCharge + 8);
          if (dist > 1) {
            const push = e.behavior === 'boss' ? 60 : 210;
            e.recoilVx = (e.recoilVx || 0) + (dx / dist) * push;
            e.recoilVy = (e.recoilVy || 0) + (dy / dist) * push;
          }
          rs.floats.push({ x: e.x, y: e.y - e.radius - 8, text: `💠 ${blastDmg}`, color: '#38BDF8', life: 0.7, vy: 28 });
        }
      }
      spawnParticles(p.x, p.y, '#38BDF8', 18, 175);
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.16);
    }
    playRoomTowerSound('transform_wave', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });

    function spawnParticles(x: number, y: number, color: string, count: number, speed: number) {
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = speed * (0.5 + Math.random() * 0.65);
        rs.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 3.2,
          color,
          life: 0.38,
          maxLife: 0.38,
        });
      }
    }
  }, []);

  const fireSpecialKiBlast = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (rs.transformTimer > 0 || rs.clash.active || rs.pendingTechCast) return;
    const threshold = hasTempBuff('ki_charge_discount') ? 22 : 35;
    if (p.specialCharge < threshold) {
      pushCappedFloat(rs.floats, {
        x: p.x,
        y: p.y - 26,
        text: `⚡ Haz daño (${Math.round(p.specialCharge)}/${threshold}%)`,
        color: '#34D399',
        life: 0.75,
        vy: 26,
      });
      return;
    }

    unlockPvpAudio();
    triggerCombatHaptic(14);
    const chargeRatio = Math.max(threshold / 100, Math.min(1, p.specialCharge / 100));
    p.specialCharge = 0;
    p.isChargingKi = false;
    p.specialChargeVfxCooldown = 0;
    p.attackTier = 2;

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
      p.lastUsefulAimAngle = p.facingAngle;
    } else {
      p.facingAngle = p.lastUsefulAimAngle ?? p.facingAngle;
    }

    const tech = resolveRoomTowerTechnique(
      rs.runLoadout?.special || warriorMovesetRef.current.special.name,
      'special'
    );
    const specLoadoutMult = (rs.runLoadout?.special.dmgPct || tech.dmgPct || 100) / 100;
    const tempSlotMult = getTempSlotDmgMult('special');
    const hasRapidSurge = hasTempBuff('special_rapid_surge');
    const hasTargetSynergy = Boolean(
      target &&
        (target.burnTimer > 0 ||
          target.chillTimer > 0 ||
          target.poisonStacks > 0 ||
          (target.markedTimer || 0) > 0)
    );
    const dmgScale =
      (1.55 + chargeRatio * 1.55) *
      specLoadoutMult *
      tempSlotMult *
      (hasRapidSurge ? 1.15 : 1) *
      (hasTargetSynergy ? 1.25 : 1);
    if (hasTargetSynergy && target) {
      pushCappedFloat(rs.floats, {
        x: target.x,
        y: target.y - target.radius - 16,
        text: '🔗 ¡SINERGIA +25%!',
        color: '#5EEAD4',
        life: 0.78,
        vy: 30,
      });
    }
    const specDmg = Math.min(
      PLAYER_MAX_DAMAGE_CAP,
      Math.max(24, Math.round(p.baseDmg * p.damageMult * dmgScale))
    );
    const windupSec = Math.max(0.18, Math.min(0.36, tech.castSec * 1.55));

    p.techPoseId = tech.poseId;
    p.techCastPhase = 'windup';
    p.techCastDuration = windupSec;
    p.techCastTimer = windupSec;
    p.techAccentColor = tech.accentColor;
    p.techPattern = tech.visualPattern;
    p.attackAnimTimer = windupSec + 0.5;
    p.overheadOrbTimer = tech.poseId === 'overhead_gather_orb' ? windupSec + 0.14 : 0;
    rs.pendingTechCast = {
      slot: 'special',
      tech,
      chargeRatio,
      dmg: specDmg,
      isCrit: chargeRatio >= 0.8,
      applyChill: 0,
      aoeRadius: tech.aoeRadius,
      comboTags: [],
    };

    for (let i = 0; i < 8; i += 1) {
      const ang = (Math.PI * 2 * i) / 8;
      pushCappedParticle(rs.particles, {
        x: p.x + Math.cos(ang) * 20,
        y: p.y + Math.sin(ang) * 20,
        vx: -Math.cos(ang) * 65,
        vy: -Math.sin(ang) * 65,
        radius: 3.4,
        color: tech.accentColor,
        life: 0.24,
        maxLife: 0.24,
      });
    }
    pushCappedFloat(rs.floats, {
      x: p.x,
      y: p.y - 28,
      text: `⚡ ${tech.name}`,
      color: tech.accentColor,
      life: 0.85,
      vy: 30,
    });
    playRoomTowerSound('shot', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
      skillName: tech.name,
    });
  }, [findConeTargetEnemy, getTempSlotDmgMult, hasTempBuff]);

  const handleKiChargeStart = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const p = playerRef.current;
    const rs = roomStateRef.current;
    if (rs.transformTimer > 0 || rs.clash.active) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
      return;
    }
    if (rs.enemies.length === 0 || rs.portalOpen) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
      rs.floats.push({
        x: p.x,
        y: p.y - 26,
        text: '⚡ Sin enemigos vivos',
        color: '#94A3B8',
        life: 0.65,
        vy: 24,
      });
      return;
    }
    unlockPvpAudio();
    p.isChargingKi = true;
    p.stationaryTimer = 0;
    if (p.quicksandTimer > 0 || p.playerSinkY > 0.08) {
      p.quicksandTimer = Math.max(0, p.quicksandTimer - 0.5);
    }
  }, []);

  const handleKiChargeEnd = useCallback(() => {
    const p = playerRef.current;
    if (p.isChargingKi) {
      p.isChargingKi = false;
      p.specialChargeVfxCooldown = 0;
    }
  }, []);

  const executeUltimateRelease = useCallback(
    (
      tech: RoomTowerTechniqueDef,
      finalDmg: number,
      ultRadius: number,
      forceCrit: boolean,
      applyChill: number,
      comboTags: string[]
    ) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const isGenkidama = /genkidama|spirit\s*bomb/i.test(tech.name);
      const ultColor = isGenkidama
        ? '#38BDF8'
        : tech.accentColor ||
          playerChibiRef.current.trimColor ||
          playerChibiRef.current.auraColor ||
          '#FACC15';

      p.ultimateBlastTimer = 0.78;
      p.ultimateFlashColor = ultColor;

      let hitCount = 0;
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= ultRadius + e.radius) {
          hitCount += 1;
          const bossScale = e.behavior === 'boss' ? 0.85 : 1;
          const firstRoomBonusMult =
            rs.room === rs.startWave && rs.dailyTrainingBonus?.active
              ? 1 + rs.dailyTrainingBonus.firstRoomDmgPct / 100
              : 1;
          const hasStatusSyn =
            e.burnTimer > 0 ||
            e.chillTimer > 0 ||
            e.poisonStacks > 0 ||
            (e.markedTimer || 0) > 0;
          const synMult = hasStatusSyn ? 1.2 : 1;
          const rawUltDmg = Math.max(
            32,
            Math.round(finalDmg * bossScale * firstRoomBonusMult * synMult)
          );
          const dmg = computeEnemyIncomingDamage(e, rawUltDmg, 2, rs);
          e.hp = Math.max(0, e.hp - dmg);
          rs.totalDamageDealt += dmg;
          if (forceCrit || hasStatusSyn) rs.critHits += 1;
          registerPlayerComboHit(p, rs, dmg);
          e.hitFlashTimer = 0.28;
          if (applyChill > 0) {
            e.chillTimer = Math.max(e.chillTimer, applyChill);
          }
          if (dist > 0.5) {
            const push = e.behavior === 'boss' ? 85 : 265;
            e.recoilVx = (e.recoilVx || 0) + (dx / dist) * push;
            e.recoilVy = (e.recoilVy || 0) + (dy / dist) * push;
          }
          const stagTime = e.behavior === 'boss' ? 0.55 : e.isElite ? 0.72 : 0.88;
          e.staggerTimer = Math.max(e.staggerTimer || 0, stagTime);
          if (e.hp <= 0) {
            advanceRunMission('m_dash_kills', 1);
          }
          pushCappedFloat(rs.floats, {
            x: e.x,
            y: e.y - e.radius - 10,
            text: hasStatusSyn
              ? `🔗 ¡SINERGIA! ${dmg}`
              : forceCrit
              ? `🔥 CRIT ${dmg}!`
              : `💥 ${dmg}!`,
            color: hasStatusSyn ? '#5EEAD4' : forceCrit ? '#FACC15' : ultColor,
            life: 0.78,
            vy: 36,
          });
        }
      }

      // Definitiva ONLY can shatter mini_wall, low_pillar, and stone cover obstacles within blast radius
      const shatteredIds = new Set<string>();
      for (const obs of rs.obstacles) {
        if (!obs.destructible) continue;
        const ocx = obs.x + obs.w / 2;
        const ocy = obs.y + obs.h / 2;
        if (Math.hypot(ocx - p.x, ocy - p.y) <= ultRadius + 38) {
          obs.hp = 0;
          shatteredIds.add(obs.id);
          pushCappedFloat(rs.floats, {
            x: ocx,
            y: ocy - 14,
            text: obs.ultimateOnlyDestructible ? '💥 ¡MURO DESTRUIDO!' : '💥 ¡ROCA DESTRUIDA!',
            color: '#FDE047',
            life: 0.88,
            vy: 26,
          });
          if (obs.ultimateOnlyDestructible) {
            spawnBerriesAt(ocx, ocy, 1, false);
          }
        }
      }
      if (shatteredIds.size > 0) {
        rs.obstacles = rs.obstacles.filter((o) => !shatteredIds.has(o.id));
      }

      executeTechniqueRelease(
        'ultimate',
        tech,
        Math.max(40, Math.round(finalDmg * (isGenkidama ? 0.85 : 0.65))),
        true,
        1,
        applyChill,
        ultRadius
      );

      // Shatter close breakable enemy projectiles inside core shockwave (keep boss-heavy outside clash intact)
      rs.projectiles = rs.projectiles.filter(
        (pr) =>
          pr.fromPlayer ||
          pr.isBossHeavy ||
          Math.hypot(pr.x - p.x, pr.y - p.y) > 165
      );

      pushTechImpact(p.x, p.y, 82, ultColor, '#FFFFFF', tech.impactKind, p.facingAngle, 0.45);
      const ringCount = 20;
      for (let i = 0; i < ringCount; i += 1) {
        const rAng = (Math.PI * 2 * i) / ringCount;
        const spd = 165 + (i % 3) * 45;
        pushCappedParticle(rs.particles, {
          x: p.x + Math.cos(rAng) * 14,
          y: p.y + Math.sin(rAng) * 14,
          vx: Math.cos(rAng) * spd,
          vy: Math.sin(rAng) * spd,
          radius: isGenkidama ? 5.2 : 4.4,
          color: i % 2 === 0 ? ultColor : '#FFFFFF',
          life: 0.56,
          maxLife: 0.56,
        });
      }

      const comboSuffix = comboTags.length > 0 ? ` · ${comboTags.join(' + ')}` : '';
      pushCappedFloat(rs.floats, {
        x: p.x,
        y: p.y - 34,
        text: `🔥 ${tech.name.toUpperCase()}${comboTags.length > 0 ? ` (${comboTags[0]})` : ''}`,
        color: ultColor,
        life: 1.05,
        vy: 30,
      });
      rs.bannerText = `🔥 ${tech.name.toUpperCase()}${comboSuffix}${hitCount > 0 ? ` · ${hitCount} imp.` : ''}`;
      rs.bannerTimer = 2.0;
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.34);
      rs.hitStopTimer = Math.max(rs.hitStopTimer, 0.08);

      playRoomTowerSound('transform_wave', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      playRoomTowerSound('shot', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
        skillName: tech.name,
      });
    },
    [advanceRunMission, computeEnemyIncomingDamage, executeTechniqueRelease, pushTechImpact, registerPlayerComboHit, spawnBerriesAt]
  );

  const triggerUltimate = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const rs = roomStateRef.current;
    const p = playerRef.current;
    if (
      rs.transformTimer > 0 ||
      rs.clash.active ||
      rs.pendingTechCast ||
      p.ultimateCharge < 100 ||
      rs.enemies.length === 0
    ) {
      return;
    }

    unlockPvpAudio();
    triggerCombatHaptic(24);
    p.isChargingKi = false;
    p.specialChargeVfxCooldown = 0;
    p.ultimateCharge = 0;
    p.invulnTimer = Math.max(p.invulnTimer, 1.15);
    p.attackTier = 3;

    const target = findConeTargetEnemy(p, rs.enemies);
    if (target) {
      p.facingAngle = Math.atan2(target.y - p.y, target.x - p.x);
      p.lastUsefulAimAngle = p.facingAngle;
    } else {
      p.facingAngle = p.lastUsefulAimAngle ?? p.facingAngle;
    }

    const moveset = warriorMovesetRef.current;
    const tech = resolveRoomTowerTechnique(
      rs.runLoadout?.ultimate || moveset.ultimate.name,
      'ultimate'
    );
    const ultLoadoutMult = (rs.runLoadout?.ultimate.dmgPct || tech.dmgPct || 100) / 100;
    const isGenkidama = /genkidama|spirit\s*bomb/i.test(tech.name);
    const chibiNow = playerChibiRef.current;
    const ultColor = isGenkidama
      ? '#38BDF8'
      : tech.accentColor ||
        moveset.accentColor ||
        chibiNow.trimColor ||
        chibiNow.auraColor ||
        '#FACC15';

    const windupSec = Math.max(0.24, Math.min(0.44, tech.castSec * 1.45));
    p.techPoseId = tech.poseId;
    p.techCastPhase = 'windup';
    p.techCastDuration = windupSec;
    p.techCastTimer = windupSec;
    p.techAccentColor = ultColor;
    p.techPattern = tech.visualPattern;
    p.isGenkidamaCast = isGenkidama;
    p.overheadOrbTimer =
      isGenkidama || tech.poseId === 'overhead_gather_orb' ? windupSec + 0.38 : 0;
    p.attackAnimTimer = windupSec + 0.72;
    p.ultimateFlashColor = ultColor;

    let ultMult = 4.4 * (1 + rs.stageIndex * 0.14) * ultLoadoutMult * getTempSlotDmgMult('ultimate');
    let ultRadius = Math.max(tech.aoeRadius, isGenkidama ? 255 : 235);
    let forceCrit = false;
    let applyChill = 0;
    const comboTags: string[] = [];

    if (p.justDodgeEmpowerTimer > 0) {
      ultMult *= 1.35;
      forceCrit = true;
      p.justDodgeEmpowerTimer = 0;
      comboTags.push('⚡ CONTRAATAQUE');
    } else if (p.postDashKillTimer > 0 || p.dashCritReady) {
      ultMult *= 1.18;
      p.dashCritReady = false;
      comboTags.push('💨 IMPULSO');
    }

    if (p.terrainComboTimer > 0 && p.terrainComboKind) {
      if (p.terrainComboKind === 'water') {
        ultMult *= 1.24;
        applyChill = 2.8;
        comboTags.push('🌊 MAREA');
      } else if (p.terrainComboKind === 'wind') {
        ultMult *= 1.22;
        ultRadius = Math.max(ultRadius, 290);
        comboTags.push('💨 CICLÓN');
      } else if (p.terrainComboKind === 'ice') {
        ultMult *= 1.26;
        forceCrit = true;
        applyChill = 3.2;
        comboTags.push('❄️ CERO ABSOLUTO');
      }
      p.terrainComboTimer = 0;
      p.terrainComboKind = null;
    }

    const totalBaseDmg = p.baseDmg * p.damageMult * ultMult;
    const critFactor = forceCrit ? Math.max(1.45, p.critMult) : 1;
    const finalDmg = Math.min(
      Math.round(PLAYER_MAX_DAMAGE_CAP * 1.35),
      Math.max(52, Math.round(totalBaseDmg * critFactor))
    );

    rs.pendingTechCast = {
      slot: 'ultimate',
      tech,
      chargeRatio: 1,
      dmg: finalDmg,
      isCrit: true,
      applyChill,
      aoeRadius: ultRadius,
      comboTags,
    };

    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12;
      pushCappedParticle(rs.particles, {
        x: p.x + Math.cos(a) * 28,
        y: p.y + Math.sin(a) * 28,
        vx: -Math.cos(a) * 95,
        vy: -Math.sin(a) * 95,
        radius: 3.8,
        color: i % 2 === 0 ? ultColor : '#FFFFFF',
        life: windupSec + 0.08,
        maxLife: windupSec + 0.08,
      });
    }
    playRoomTowerSound('shot', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
      skillName: tech.name,
    });
  }, [findConeTargetEnemy, getTempSlotDmgMult]);

  const handleClashTap = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!e.isTrusted || screenRef.current !== 'PLAYING') return;
      e.stopPropagation();
      const rs = roomStateRef.current;
      if (!rs.clash.active) return;
      const now = performance.now();
      if (now - rs.clash.lastTapTs < 45) return;
      rs.clash.lastTapTs = now;
      rs.clash.playerPower = Math.min(100, rs.clash.playerPower + rs.clash.tapGain);
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.08);
      for (let i = 0; i < 4; i += 1) {
        const ang = Math.random() * Math.PI * 2;
        rs.particles.push({
          x: rs.clash.x,
          y: rs.clash.y,
          vx: Math.cos(ang) * 140,
          vy: Math.sin(ang) * 140,
          radius: 3.4,
          color: i % 2 === 0 ? rs.clash.color : '#FFFFFF',
          life: 0.28,
          maxLife: 0.28,
        });
      }
      setClashOverlay({
        playerPower: Math.round(rs.clash.playerPower),
        timeLeft: Math.max(0, Number((rs.clash.maxDuration - rs.clash.elapsed).toFixed(1))),
        maxDuration: rs.clash.maxDuration,
        playerMoveName: rs.clash.playerMoveName,
        bossMoveName: rs.clash.bossMoveName,
        color: rs.clash.color,
      });
    },
    []
  );

  const triggerLiveTransformation = useCallback(
    (forcedTargetStage?: number): boolean => {
      if (screenRef.current !== 'PLAYING') return false;
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const char = activeStageRef.current.char;
      const maxStageIdx = Math.max(0, char.stages.length - 1);
      if (rs.transformTimer > 0) return false;
      const steppedCap = getSteppedPhaseCapForWave(rs.room, maxStageIdx);
      const isOverloadMastery = isTorre && rs.stageIndex >= maxStageIdx && rs.room >= 90;
      if (!isOverloadMastery && rs.stageIndex >= steppedCap) return false;

      const targetIdx = isOverloadMastery
        ? maxStageIdx
        : Math.min(
            steppedCap,
            Math.max(rs.stageIndex + 1, forcedTargetStage ?? rs.stageIndex + 1)
          );
      const targetStageObj = char.stages[targetIdx] || char.stages[maxStageIdx];
      const targetVis = getChibiVisualProfile(
        char.id,
        targetStageObj.phase,
        targetStageObj.levelReq,
        char.auraColor
      );

      unlockPvpAudio();
      rs.transformDuration = 1.45;
      rs.transformTimer = 1.45;
      rs.transformTargetStage = targetIdx;
      rs.transformSwapped = false;
      rs.autoTransformDelay = 0;
      rs.transformColor =
        targetVis.trimColor || targetVis.auraColor || char.auraColor || '#FACC15';
      rs.transformLabel = isOverloadMastery
        ? `⚡ ¡ASCENSIÓN DE MAESTRÍA Nv.${rs.evolutionMastery + 1}: ${targetStageObj.phase}!`
        : `✨ ¡EVOLUCIÓN: ${targetStageObj.phase}!`;

      p.invulnTimer = Math.max(p.invulnTimer, 1.9);
      p.dashTimer = 0;
      p.vx = 0;
      p.vy = 0;
      p.isMoving = false;
      rs.shakeTimer = Math.max(rs.shakeTimer, 0.22);
      rs.bannerText = rs.transformLabel;
      rs.bannerTimer = 1.9;

      for (let i = 0; i < 16; i += 1) {
        const ang = (Math.PI * 2 * i) / 16;
        rs.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(ang) * 145,
          vy: Math.sin(ang) * 145,
          radius: 4.0,
          color: rs.transformColor,
          life: 0.55,
          maxLife: 0.55,
        });
      }
      rs.floats.push({
        x: p.x,
        y: p.y - 34,
        text: isOverloadMastery
          ? `⚡ Maestría +1`
          : `✨ ${targetStageObj.phase}`,
        color: rs.transformColor,
        life: 1.2,
        vy: 28,
      });
      playRoomTowerSound('transform', {
        charId: char.id,
        anime: char.anime,
        stageName: targetStageObj.phase,
      });
      return true;
    },
    [isTorre]
  );

  useEffect(() => {
    const onBlur = () => {
      if (screenRef.current === 'PLAYING') {
        clearInputs();
        setHudState((prev) => ({ ...prev, pauseReason: 'blur' }));
        setScreen('PAUSED');
      }
    };
    const onVisibility = () => {
      if (document.hidden && screenRef.current === 'PLAYING') {
        clearInputs();
        setHudState((prev) => ({ ...prev, pauseReason: 'blur' }));
        setScreen('PAUSED');
      }
    };
    const onGlobalPointerEnd = (ev: PointerEvent) => {
      if (
        basicHoldRef.current.active &&
        (basicHoldRef.current.pointerId === null ||
          basicHoldRef.current.pointerId === ev.pointerId)
      ) {
        basicHoldRef.current = { active: false, pointerId: null };
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          key
        )
      ) {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          unlockPvpAudio();
        }
        keysRef.current.add(key);
      } else if (key === 'q' || key === 'f') {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          unlockPvpAudio();
          triggerUltimate();
        }
      } else if (key === 'e') {
        if (screenRef.current === 'PLAYING' && roomStateRef.current.evolutionReady) {
          e.preventDefault();
          triggerLiveTransformation();
        }
      } else if (key === 'escape') {
        if (screenRef.current === 'PLAYING') {
          clearInputs();
          setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
          setScreen('PAUSED');
        } else if (screenRef.current === 'PAUSED') {
          setScreen('PLAYING');
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    window.addEventListener('blur', onBlur);
    window.addEventListener('pointerup', onGlobalPointerEnd);
    window.addEventListener('pointercancel', onGlobalPointerEnd);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('pointerup', onGlobalPointerEnd);
      window.removeEventListener('pointercancel', onGlobalPointerEnd);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearInputs();
    };
  }, [clearInputs, triggerLiveTransformation, triggerUltimate]);

  const handleBasicPointerDown = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.isTrusted === false || screenRef.current !== 'PLAYING') return;
      e.stopPropagation();
      const rs = roomStateRef.current;
      if (
        rs.enemies.length === 0 ||
        rs.portalOpen ||
        rs.transformTimer > 0 ||
        rs.clash.active
      ) {
        basicHoldRef.current = { active: false, pointerId: null };
        return;
      }
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Safe fallback
      }
      basicHoldRef.current = { active: true, pointerId: e.pointerId };
      triggerManualBasicAttack();
    },
    [triggerManualBasicAttack]
  );

  const handleBasicPointerEnd = useCallback(
    (e: React.PointerEvent<HTMLButtonElement>, checkCapture = false) => {
      if (
        checkCapture &&
        typeof e.currentTarget.hasPointerCapture === 'function' &&
        e.currentTarget.hasPointerCapture(e.pointerId)
      ) {
        return;
      }
      if (
        basicHoldRef.current.pointerId === null ||
        basicHoldRef.current.pointerId === e.pointerId
      ) {
        basicHoldRef.current = { active: false, pointerId: null };
      }
    },
    []
  );

  useEffect(() => {
    if (screen !== 'PLAYING') {
      clearInputs();
    }
    if (screen === 'LOBBY') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [clearInputs, screen]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncFullscreen = () => {
      const fsDoc = document as Document & {
        webkitFullscreenElement?: Element | null;
      };
      setIsNativeFullscreen(
        Boolean(document.fullscreenElement || fsDoc.webkitFullscreenElement)
      );
      window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);
    return () => {
      document.removeEventListener('fullscreenchange', syncFullscreen);
      document.removeEventListener('webkitfullscreenchange', syncFullscreen);
    };
  }, []);

  useEffect(() => {
    return () => {
      stopAllCombatAudio();
      exitImmersiveFullscreen();
      clearInputs();
    };
  }, [clearInputs, exitImmersiveFullscreen]);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      if (domRegistryRef.current.hurtVignette) {
        domRegistryRef.current.hurtVignette.style.opacity = '0';
      }
      return;
    }

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const spawnParticles = (
      x: number,
      y: number,
      color: string,
      count: number,
      speed = 110
    ) => {
      const rs = roomStateRef.current;
      for (let i = 0; i < count; i += 1) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
        const spd = speed * (0.4 + Math.random() * 0.8);
        pushCappedParticle(rs.particles, {
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          radius: 2.2 + Math.random() * 2.2,
          color,
          life: 0.32 + Math.random() * 0.2,
          maxLife: 0.45,
        });
      }
    };

    const applyElementalToEnemy = (
      e: RoomEnemy,
      effect: PetElementEffect | undefined,
      fromPlayerShot: boolean,
      hitDmg: number,
      activeSynSet?: Set<string>,
      elemMult = 1
    ) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      const effDmgScale = p.baseDmg * p.damageMult * elemMult;

      if ((fromPlayerShot && p.burnLevel > 0) || effect === 'burn') {
        e.burnTimer = 2.6;
        e.burnDps = Math.max(
          e.burnDps,
          Math.max(4, Math.round(effDmgScale * (0.14 + p.burnLevel * 0.14)))
        );
      }
      if ((fromPlayerShot && p.chillLevel > 0) || effect === 'chill') {
        e.chillTimer = Math.max(e.chillTimer, 2.0 + p.chillLevel * 0.45);
      }
      if ((fromPlayerShot && p.poisonLevel > 0) || effect === 'poison') {
        e.poisonStacks = Math.min(3, e.poisonStacks + 1);
        e.poisonTimer = 3.2;
        e.poisonDps = Math.max(
          e.poisonDps,
          Math.max(3, Math.round(effDmgScale * (0.09 + p.poisonLevel * 0.08)))
        );
      }

      if (fromPlayerShot) {
        p.hitCounter += 1;
      }
      const stormCombo = Boolean(activeSynSet?.has('syn_tormenta_voltaica'));
      const chainFreq = stormCombo ? 2 : 3;
      const triggerChain =
        (fromPlayerShot && p.chainLightningLevel > 0 && p.hitCounter % chainFreq === 0) ||
        (effect === 'shock' && Math.random() < 0.45);
      if (triggerChain) {
        let chainTarget: RoomEnemy | null = null;
        let minChainDist = stormCombo ? 175 : 148;
        for (const other of rs.enemies) {
          if (other.id === e.id || other.hp <= 0) continue;
          const d = Math.hypot(other.x - e.x, other.y - e.y);
          if (d < minChainDist) {
            minChainDist = d;
            chainTarget = other;
          }
        }
        if (chainTarget) {
          const arcDmg = Math.max(
            6,
            Math.round(
              hitDmg *
                (0.42 + p.chainLightningLevel * 0.12) *
                elemMult *
                (stormCombo ? 1.25 : 1)
            )
          );
          chainTarget.hp = Math.max(0, chainTarget.hp - arcDmg);
          chainTarget.hitFlashTimer = 0.12;
          spawnParticles(chainTarget.x, chainTarget.y, '#FACC15', 5, 110);
          rs.floats.push({
            x: chainTarget.x,
            y: chainTarget.y - chainTarget.radius - 8,
            text: `⚡ ${arcDmg}`,
            color: '#FACC15',
            life: 0.52,
          });
        }
      }
    };

    const damagePlayer = (
      rawDmg: number,
      bypassShield = false,
      labelOverride?: string,
      lethalForce = false
    ) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      if ((!lethalForce && p.invulnTimer > 0) || screenRef.current !== 'PLAYING') return;

      if (!lethalForce && !bypassShield && p.dodgeChance > 0 && Math.random() < p.dodgeChance) {
        p.invulnTimer = 0.44;
        rs.floats.push({
          x: p.x,
          y: p.y - 24,
          text: '💨 ESQUIVA',
          color: '#A5F3FC',
          life: 0.65,
        });
        spawnParticles(p.x, p.y, '#BAE6FD', 6, 95);
        return;
      }

      if (!lethalForce && !bypassShield && p.shieldCharges > 0) {
        p.shieldCharges -= 1;
        p.invulnTimer = 0.75;
        rs.floats.push({
          x: p.x,
          y: p.y - 24,
          text: '🛡️ ESCUDO',
          color: '#38BDF8',
          life: 0.75,
        });
        spawnParticles(p.x, p.y, '#38BDF8', 10, 130);
        playRoomTowerSound('dash', {
          charId: activeStageRef.current.char.id,
          anime: activeStageRef.current.char.anime,
        });
        return;
      }

      const synDefBonus = getActiveBoostSynergies(p.upgradeCounts).some(
        (s) => s.id === 'syn_voluntad_inmortal'
      )
        ? 0.05
        : 0;
      const auraBarrierBonus = hasTempBuff('aura_ki_barrier') ? 0.18 : 0;
      const dailyDefBonus =
        rs.room === rs.startWave && rs.dailyTrainingBonus?.active
          ? rs.dailyTrainingBonus.firstRoomDefPct / 100
          : 0;
      const afterDef = Math.max(
        3,
        rawDmg * (1 - Math.min(0.48, p.damageReduction + synDefBonus + auraBarrierBonus + dailyDefBonus))
      );
      const isEnvHazard = labelOverride === '🔥 LAVA' || labelOverride === '⚡ DESCARGA';
      const isHeavyTelegraphed =
        labelOverride === '💥 EXPLOSIÓN' ||
        labelOverride === '⚡ BARRIDO' ||
        labelOverride === '☄️ METEORO';
      const maxCapPct = isEnvHazard ? 0.18 : isHeavyTelegraphed ? 0.35 : 0.24;
      const safeMaxHp = Math.max(90, p.maxHp);
      const hardCap = Math.max(16, Math.round(safeMaxHp * maxCapPct));
      const knee = hardCap * 0.58;
      const softCapped =
        afterDef > knee
          ? knee +
            (hardCap - knee) *
              ((afterDef - knee) / (afterDef - knee + (hardCap - knee) * 1.25))
          : afterDef;
      const dmg = lethalForce
        ? Math.max(1, Math.round(p.hp))
        : Math.max(3, Math.round(softCapped));
      p.hp = lethalForce ? 0 : Math.max(0, p.hp - dmg);
      rs.roomTookDamage = true;
      rs.roomDirectHitsTaken += 1;
      p.comboHits = 0;
      p.comboTimer = 0;
      p.comboMult = 1;
      if (rs.flashChallenge?.id === 'flash_no_hit' && rs.flashChallenge.status === 'active') {
        rs.flashChallenge.status = 'failed';
        rs.flashChallenge.progressValue = 0;
      }
      p.invulnTimer = 0.68;
      p.hitFlashTimer = 0.22;
      let nearestEnemyAngle = p.facingAngle;
      let bestDistSq = Infinity;
      for (let ei = 0; ei < rs.enemies.length; ei += 1) {
        const en = rs.enemies[ei];
        const dx = en.x - p.x;
        const dy = en.y - p.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          nearestEnemyAngle = Math.atan2(dy, dx);
        }
      }
      playerHitRecoilRef.current.timer = isHeavyTelegraphed ? 0.24 : 0.16;
      playerHitRecoilRef.current.fromAngle = nearestEnemyAngle;
      rs.shakeTimer = Math.max(rs.shakeTimer, isHeavyTelegraphed ? 0.2 : 0.13);
      rs.hitStopTimer = Math.min(0.024, Math.max(rs.hitStopTimer, 0.02));
      if (rs.floats.length >= 24) {
        const dropIdx = rs.floats.findIndex((fl) => !fl.isPlayerDamage);
        if (dropIdx >= 0) {
          rs.floats.splice(dropIdx, 1);
        } else {
          rs.floats.shift();
        }
      }
      rs.floats.push({
        x: p.x,
        y: p.y - 22,
        text: labelOverride ? `${labelOverride} -${dmg}` : `-${dmg}`,
        color: '#FF4D4F',
        life: 0.9,
        vy: 44,
        isPlayerDamage: true,
      });
      spawnParticles(p.x, p.y, '#FF4D4F', 12, 155);
      playRoomTowerSound(labelOverride ? 'lava' : 'damage', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });

      if (p.hp > 0 && p.hp <= p.maxHp * 0.3 && p.emergencyBarrierReady) {
        p.emergencyBarrierReady = false;
        p.shieldCharges = Math.min(RUN_CAPS.maxShieldPerRoomCap + 1, p.shieldCharges + 1);
        p.invulnTimer = Math.max(p.invulnTimer, 0.92);
        rs.floats.push({
          x: p.x,
          y: p.y - 40,
          text: '🆘 BARRERA',
          color: '#F59E0B',
          life: 0.85,
        });
        spawnParticles(p.x, p.y, '#F59E0B', 12, 135);
      }

      if (p.thornsPct > 0 && !bypassShield) {
        const thornDmg = Math.max(6, Math.round(dmg * p.thornsPct));
        for (const e of rs.enemies) {
          if (Math.hypot(e.x - p.x, e.y - p.y) <= 118) {
            e.hp = Math.max(0, e.hp - thornDmg);
            e.hitFlashTimer = 0.12;
            rs.floats.push({
              x: e.x,
              y: e.y - e.radius - 6,
              text: `🌵 ${thornDmg}`,
              color: '#EC4899',
              life: 0.5,
            });
          }
        }
      }

      if (p.hp <= 0) {
        clearInputs();
        grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'end');
        if (rs.isDailySeedRun) {
          const dailyRes = recordDailySeedProgress(
            userRef.current.username,
            rs.clearedRooms,
            dailySeedInfo.goalWave
          );
          setCollectionMeta(dailyRes.meta);
        }
        const earnedBlessings = TOWER_BLESSINGS_CATALOG.filter(
          (b) => (playerRef.current.upgradeCounts[b.id] || 0) > 0
        ).map((b) => b.id);
        const gameOverReport = {
          sagaId: rs.sagaId,
          startWave: rs.startWave,
          reachedRoom: rs.room,
          clearedRooms: rs.clearedRooms,
          enemiesDefeated: rs.enemiesDefeated,
          secondaryEarned: rs.runSecondaryEarned,
          zeniEarned: rs.runZeniEarned,
          bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
          isNewPersonalRecord: rs.room > rs.prevBestBeforeRun,
          previousBest: rs.prevBestBeforeRun,
          activeBlessingIds: earnedBlessings,
          totalDamageDealt: rs.totalDamageDealt,
          critHits: rs.critHits,
          finishersCount: rs.finishersCount,
          berriesCollected: rs.berriesCollected,
          peakSingleHit: p.peakSingleHit,
          maxComboHits: p.maxComboHits,
          maxComboMult: p.maxComboMult,
          bestJustDodgeHpPct: p.bestJustDodgeHpPct,
          goldenChestCaught: rs.goldenChestCaughtThisRun,
          almostPerfectStreak: p.almostPerfectStreak,
          isDailySeedRun: rs.isDailySeedRun,
        };
        if (!combatQuotesMutedRef.current) {
          setRunBannerQuote(pickShortCombatQuote('gameover', rs.room));
        }
        clearTransientArenaState();
        rs.activeTempBuffs = [];
        setRunReport(gameOverReport);
        setScreen('GAME_OVER');
      }
    };

    const stepSimulation = (dt: number) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const baseTheme = getTowerBiomeTheme(rs.room, rs.sagaId);
      const tMod = isTorre ? rs.towerModifier : null;
      const theme = tMod
        ? {
            ...baseTheme,
            enemySpeedMult:
              baseTheme.enemySpeedMult *
              tMod.enemySpeedMult *
              (rs.towerTimedExpired ? 1.1 : 1),
            projSpeedMult: baseTheme.projSpeedMult * tMod.projSpeedMult,
          }
        : baseTheme;
      const waveMod = isTorre && tMod
        ? {
            id: tMod.id,
            label: tMod.label,
            color: tMod.color,
            hasMeteors: tMod.hasMeteors,
            playerSpeedMult: tMod.playerSpeedMult,
            enemySpeedMult: tMod.enemySpeedMult,
            projSpeedMult: tMod.projSpeedMult,
            critBonus: tMod.critBonus,
            elementalBonus: Math.min(0.22, rs.evolutionMastery * 0.025),
          }
        : getWaveBracketModifier(rs.room);
      const activeSynSet = new Set(
        getActiveBoostSynergies(p.upgradeCounts).map((s) => s.id)
      );
      const elemMult = 1 + waveMod.elementalBonus;
      const projVis = playerProjVisualRef.current;
      const actorMeta = {
        charId: activeStageRef.current.char.id,
        stageName: activeStageRef.current.stageName,
        anime: activeStageRef.current.char.anime,
        skillName: projVis.skillName,
      };

      rs.animTime += dt;
      if (rs.bannerTimer > 0) rs.bannerTimer = Math.max(0, rs.bannerTimer - dt);
      if (rs.shakeTimer > 0) rs.shakeTimer = Math.max(0, rs.shakeTimer - dt);
      if (rs.ultCoverFloatCooldown > 0) {
        rs.ultCoverFloatCooldown = Math.max(0, rs.ultCoverFloatCooldown - dt);
      }
      if (rs.expiredBuffNotice && rs.expiredBuffNotice.timer > 0) {
        rs.expiredBuffNotice.timer = Math.max(0, rs.expiredBuffNotice.timer - dt);
        if (rs.expiredBuffNotice.timer <= 0) {
          rs.expiredBuffNotice = null;
        }
      }
      if (
        rs.activeTempBuffs.length > 0 &&
        rs.enemies.length > 0 &&
        !rs.portalOpen &&
        rs.transformTimer <= 0 &&
        !rs.clash.active
      ) {
        const nextBuffs: ActiveTemporaryRunBuff[] = [];
        let expiredTitle: string | null = null;
        for (const b of rs.activeTempBuffs) {
          const nextSec = Math.max(0, b.remainingSec - dt);
          if (nextSec <= 0) {
            expiredTitle = b.title;
          } else {
            nextBuffs.push({ ...b, remainingSec: nextSec });
          }
        }
        rs.activeTempBuffs = nextBuffs;
        if (expiredTitle) {
          rs.expiredBuffNotice = {
            id: `exp_t_${Date.now()}`,
            title: expiredTitle,
            timer: 2.8,
          };
          rs.floats.push({
            x: p.x,
            y: p.y - 38,
            text: `⏰ Expiró: ${expiredTitle}`,
            color: '#F59E0B',
            life: 1.0,
            vy: 28,
          });
          playRoomTowerSound('buff_expire');
        }
      }
      if (rs.towerModNoticeTimer > 0) {
        rs.towerModNoticeTimer = Math.max(0, rs.towerModNoticeTimer - dt);
        if (rs.towerModNoticeTimer <= 0) {
          rs.towerModNotice = null;
        }
      }
      if (rs.obstacleNoticeTimer > 0) {
        rs.obstacleNoticeTimer = Math.max(0, rs.obstacleNoticeTimer - dt);
        if (rs.obstacleNoticeTimer <= 0) {
          rs.obstacleNotice = null;
        }
      }
      if (
        isTorre &&
        rs.towerTimeLimit > 0 &&
        !rs.towerTimedExpired &&
        rs.transformTimer <= 0 &&
        !rs.portalOpen &&
        rs.enemies.length > 0
      ) {
        rs.towerTimeLeft = Math.max(0, rs.towerTimeLeft - dt);
        if (rs.towerTimeLeft <= 0) {
          rs.towerTimedExpired = true;
          rs.bannerText = '⏱️ Contrarreloj expirado · Enemigos +10% vel.';
          rs.bannerTimer = 1.85;
        }
      }
      if (rs.transformWaveTimer > 0) {
        rs.transformWaveTimer = Math.max(0, rs.transformWaveTimer - dt);
      }

      if (rs.transformTimer > 0) {
        rs.transformTimer = Math.max(0, rs.transformTimer - dt);
        p.vx = 0;
        p.vy = 0;
        p.isMoving = false;
        p.invulnTimer = Math.max(p.invulnTimer, 0.55);

        if (Math.random() < 0.65) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 14 + Math.random() * 14;
          rs.particles.push({
            x: p.x + Math.cos(ang) * rad,
            y: p.y + Math.sin(ang) * rad,
            vx: -Math.cos(ang) * 28,
            vy: -55 - Math.random() * 55,
            radius: 3.2,
            color: rs.transformColor,
            life: 0.42,
            maxLife: 0.42,
          });
        }

        const charNow = activeStageRef.current.char;
        const maxStageIdx = Math.max(0, charNow.stages.length - 1);
        if (!rs.transformSwapped && rs.transformTimer <= rs.transformDuration * 0.6) {
          rs.transformSwapped = true;
          const prevStage = rs.stageIndex;
          const nextStage = Math.min(maxStageIdx, rs.transformTargetStage);
          const isOverload = isTorre && prevStage >= maxStageIdx && nextStage >= maxStageIdx;
          const deltaStages = isOverload ? 1 : Math.max(1, nextStage - prevStage);
          rs.stageIndex = nextStage;
          rs.evolutionKi = isTorre ? 0 : nextStage >= maxStageIdx ? 100 : 0;
          rs.evolutionReady = false;
          if (isTorre) {
            rs.evolutionMastery += deltaStages;
          }

          p.baseDmg += deltaStages * (isTorre ? 5 : 4);
          const hpGain = deltaStages * 18;
          p.maxHp += hpGain;
          p.hp = Math.min(p.maxHp, p.hp + hpGain + Math.round(p.maxHp * 0.12));
          p.damageMult = Math.min(
            RUN_CAPS.maxDamageMult,
            Number((p.damageMult + deltaStages * (isTorre ? 0.06 : 0.04)).toFixed(3))
          );
          if (isTorre) {
            p.attackRate = Math.min(
              RUN_CAPS.maxAttackRate,
              Number((p.attackRate + deltaStages * 0.04).toFixed(3))
            );
            p.critChance = Math.min(
              0.68,
              Number((p.critChance + deltaStages * 0.015).toFixed(3))
            );
          }
          setRunStageIndex(nextStage);
          spawnParticles(p.x, p.y, rs.transformColor, 22, 195);
        }

        if (rs.transformTimer <= 0) {
          // Climax short separation shockwave + clear close hostile projectiles + safe enemy recovery buffer
          rs.transformWaveTimer = 0.55;
          rs.shakeTimer = Math.max(rs.shakeTimer, 0.2);
          rs.transformLabel = '';
          p.invulnTimer = Math.max(p.invulnTimer, 0.95);
          const waveRadius = 158;
          for (const e of rs.enemies) {
            e.sweepActiveTimer = 0;
            e.sweepHitCooldown = Math.max(e.sweepHitCooldown, 0.65);
            e.actionTimer = Math.max(e.actionTimer, 0.88 + Math.random() * 0.24);
            if (e.telegraphKind !== 'none') {
              e.telegraphTimer = Math.max(e.telegraphTimer, 0.58);
            }
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d <= waveRadius) {
              const nx = d > 0.5 ? dx / d : 0;
              const ny = d > 0.5 ? dy / d : -1;
              const pushAmt = e.behavior === 'boss' ? 16 : 38;
              let ex = Math.max(
                WALL_PAD + e.radius,
                Math.min(ARENA_W - WALL_PAD - e.radius, e.x + nx * pushAmt)
              );
              let ey = Math.max(
                WALL_TOP + e.radius,
                Math.min(ARENA_H - WALL_PAD - e.radius, e.y + ny * pushAmt)
              );
              for (const obs of rs.obstacles) {
                if (!isSolidObstacle(obs)) continue;
                const res = circleRectResolve(ex, ey, e.radius, obs, rs.animTime);
                ex = res.x;
                ey = res.y;
              }
              e.x = ex;
              e.y = ey;
              e.vx = nx * (e.behavior === 'boss' ? 40 : 110);
              e.vy = ny * (e.behavior === 'boss' ? 40 : 110);
              e.staggerTimer = Math.max(
                e.staggerTimer || 0,
                e.behavior === 'boss' ? 0.36 : 0.62
              );
            } else {
              e.staggerTimer = Math.max(e.staggerTimer || 0, 0.35);
            }
          }
          rs.projectiles = rs.projectiles.filter((proj) => {
            if (proj.fromPlayer) return true;
            if (Math.hypot(proj.x - p.x, proj.y - p.y) <= 175) {
              spawnParticles(proj.x, proj.y, rs.transformColor, 4, 80);
              return false;
            }
            return true;
          });
          spawnParticles(p.x, p.y, rs.transformColor, 20, 210);
          playRoomTowerSound('transform_wave', {
            charId: charNow.id,
            anime: charNow.anime,
          });
        }

        rs.particles = rs.particles.filter((pt) => {
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          return pt.life > 0;
        });
        rs.floats = rs.floats.filter((fl) => {
          fl.y -= (fl.vy ?? 30) * dt;
          fl.life -= dt;
          return fl.life > 0;
        });
        return;
      }

      if (rs.autoTransformDelay > 0 && rs.enemies.length > 0 && !rs.portalOpen) {
        rs.autoTransformDelay = Math.max(0, rs.autoTransformDelay - dt);
        if (rs.autoTransformDelay <= 0) {
          const maxChSt = Math.max(0, activeStageRef.current.char.stages.length - 1);
          const minRoomSt = getSteppedPhaseCapForWave(rs.room, maxChSt);
          const targetSt = Math.max(rs.stageIndex + 1, minRoomSt);
          if (triggerLiveTransformation(targetSt)) {
            return;
          }
        }
      }

      if (rs.slowMoTimer > 0) {
        rs.slowMoTimer = Math.max(0, rs.slowMoTimer - dt);
      }
      const enemySlowMult = rs.clash.active
        ? 0.12
        : rs.slowMoTimer > 0
        ? 0.28
        : 1;
      const enemyDt = Math.min(0.033, dt) * enemySlowMult;

      if (rs.clash.active) {
        rs.clash.elapsed += dt;
        rs.clash.playerPower = Math.max(
          0,
          Math.min(100, rs.clash.playerPower - rs.clash.drainRate * dt)
        );
        p.vx = 0;
        p.vy = 0;
        p.isMoving = false;
        p.invulnTimer = Math.max(p.invulnTimer, 0.45);
        const bossTarget = rs.enemies.find((e) => e.id === rs.clash.bossId) || rs.enemies.find((e) => e.behavior === 'boss');
        const wonClash =
          rs.clash.playerPower >= 100 ||
          (rs.clash.elapsed >= rs.clash.maxDuration && rs.clash.playerPower >= 52);
        const lostClash =
          rs.clash.playerPower <= 0 ||
          (rs.clash.elapsed >= rs.clash.maxDuration && rs.clash.playerPower < 52);

        if (wonClash) {
          const cx = rs.clash.x;
          const cy = rs.clash.y;
          const winColor = rs.clash.color;
          const winDmg = Math.max(45, Math.round(rs.clash.playerDmg * 1.45));
          if (bossTarget && bossTarget.hp > 0) {
            bossTarget.hp = Math.max(0, bossTarget.hp - winDmg);
            bossTarget.hitFlashTimer = 0.34;
            bossTarget.staggerTimer = Math.max(bossTarget.staggerTimer || 0, 1.25);
            bossTarget.telegraphKind = 'none';
            bossTarget.aoePoints = [];
            bossTarget.punishTimer = 1.1;
            rs.floats.push({
              x: bossTarget.x,
              y: bossTarget.y - bossTarget.radius - 16,
              text: `💥 ¡CHOQUE +${winDmg}! · ¡STAGGER!`,
              color: '#FACC15',
              life: 1.05,
              vy: 36,
            });
          }
          spawnParticles(cx, cy, winColor, 26, 210);
          spawnParticles(cx, cy, '#FFFFFF', 14, 165);
          rs.shakeTimer = Math.max(rs.shakeTimer, 0.32);
          rs.bannerText = '⚡ ¡DISPUTA GANADA · JEFE ATURDIDO!';
          rs.bannerTimer = 1.9;
          playRoomTowerSound('transform_wave', actorMeta);
          rs.clash.active = false;
          setClashOverlay(null);
        } else if (lostClash) {
          const cx = rs.clash.x;
          const cy = rs.clash.y;
          spawnParticles(cx, cy, '#EF4444', 18, 170);
          rs.clash.active = false;
          setClashOverlay(null);
          p.invulnTimer = 0;
          damagePlayer(Math.max(12, Math.round(rs.clash.bossDmg * 0.95)), true, '⚡ CHOQUE');
        }
      }

      if (rs.meteorCooldown > 0) {
        rs.meteorCooldown = Math.max(0, rs.meteorCooldown - enemyDt);
      }
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.lavaBurnTimer > 0) p.lavaBurnTimer = Math.max(0, p.lavaBurnTimer - dt);
      if (p.terrainVfxCooldown > 0) p.terrainVfxCooldown = Math.max(0, p.terrainVfxCooldown - dt);
      if (p.shockZapCooldown > 0) p.shockZapCooldown = Math.max(0, p.shockZapCooldown - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.manualAttackCooldown > 0) {
        p.manualAttackCooldown = Math.max(0, p.manualAttackCooldown - dt);
      }
      if (p.comboTimer > 0) {
        p.comboTimer = Math.max(0, p.comboTimer - dt);
        if (p.comboTimer <= 0) {
          p.comboHits = 0;
          p.comboMult = 1;
        }
      }
      if (p.awakeningTimer > 0) {
        p.awakeningTimer = Math.max(0, p.awakeningTimer - dt);
      }
      if (p.awakeningCooldown > 0) {
        p.awakeningCooldown = Math.max(0, p.awakeningCooldown - dt);
      }
      p.awakeningReady =
        p.awakeningTimer <= 0 &&
        p.awakeningCooldown <= 0 &&
        (p.specialCharge >= 85 ||
          p.ultimateCharge >= 85 ||
          p.hp <= p.maxHp * 0.42 ||
          rs.evolutionKi >= 85);
      if (
        rs.flashChallenge &&
        rs.flashChallenge.status === 'active' &&
        !rs.portalOpen &&
        rs.enemies.length > 0
      ) {
        rs.flashChallenge.elapsedSec += dt;
        if (rs.flashChallenge.id === 'flash_speed') {
          rs.flashChallenge.progressValue = Math.floor(rs.flashChallenge.elapsedSec);
          if (rs.flashChallenge.elapsedSec > rs.flashChallenge.timeLimitSec) {
            rs.flashChallenge.status = 'failed';
          }
        } else if (
          rs.flashChallenge.id === 'flash_combo' &&
          p.comboHits >= rs.flashChallenge.targetValue
        ) {
          rs.flashChallenge.progressValue = p.comboHits;
        }
      }
      if (p.manualHitStreakTimer > 0) {
        p.manualHitStreakTimer = Math.max(0, p.manualHitStreakTimer - dt);
        if (p.manualHitStreakTimer <= 0) {
          p.manualHitStreak = 0;
        }
      }
      if (p.overheadOrbTimer > 0) {
        p.overheadOrbTimer = Math.max(0, p.overheadOrbTimer - dt);
        if (p.overheadOrbTimer <= 0) {
          p.isGenkidamaCast = false;
        }
      }
      if (p.justDodgeActiveTimer > 0) {
        p.justDodgeActiveTimer = Math.max(0, p.justDodgeActiveTimer - dt);
      }
      if (p.justDodgeCooldown > 0) {
        const prevJd = p.justDodgeCooldown;
        p.justDodgeCooldown = Math.max(0, p.justDodgeCooldown - dt);
        if (prevJd > 0 && p.justDodgeCooldown <= 0) {
          p.justDodgeReadyAlertTimer = 1.45;
          rs.floats.push({
            x: p.x,
            y: p.y - 26,
            text: '🛡️ ¡Esquiva Justa READY!',
            color: '#2DD4BF',
            life: 0.9,
            vy: 26,
          });
        }
      }
      if (p.justDodgeEmpowerTimer > 0) {
        p.justDodgeEmpowerTimer = Math.max(0, p.justDodgeEmpowerTimer - dt);
      }
      if (p.justDodgeReadyAlertTimer > 0) {
        p.justDodgeReadyAlertTimer = Math.max(0, p.justDodgeReadyAlertTimer - dt);
      }
      if (p.ultimateBlastTimer > 0) {
        p.ultimateBlastTimer = Math.max(0, p.ultimateBlastTimer - dt);
      }
      if (p.terrainComboTimer > 0) {
        p.terrainComboTimer = Math.max(0, p.terrainComboTimer - dt);
        if (p.terrainComboTimer <= 0) {
          p.terrainComboKind = null;
        }
      }
      if (p.postDashKillTimer > 0) p.postDashKillTimer = Math.max(0, p.postDashKillTimer - dt);
      if (p.justDodgeFlashTimer > 0) p.justDodgeFlashTimer = Math.max(0, p.justDodgeFlashTimer - dt);
      if (p.attackAnimTimer > 0) {
        p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
        if (p.attackAnimTimer <= 0) {
          p.attackTier = 0;
        }
      }
      // Step Anime Technique Cast Choreography (Windup Pose -> Release Fire -> Recovery)
      if (p.techCastPhase !== 'none') {
        p.techCastTimer = Math.max(0, p.techCastTimer - dt);
        if (p.techCastPhase === 'windup' && p.techCastTimer <= 0) {
          const pending = rs.pendingTechCast;
          rs.pendingTechCast = null;
          p.techCastPhase = 'release';
          const releaseSec = pending?.slot === 'ultimate' ? 0.76 : 0.52;
          p.techCastDuration = releaseSec;
          p.techCastTimer = releaseSec;
          if (pending) {
            if (pending.slot === 'special') {
              executeTechniqueRelease(
                'special',
                pending.tech,
                pending.dmg,
                pending.isCrit,
                pending.chargeRatio,
                pending.applyChill,
                pending.aoeRadius
              );
              rs.shakeTimer = Math.max(rs.shakeTimer, 0.16);
            } else {
              executeUltimateRelease(
                pending.tech,
                pending.dmg,
                pending.aoeRadius,
                pending.isCrit,
                pending.applyChill,
                pending.comboTags
              );
            }
          }
        } else if (p.techCastPhase === 'release' && p.techCastTimer <= 0) {
          p.techCastPhase = 'none';
          p.techCastDuration = 0;
          p.techPoseId = undefined;
          p.techPattern = null;
        }
      }
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      if (playerHitRecoilRef.current.timer > 0) {
        playerHitRecoilRef.current.timer = Math.max(
          0,
          playerHitRecoilRef.current.timer - dt
        );
      }
      if (p.tacticalBuffTimer > 0) {
        p.tacticalBuffTimer = Math.max(0, p.tacticalBuffTimer - dt);
      }
      if (p.roomOpeningTimer > 0) {
        p.roomOpeningTimer = Math.max(0, p.roomOpeningTimer - dt);
      }
      // Strict rule: Ultimate charges ONLY while actively holding Cargar Ki with living enemies (never passive trickle!)
      if (p.isChargingKi && (rs.enemies.length === 0 || rs.portalOpen || rs.transformTimer > 0 || rs.clash.active)) {
        p.isChargingKi = false;
        p.specialChargeVfxCooldown = 0;
      } else if (p.isChargingKi && rs.enemies.length > 0 && !rs.portalOpen) {
        const ultRateMult =
          (hasTempBuff('ki_charge_discount') ? 1.5 : 1) *
          (hasTempBuff('special_rapid_surge') ? 1.35 : 1);
        const prevUlt = p.ultimateCharge;
        p.ultimateCharge = Math.min(100, p.ultimateCharge + 26 * ultRateMult * dt);
        if (prevUlt < 100 && p.ultimateCharge >= 100) {
          const ultTitle =
            rs.runLoadout?.ultimate.name || warriorMovesetRef.current.ultimate.name;
          rs.bannerText = `🔥 ¡${ultTitle.toUpperCase()} READY!`;
          rs.bannerTimer = 1.9;
          rs.floats.push({
            x: p.x,
            y: p.y - 30,
            text: '🔥 ¡DEFINITIVA READY!',
            color: '#FACC15',
            life: 1.0,
            vy: 28,
          });
          triggerCombatHaptic(16);
        }
        p.specialChargeVfxCooldown = Math.max(0, p.specialChargeVfxCooldown - dt);
        if (p.specialChargeVfxCooldown <= 0) {
          p.specialChargeVfxCooldown = 0.085;
          const auraCol =
            playerChibiRef.current.auraColor ||
            playerChibiRef.current.trimColor ||
            '#38BDF8';
          spawnParticles(p.x, p.y, auraCol, 2, 72);
        }
      }

      // 0. Interactive Arena Terrain Obstacles (water, quicksand, wind, ice, shock, lava)
      rs.shockPads = [];
      let terrainSpeedMult = 1;
      let windPushX = 0;
      let windPushY = 0;
      let onIce = false;
      let inQuicksand = false;
      let quicksandObs: ArenaObstacle | null = null;
      let inWater = false;
      let inLava = false;
      let targetSinkY = 0;

      if (rs.spotModifier?.id === 'energized_floor' && rs.enemies.length > 0 && !rs.portalOpen) {
        rs.energizedPulseTimer -= dt;
        if (rs.energizedPulseTimer <= 0) {
          rs.energizedPulseTimer = 3.2;
          p.specialCharge = Math.min(100, p.specialCharge + 6);
          p.tacticalBuffTimer = Math.max(p.tacticalBuffTimer, 1.3);
          pushCappedFloat(rs.floats, {
            x: p.x,
            y: p.y - 30,
            text: '⚡ +6 Especial',
            color: '#FACC15',
            life: 0.72,
            vy: 24,
          });
        }
      }

      for (const obs of rs.obstacles) {
        if (obs.kind === 'shock') {
          const cycle = (rs.animTime + (obs.phaseOffset || 0)) % 4.0;
          const charge = Math.min(1, cycle / 3.4);
          const discharging = cycle >= 3.4;
          rs.shockPads.push({ id: obs.id, charge, discharging });
          if (pointInRect(p.x, p.y, obs, 3, rs.animTime) && discharging && p.dashTimer <= 0 && p.shockZapCooldown <= 0) {
            p.shockZapCooldown = 1.05;
            rs.terrainContacts.push({ kind: 'shock', x: p.x, y: p.y, color: '#38BDF8' });
            if (rs.spotModifier?.id === 'energized_floor') {
              p.specialCharge = Math.min(100, p.specialCharge + 10);
              p.tacticalBuffTimer = Math.max(p.tacticalBuffTimer, 1.6);
              pushCappedFloat(rs.floats, {
                x: p.x,
                y: p.y - 26,
                text: '⚡ Suelo +10 Especial',
                color: '#FACC15',
                life: 0.8,
                vy: 28,
              });
            } else {
              damagePlayer(
                Math.max(6, Math.round((isTorre ? 13 : 10) * (1 - p.lavaResist))),
                true,
                '⚡ DESCARGA'
              );
            }
          }
        } else if (obs.kind === 'water' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          inWater = true;
          terrainSpeedMult = Math.min(terrainSpeedMult, p.waterMastery ? 1.08 : 0.72);
          targetSinkY = Math.max(targetSinkY, 0.16);
        } else if (obs.kind === 'quicksand' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          inQuicksand = true;
          quicksandObs = obs;
          terrainSpeedMult = Math.min(terrainSpeedMult, p.waterMastery ? 0.9 : 0.66);
        } else if (obs.kind === 'lava' && pointInRect(p.x, p.y, obs, 3, rs.animTime)) {
          inLava = true;
          terrainSpeedMult = Math.min(terrainSpeedMult, 0.88);
        } else if (obs.kind === 'wind' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          windPushX += (obs.windDirX ?? 0) * 58;
          windPushY += (obs.windDirY ?? -1) * 58;
          if (p.terrainVfxCooldown <= 0) {
            rs.terrainContacts.push({ kind: 'wind', x: p.x, y: p.y, color: '#5EEAD4' });
            p.terrainVfxCooldown = 0.22;
          }
        } else if (obs.kind === 'ice' && pointInRect(p.x, p.y, obs, 2, rs.animTime)) {
          onIce = true;
          if (p.terrainVfxCooldown <= 0 && (Math.hypot(p.vx, p.vy) > 18 || p.dashTimer > 0)) {
            rs.terrainContacts.push({ kind: 'ice', x: p.x, y: p.y, color: '#BAE6FD' });
            p.terrainVfxCooldown = 0.14;
          }
        }
      }

      // 1. Player Movement (uninterrupted mid-movement Dash + seamless transition + wall-slide)
      let moveX = 0;
      let moveY = 0;
      const prevVx = p.vx;
      const prevVy = p.vy;
      if (joyRef.current.active) {
        moveX = joyRef.current.dx;
        moveY = joyRef.current.dy;
      } else {
        const keys = keysRef.current;
        if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
        if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
        if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveX += 1;
        const mag = Math.hypot(moveX, moveY);
        if (mag > 1) {
          moveX /= mag;
          moveY /= mag;
        }
      }
      if (p.isChargingKi && Math.hypot(moveX, moveY) > 0.14) {
        // Clean Ki-charge cancellation when starting movement: preserves 100% of specialCharge & ultimateCharge
        p.isChargingKi = false;
        p.specialChargeVfxCooldown = 0;
      }

      const buffSpeedMult =
        (p.tacticalBuffTimer > 0 ? 1.16 : 1) *
        (p.awakeningTimer > 0 ? 1.18 : 1) *
        (p.roomOpeningTimer > 0 && p.roomOpeningBoost > 0
          ? 1 + 0.12 * p.roomOpeningBoost
          : 1) *
        waveMod.playerSpeedMult *
        (rs.spotModifier?.playerSpeedMult || 1) *
        terrainSpeedMult *
        (p.isChargingKi ? 0.46 : 1);
      const effSpeed = Math.min(170, p.moveSpeed * buffSpeedMult);
      const targetVx = moveX * effSpeed;
      const targetVy = moveY * effSpeed;
      const moveMag = Math.hypot(moveX, moveY);
      const inputVx =
        onIce && !p.waterMastery
          ? prevVx * 0.9 + targetVx * 0.16 + windPushX * 0.25
          : prevVx + (targetVx - prevVx) * (1 - Math.exp(-(moveMag > 0.08 ? 13.5 : 12.0) * dt)) + windPushX * (1 - Math.exp(-10 * dt));
      const inputVy =
        onIce && !p.waterMastery
          ? prevVy * 0.9 + targetVy * 0.16 + windPushY * 0.25
          : prevVy + (targetVy - prevVy) * (1 - Math.exp(-(moveMag > 0.08 ? 13.5 : 12.0) * dt)) + windPushY * (1 - Math.exp(-10 * dt));

      const wasDashing = p.dashTimer > 0;
      if (wasDashing) {
        const dashDt = Math.min(dt, p.dashTimer);
        const remDt = Math.max(0, dt - dashDt);
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        const dashSpeed =
          244 *
          (p.terrainComboTimer > 0 && p.terrainComboKind === 'wind' ? 1.1 : 1);
        const dvx = p.dashDirX * dashSpeed;
        const dvy = p.dashDirY * dashSpeed;
        p.x += dvx * dashDt + inputVx * remDt;
        p.y += dvy * dashDt + inputVy * remDt;
        if (p.dashTimer > 0) {
          p.vx = dvx;
          p.vy = dvy;
        } else {
          // Seamless post-dash continuation on the exact frame Dash ends (zero stutter)
          p.vx = inputVx;
          p.vy = inputVy;
        }
      } else {
        p.vx = Math.abs(inputVx) < 1.5 && moveMag <= 0.05 && !onIce ? 0 : inputVx;
        p.vy = Math.abs(inputVy) < 1.5 && moveMag <= 0.05 && !onIce ? 0 : inputVy;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }

      // Subtle funnel center pull when standing inside quicksand
      if (inQuicksand && quicksandObs && p.dashTimer <= 0 && moveMag < 0.08) {
        const qcx = quicksandObs.x + quicksandObs.w * 0.5;
        const qcy = quicksandObs.y + quicksandObs.h * 0.5;
        const qdx = qcx - p.x;
        const qdy = qcy - p.y;
        const qd = Math.hypot(qdx, qdy);
        if (qd > 3) {
          p.x += (qdx / qd) * 12 * dt;
          p.y += (qdy / qd) * 12 * dt;
        }
      }

      const minBoundX = WALL_PAD + PLAYER_RADIUS;
      const maxBoundX = ARENA_W - WALL_PAD - PLAYER_RADIUS;
      const nearNorthStairMouth =
        isTorre && rs.portalOpen && Math.abs(p.x - ARENA_W / 2) <= 52;
      const minClampY = nearNorthStairMouth ? WALL_TOP - 28 : WALL_TOP + PLAYER_RADIUS;
      const maxBoundY = ARENA_H - WALL_PAD - PLAYER_RADIUS;
      if (p.x < minBoundX) {
        p.x = minBoundX;
        if (p.vx < 0) p.vx = 0;
      } else if (p.x > maxBoundX) {
        p.x = maxBoundX;
        if (p.vx > 0) p.vx = 0;
      }
      if (p.y < minClampY) {
        p.y = minClampY;
        if (p.vy < 0) p.vy = 0;
      } else if (p.y > maxBoundY) {
        p.y = maxBoundY;
        if (p.vy > 0) p.vy = 0;
      }
      if (isTorre && rs.portalOpen && p.y < WALL_TOP + PLAYER_RADIUS) {
        p.x = Math.max(ARENA_W / 2 - 44, Math.min(ARENA_W / 2 + 44, p.x));
      }
      rs.stairClimbProgress =
        isTorre && rs.portalOpen && Math.abs(p.x - ARENA_W / 2) <= 52
          ? Math.max(0, Math.min(1, (WALL_TOP + 12 - p.y) / 30))
          : 0;
      for (let pass = 0; pass < 2; pass += 1) {
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const prevX = p.x;
          const prevY = p.y;
          const res = circleRectResolve(p.x, p.y, PLAYER_RADIUS, obs, rs.animTime);
          p.x = res.x;
          p.y = res.y;
          if (res.hit) {
            const pushDx = res.x - prevX;
            const pushDy = res.y - prevY;
            const pLen = Math.hypot(pushDx, pushDy);
            if (pLen > 0.0001) {
              const nx = pushDx / pLen;
              const ny = pushDy / pLen;
              // Continuous sliding velocity projection for both walking & dashing
              const vn = p.vx * nx + p.vy * ny;
              if (vn < 0) {
                p.vx -= vn * nx;
                p.vy -= vn * ny;
              }
              if (pass === 0 && wasDashing) {
                const dot = p.dashDirX * nx + p.dashDirY * ny;
                const slideX = p.dashDirX - dot * nx;
                const slideY = p.dashDirY - dot * ny;
                p.x += slideX * 78 * dt;
                p.y += slideY * 78 * dt;
              }
            }
          }
        }
      }

      if (inWater) {
        p.terrainComboKind = 'water';
        p.terrainComboTimer = 2.6;
      } else if (onIce) {
        p.terrainComboKind = 'ice';
        p.terrainComboTimer = 2.6;
      } else if (Math.abs(windPushX) > 1 || Math.abs(windPushY) > 1) {
        p.terrainComboKind = 'wind';
        p.terrainComboTimer = 2.6;
      }

      const prevSpeedMag = Math.hypot(prevVx, prevVy);
      const playerSpeed = Math.hypot(p.vx, p.vy);
      const hasActiveMoveInput =
        (joyRef.current.active && Math.hypot(joyRef.current.dx, joyRef.current.dy) > 0.08) ||
        moveMag > 0.08 ||
        p.dashTimer > 0;
      p.isMoving = playerSpeed > 10 || p.dashTimer > 0;
      if (p.isMoving) {
        const desiredAngle = Math.atan2(p.vy, p.vx);
        const angDelta = angleDiffRad(desiredAngle, p.facingAngle);
        // Subtle braking/turn dust on sharp direction reversals while running fast
        if (
          !inWater &&
          !onIce &&
          prevSpeedMag > 65 &&
          Math.abs(angDelta) > 1.38 &&
          p.dashTimer <= 0 &&
          Math.random() < 0.35
        ) {
          spawnParticles(p.x, p.y + PLAYER_RADIUS * 0.5, '#CBD5E1', 2, 34);
        }
        p.facingAngle += angDelta * (1 - Math.exp(-(p.dashTimer > 0 ? 22 : 16) * dt));
        p.lastUsefulAimAngle = desiredAngle;
        p.walkPhase += dt * Math.max(4.5, Math.min(9.5, playerSpeed * 0.085));
      } else if (!inWater && !onIce && prevSpeedMag > 72 && moveMag <= 0.05 && Math.random() < 0.45) {
        // Subtle stop puff when braking from a full sprint
        spawnParticles(p.x, p.y + PLAYER_RADIUS * 0.5, '#CBD5E1', 2, 26);
      }

      // Interactive contact VFX & exact terrain rules
      if (inLava) {
        if (p.terrainVfxCooldown <= 0) {
          rs.terrainContacts.push({ kind: 'lava', x: p.x, y: p.y, color: '#F97316' });
          p.terrainVfxCooldown = 0.16;
        }
        if (p.dashTimer <= 0) {
          // Keep visual burn aura intense while standing on lava & tick continuous fire DoT
          if (p.lavaBurnTimer <= 0) {
            p.lavaBurnTimer = 0.78;
            damagePlayer(
              Math.max(6, Math.round((isTorre ? 16 : 12) * (1 - p.lavaResist))),
              true,
              '🔥 LAVA'
            );
          } else {
            p.lavaBurnTimer = Math.max(p.lavaBurnTimer, 0.35);
          }
        }
      }
      if (inQuicksand) {
        if (!hasActiveMoveInput && playerSpeed < 22) {
          const prevQs = p.quicksandTimer;
          p.quicksandTimer += dt;
          if (prevQs < 0.5 && p.quicksandTimer >= 0.5) {
            rs.floats.push({
              x: p.x,
              y: p.y - 26,
              text: '⏳ ¡HUNDIÉNDOSE!',
              color: '#F59E0B',
              life: 0.75,
              vy: 24,
            });
          }
          if (p.quicksandTimer >= 0.5) {
            const sinkProg = Math.min(1, (p.quicksandTimer - 0.5) / 1.5);
            targetSinkY = Math.max(targetSinkY, 0.14 + sinkProg * 0.96);
            if (p.terrainVfxCooldown <= 0) {
              rs.terrainContacts.push({ kind: 'quicksand', x: p.x, y: p.y, color: '#D97706' });
              p.terrainVfxCooldown = 0.18;
            }
          } else {
            targetSinkY = Math.max(targetSinkY, 0.06);
          }
          if (p.quicksandTimer >= 2.0) {
            p.playerSinkY = 1.15;
            damagePlayer(p.hp + 9999, true, '⏳ ¡TRAGADO!', true);
            return;
          }
        } else {
          // Moving immediately stops sinking and resets lethal timer
          p.quicksandTimer = 0;
          targetSinkY = Math.max(targetSinkY, 0.08);
          if (p.terrainVfxCooldown <= 0 && playerSpeed > 18) {
            rs.terrainContacts.push({ kind: 'quicksand', x: p.x, y: p.y, color: '#F59E0B' });
            p.terrainVfxCooldown = 0.22;
          }
        }
      } else {
        p.quicksandTimer = 0;
      }
      if (inWater && p.terrainVfxCooldown <= 0 && (playerSpeed > 16 || p.dashTimer > 0)) {
        rs.terrainContacts.push({ kind: 'water', x: p.x, y: p.y, color: '#38BDF8' });
        p.terrainVfxCooldown = 0.16;
      }
      p.playerSinkY += (targetSinkY - p.playerSinkY) * Math.min(1, dt * 13);

      const triggerHazardBrief = (
        id: string,
        icon: string,
        label: string,
        desc: string,
        color: string
      ) => {
        if (rs.seenHazardKinds.has(id)) return;
        rs.seenHazardKinds.add(id);
        rs.obstacleNotice = { id, icon, label, desc, color };
        rs.obstacleNoticeTimer = 2.0;
      };
      if (inQuicksand) {
        triggerHazardBrief(
          'quicksand',
          '⏳',
          'Arena Movediza',
          '0.5s Hunde · 2s Letal (muévete para salir)',
          '#F59E0B'
        );
      } else if (inLava) {
        triggerHazardBrief(
          'lava',
          '🔥',
          'Lava',
          'Quema intensamente al pisarla',
          '#F97316'
        );
      } else if (inWater) {
        triggerHazardBrief(
          'water',
          '💧',
          'Agua',
          'Ralentiza · Salpica al caminar',
          '#38BDF8'
        );
      } else if (onIce) {
        triggerHazardBrief(
          'ice',
          '❄️',
          'Hielo',
          'Desliza con inercia al girar o frenar',
          '#BAE6FD'
        );
      } else if (Math.abs(windPushX) > 1 || Math.abs(windPushY) > 1) {
        triggerHazardBrief(
          'wind',
          '💨',
          'Túnel de Viento',
          'Corriente direccional · Impulsa o desvía el paso',
          '#5EEAD4'
        );
      }

      rs.playerTerrainStatus = {
        wet: inWater,
        sinking: inQuicksand && p.quicksandTimer >= 0.5,
        sinkingPct:
          inQuicksand && p.quicksandTimer >= 0.5
            ? Math.min(100, Math.round(((p.quicksandTimer - 0.5) / 1.5) * 100))
            : 0,
        burning: inLava || p.lavaBurnTimer > 0,
        slidingIce: onIce,
      };

      const waveRatio = Math.max(0, Math.min(1, (rs.room - 1) / 99));
      const tRoom = Math.max(0, rs.room - 1);

      // 1b. Periodic Falling Meteorites on Selected Waves (always 2.0-3.0s ground warning first)
      const isBossWave = isTorre ? rs.room % 5 === 0 : isTowerBossWave(rs.room);
      const isRespiteWave = isTorre ? false : isTowerRespiteWave(rs.room);
      const activePact = RISK_PACT_MAP[rs.riskPact] || RISK_PACT_MAP.normal;
      const meteorWaveActive =
        !isRespiteWave &&
        (waveMod.hasMeteors ||
          activePact.extraMeteors ||
          Boolean(rs.activeRoomPath?.forceMeteors) ||
          (!isTorre && rs.room >= 4 && rs.room % 4 === 0) ||
          (isBossWave && rs.room >= 20));

      if (
        meteorWaveActive &&
        rs.enemies.length > 0 &&
        !rs.portalOpen &&
        rs.meteorCooldown <= 0 &&
        rs.meteorStrikes.length < 2
      ) {
        const dropCount = isBossWave || rs.room >= 30 ? 2 : 1;
        for (let m = 0; m < dropCount; m += 1) {
          if (rs.meteorStrikes.length >= 2) break;
          let mx = Math.max(
            WALL_PAD + 46,
            Math.min(ARENA_W - WALL_PAD - 46, p.x + (Math.random() - 0.5) * 180)
          );
          let my = Math.max(
            WALL_TOP + 54,
            Math.min(ARENA_H - WALL_PAD - 48, p.y + (Math.random() - 0.5) * 170)
          );
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const res = circleRectResolve(mx, my, 24, obs, rs.animTime);
            mx = res.x;
            my = res.y;
          }
          const refAtk =
            rs.enemies[0]?.atk ||
            Math.round(11 + tRoom * 0.92 + Math.pow(tRoom, 1.08) * 0.32);
          const meteorDmg = Math.max(11, Math.round(refAtk * 1.12));
          const fallDuration = 2.9 + Math.random() * 0.55;
          rs.meteorStrikes.push({
            id: nextEnemyIdRef.current++,
            x: mx,
            y: my,
            r: 38,
            timer: fallDuration,
            maxTimer: fallDuration,
            damage: meteorDmg,
            color: '#F97316',
          });
        }
        rs.meteorCooldown = isBossWave ? 3.8 : 4.2;
      }

      if (rs.meteorStrikes.length > 0) {
        const activeMeteors: ArenaHazardTelegraph[] = [];
        for (const st of rs.meteorStrikes) {
          st.timer -= enemyDt;
          if (st.timer <= 0) {
            spawnParticles(st.x, st.y, '#F97316', 16, 155);
            spawnParticles(st.x, st.y, '#FACC15', 8, 105);
            rs.shakeTimer = Math.max(rs.shakeTimer, 0.14);
            playRoomTowerSound('lava', actorMeta);
            if (Math.hypot(p.x - st.x, p.y - st.y) <= st.r + PLAYER_RADIUS * 0.5) {
              damagePlayer(st.damage, false, '☄️ METEORO');
            }
            const splashEnemyDmg = Math.max(10, Math.round(p.baseDmg * 1.25));
            for (const e of rs.enemies) {
              if (e.hp > 0 && Math.hypot(e.x - st.x, e.y - st.y) <= st.r + e.radius * 0.4) {
                e.hp = Math.max(0, e.hp - splashEnemyDmg);
                e.hitFlashTimer = 0.14;
                rs.floats.push({
                  x: e.x,
                  y: e.y - e.radius - 8,
                  text: `☄️ ${splashEnemyDmg}`,
                  color: '#FB923C',
                  life: 0.6,
                });
              }
            }
          } else {
            activeMeteors.push(st);
          }
        }
        rs.meteorStrikes = activeMeteors;
      }

      // 1c. Aura Pulse Upgrade
      if (p.auraPulseLevel > 0 && rs.enemies.length > 0) {
        p.auraPulseTimer -= dt;
        if (p.auraPulseTimer <= 0) {
          p.auraPulseTimer = 3.5;
          const pulseDmg = Math.max(
            8,
            Math.round(p.baseDmg * p.damageMult * (0.42 + p.auraPulseLevel * 0.24))
          );
          for (const e of rs.enemies) {
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            const d = Math.hypot(dx, dy);
            if (d <= 98) {
              e.hp = Math.max(0, e.hp - pulseDmg);
              e.hitFlashTimer = 0.16;
              if (d > 1) {
                const pushSpd = e.behavior === 'boss' ? 42 : 210;
                e.recoilVx = (e.recoilVx || 0) + (dx / d) * pushSpd;
                e.recoilVy = (e.recoilVy || 0) + (dy / d) * pushSpd;
                if (e.behavior !== 'boss') {
                  e.staggerTimer = Math.max(e.staggerTimer || 0, 0.2);
                }
              }
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 6,
                text: `💫 ${pulseDmg}`,
                color: '#A855F7',
                life: 0.55,
              });
            }
          }
          spawnParticles(p.x, p.y, '#8B5CF6', 8, 95);
        }
      }

      // 2. Manual Sight-Cone Reference + Explicit Hold-to-Burst for Ataque 1 (Zero auto-fire)
      const nearestEnemy = findConeTargetEnemy(p, rs.enemies);
      if (
        rs.enemies.length === 0 ||
        rs.portalOpen ||
        rs.transformTimer > 0 ||
        rs.clash.active ||
        rs.finisherTimer > 0
      ) {
        basicHoldRef.current = { active: false, pointerId: null };
      } else if (
        basicHoldRef.current.active &&
        !p.isChargingKi &&
        p.manualAttackCooldown <= 0
      ) {
        triggerManualBasicAttack();
      }

      // 2b. Autonomous 3D Companion Pet AI (Per-Pet Unique 3D Choreography + Distinct FX/Sound + Overdrive)
      const activePet = equippedPetRef.current;
      const petRt = petStateRef.current;
      if (petRt.castFlashTimer > 0) {
        petRt.castFlashTimer = Math.max(0, petRt.castFlashTimer - dt);
      }
      if (petRt.shockwaveTimer > 0) {
        petRt.shockwaveTimer = Math.max(0, petRt.shockwaveTimer - dt);
      }

      if (activePet) {
        const petSig = getPetUniqueSignature(activePet);
        const petOverdrive = hasTempBuff('pet_overdrive_boost');
        petRt.animStyle = petSig.animStyle;
        petRt.angle += dt * activePet.orbitSpeed * 0.56 * (petOverdrive ? 1.2 : 1);
        let targetPetX = p.x + Math.cos(petRt.angle) * activePet.orbitRadius;
        let targetPetY = p.y + Math.sin(petRt.angle) * activePet.orbitRadius * 0.7;
        for (const obs of rs.obstacles) {
          if (obs.kind !== 'lava') continue;
          if (pointInRect(targetPetX, targetPetY, obs, 14, rs.animTime)) {
            const safeAng = Math.atan2(p.y - (obs.y + obs.h / 2), p.x - (obs.x + obs.w / 2));
            targetPetX = p.x + Math.cos(safeAng) * (activePet.orbitRadius * 0.65);
            targetPetY = p.y + Math.sin(safeAng) * (activePet.orbitRadius * 0.65);
            break;
          }
        }
        const petTarget =
          rs.enemies.find((e) => e.behavior === 'boss' && e.hp > 0) || nearestEnemy;
        const aimAngle = petTarget
          ? Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x)
          : p.facingAngle;
        if (petRt.facingAngle === undefined) {
          petRt.facingAngle = aimAngle;
        } else if (petRt.castFlashTimer > 0 || petTarget) {
          const diff = angleDiffRad(aimAngle, petRt.facingAngle);
          petRt.facingAngle += diff * Math.min(1, dt * 14);
        }

        if (petRt.castFlashTimer > 0 && (petRt.castFlashMax || 0) > 0) {
          const prog = 1 - Math.max(0, Math.min(1, petRt.castFlashTimer / (petRt.castFlashMax || 0.3)));
          const lungePhase = Math.sin(prog * Math.PI);
          const lungeAng = petRt.facingAngle ?? aimAngle;
          targetPetX += Math.cos(lungeAng) * petSig.lungeDist * lungePhase;
          targetPetY += Math.sin(lungeAng) * petSig.lungeDist * lungePhase * 0.75;
        }
        targetPetX = Math.max(WALL_PAD + 14, Math.min(ARENA_W - WALL_PAD - 14, targetPetX));
        targetPetY = Math.max(WALL_TOP + 14, Math.min(ARENA_H - WALL_PAD - 14, targetPetY));
        const followRate = Math.min(1, dt * 6.8);
        petRt.x += (targetPetX - petRt.x) * followRate;
        petRt.y += (targetPetY - petRt.y) * followRate;

        if (rs.enemies.length > 0) {
          const petBeastCombo = activeSynSet.has('syn_vinculo_bestial');
          const petMastery = equippedPetMasteryRef.current;
          const masteryPowerMult = 1 + petMastery.powerBonusPct / 100;
          const masteryCdMult = Math.max(0.75, 1 - petMastery.cooldownReductionPct / 100);
          const petPowerMult =
            (1 + p.petPowerBonus) *
            (petBeastCombo ? 1.22 : 1) *
            masteryPowerMult *
            (petOverdrive ? 1.4 : 1);
          const petCd =
            activePet.cooldownSec *
            p.petCooldownMult *
            masteryCdMult *
            (petOverdrive ? 0.65 : 1);
          petRt.cooldownTimer -= dt;
          if (petRt.cooldownTimer <= 0) {
            if (petBeastCombo && p.hp > 0 && p.hp < p.maxHp) {
              p.hp = Math.min(p.maxHp, p.hp + 2);
            }
            const castDur = petSig.castDuration;
            if (activePet.abilityKind === 'projectile' && petTarget) {
              petRt.cooldownTimer = petCd;
              petRt.castFlashMax = castDur;
              petRt.castFlashTimer = castDur;
              const baseAng = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
              petRt.facingAngle = baseAng;
              const shotCount = activePet.shotCount || (activePet.id === 'pet_drago_orb' ? 2 : 1);
              const pierceCount = activePet.pierceCount ?? (activePet.id === 'pet_ignisaur' ? 1 : 0);
              const petDmg = Math.max(
                7,
                Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
              );
              for (let s = 0; s < shotCount; s += 1) {
                const ang = baseAng + (s - (shotCount - 1) / 2) * 0.16;
                pushCappedProjectile(rs.projectiles, {
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x + Math.cos(ang) * 8,
                  y: petRt.y + Math.sin(ang) * 8,
                  vx: Math.cos(ang) * 188,
                  vy: Math.sin(ang) * 188,
                  radius: 5.5,
                  damage: petDmg,
                  style: petSig.projStyle,
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: pierceCount,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 3.4,
                  visualPattern: petSig.visualPattern,
                  impactKind: petSig.impactKind,
                  variantSeed: petSig.signatureSeed + s,
                });
              }
              pushTechImpact(
                petRt.x + Math.cos(baseAng) * 10,
                petRt.y + Math.sin(baseAng) * 10,
                20,
                activePet.accentColor,
                activePet.secondaryColor,
                petSig.impactKind,
                baseAng,
                0.24
              );
              spawnParticles(petRt.x, petRt.y, activePet.accentColor, 6, 95);
              playRoomTowerSound('pet', {
                elementEffect: activePet.elementEffect,
                petPitch: petSig.pitchOffset,
              });
            } else if (activePet.abilityKind === 'shockwave') {
              const closeEnemy = rs.enemies.some(
                (e) => Math.hypot(e.x - p.x, e.y - p.y) <= 165
              );
              if (closeEnemy || activePet.id === 'pet_hydra_orb' || activePet.id === 'pet_mewpsy') {
                petRt.cooldownTimer = petCd;
                petRt.castFlashMax = castDur;
                petRt.castFlashTimer = castDur;
                petRt.shockwaveTimer = 0.42;
                petRt.shockwaveX = petRt.x;
                petRt.shockwaveY = petRt.y;

                const waveDmg = Math.max(
                  10,
                  Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
                );
                for (const e of rs.enemies) {
                  const dx = e.x - petRt.x;
                  const dy = e.y - petRt.y;
                  const d = Math.hypot(dx, dy);
                  if (d <= 132) {
                    e.hp = Math.max(0, e.hp - waveDmg);
                    e.hitFlashTimer = 0.14;
                    applyElementalToEnemy(
                      e,
                      activePet.elementEffect,
                      false,
                      waveDmg,
                      activeSynSet,
                      elemMult
                    );
                    if (d > 1) {
                      const pushSpd = e.behavior === 'boss' ? 36 : 170;
                      e.recoilVx = (e.recoilVx || 0) + (dx / d) * pushSpd;
                      e.recoilVy = (e.recoilVy || 0) + (dy / d) * pushSpd;
                    }
                    rs.floats.push({
                      x: e.x,
                      y: e.y - e.radius - 6,
                      text: `🐾 ${waveDmg}`,
                      color: activePet.accentColor,
                      life: 0.6,
                    });
                  }
                }
                if (
                  (activePet.id === 'pet_hydra_orb' || activePet.id === 'pet_mewpsy') &&
                  petTarget
                ) {
                  const ang = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
                  petRt.facingAngle = ang;
                  pushCappedProjectile(rs.projectiles, {
                    fromPlayer: true,
                    fromPet: true,
                    elementEffect: activePet.elementEffect,
                    x: petRt.x,
                    y: petRt.y,
                    vx: Math.cos(ang) * 178,
                    vy: Math.sin(ang) * 178,
                    radius: 6.2,
                    damage: Math.round(waveDmg * 0.68),
                    style: petSig.projStyle,
                    color: activePet.accentColor,
                    coreColor: activePet.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    life: 3.4,
                    visualPattern: petSig.visualPattern,
                    impactKind: petSig.impactKind,
                    variantSeed: petSig.signatureSeed,
                  });
                }
                pushTechImpact(
                  petRt.x,
                  petRt.y,
                  42,
                  activePet.accentColor,
                  activePet.secondaryColor,
                  petSig.impactKind,
                  petRt.facingAngle ?? aimAngle,
                  0.34
                );
                spawnParticles(petRt.x, petRt.y, activePet.accentColor, 10, 125);
                playRoomTowerSound('pet', {
                  elementEffect: activePet.elementEffect,
                  petPitch: petSig.pitchOffset,
                });
              } else {
                petRt.cooldownTimer = 0.3;
              }
            } else if (activePet.abilityKind === 'shield_pulse') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashMax = castDur;
              petRt.castFlashTimer = castDur;
              petRt.shockwaveTimer = 0.44;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;
              petRt.facingAngle = Math.atan2(p.y - petRt.y, p.x - petRt.x);

              const healAmt = Math.max(
                5,
                Math.round(p.maxHp * activePet.powerFactor * petPowerMult * 0.85)
              );
              p.hp = Math.min(p.maxHp, p.hp + healAmt);
              const maxShields = Math.max(1, Math.min(2, p.shieldPerRoomCap + 1));
              if (p.shieldCharges < maxShields) {
                p.shieldCharges += 1;
              }
              pushTechImpact(
                p.x,
                p.y,
                34,
                activePet.accentColor,
                activePet.secondaryColor,
                petSig.impactKind,
                petRt.facingAngle,
                0.32
              );
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: `🐾 +${healAmt} HP 🛡️`,
                color: '#38BDF8',
                life: 0.85,
              });
              spawnParticles(p.x, p.y, activePet.accentColor, 10, 115);
              playRoomTowerSound('pet', {
                elementEffect: activePet.elementEffect,
                petPitch: petSig.pitchOffset,
              });
            } else if (activePet.abilityKind === 'tactical_aura') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashMax = castDur;
              petRt.castFlashTimer = castDur;
              petRt.shockwaveTimer = 0.4;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;
              p.tacticalBuffTimer = 2.6;
              p.dashCooldown = Math.max(0, p.dashCooldown - 0.55);

              if (petTarget) {
                const ang = Math.atan2(petTarget.y - petRt.y, petTarget.x - petRt.x);
                petRt.facingAngle = ang;
                const tacDmg = Math.max(
                  9,
                  Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
                );
                pushCappedProjectile(rs.projectiles, {
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 188,
                  vy: Math.sin(ang) * 188,
                  radius: 5.8,
                  damage: tacDmg,
                  style: petSig.projStyle,
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 3.4,
                  visualPattern: petSig.visualPattern,
                  impactKind: petSig.impactKind,
                  variantSeed: petSig.signatureSeed,
                });
              }
              pushTechImpact(
                petRt.x,
                petRt.y,
                30,
                activePet.accentColor,
                activePet.secondaryColor,
                petSig.impactKind,
                petRt.facingAngle ?? aimAngle,
                0.3
              );
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: `🐾 ${petSig.abilityVerb}`,
                color: activePet.accentColor,
                life: 0.75,
              });
              spawnParticles(p.x, p.y, activePet.accentColor, 8, 108);
              playRoomTowerSound('pet', {
                elementEffect: activePet.elementEffect,
                petPitch: petSig.pitchOffset,
              });
            }
          }
        }
      }

      // 2c. Collectible 3D Berries Physics, Magnet Pull & Pickup (HP + Evolution Ki + Fruits — NEVER Ultimate)
      if (rs.berries.length > 0) {
        const maxChB = Math.max(0, activeStageRef.current.char.stages.length - 1);
        const stepCapB = getSteppedPhaseCapForWave(rs.room, maxChB);
        const nextBerries: RoomBerry[] = [];
        for (const b of rs.berries) {
          b.life -= dt;
          if (b.life <= 0) continue;
          b.x = Math.max(WALL_PAD + 14, Math.min(ARENA_W - WALL_PAD - 14, b.x + b.vx * dt));
          b.y = Math.max(WALL_TOP + 16, Math.min(ARENA_H - WALL_PAD - 16, b.y + b.vy * dt));
          for (const obs of rs.obstacles) {
            if (!isSolidObstacle(obs)) continue;
            const bRes = circleRectResolve(b.x, b.y, 12, obs, rs.animTime);
            b.x = bRes.x;
            b.y = bRes.y;
          }
          b.vx *= Math.pow(0.06, dt);
          b.vy *= Math.pow(0.06, dt);
          b.vz -= 360 * dt;
          b.z += b.vz * dt;
          if (b.z < 0) {
            b.z = 0;
            b.vz = Math.abs(b.vz) > 35 ? Math.abs(b.vz) * 0.45 : 0;
          }

          const bDx = p.x - b.x;
          const bDy = p.y - b.y;
          const bDist = Math.hypot(bDx, bDy);
          if ((bDist <= 95 || rs.enemies.length === 0) && bDist > 1) {
            const pullSpd = rs.enemies.length === 0 ? 290 : 210;
            b.x += (bDx / bDist) * pullSpd * dt;
            b.y += (bDy / bDist) * pullSpd * dt;
          }
          if (bDist <= 42) {
            b.absorbedScale = Math.max(0.25, b.absorbedScale - dt * 5.2);
          } else if (b.absorbedScale < 1) {
            b.absorbedScale = Math.min(1, b.absorbedScale + dt * 3.0);
          }
          const postDist = Math.hypot(p.x - b.x, p.y - b.y);
          if (postDist <= 20 || (postDist <= 28 && b.absorbedScale <= 0.35)) {
            const healAmt = Math.max(8, Math.round(p.maxHp * b.healPct));
            p.hp = Math.min(p.maxHp, p.hp + healAmt);
            rs.berriesCollected += 1;
            rs.runSecondaryEarned += b.fruitBonus;
            if (isTorre || rs.stageIndex < maxChB) {
              const bKi = Math.max(1, Math.round(b.kiGain * (rs.spotModifier?.kiGainMult ?? 1)));
              rs.evolutionKi = Math.min(100, rs.evolutionKi + bKi);
              if (
                rs.evolutionKi >= 100 &&
                (rs.stageIndex < stepCapB || (isTorre && rs.room >= 90 && rs.stageIndex >= maxChB))
              ) {
                rs.evolutionReady = true;
              }
            }
            playRoomTowerSound('berry_pickup');
            triggerCombatHaptic(14);
            spawnParticles(b.x, b.y, b.glowColor || '#FACC15', 8, 110);
            rs.floats.push({
              x: b.x,
              y: b.y - 18,
              text: `🍇 +${healAmt} HP · +${b.kiGain}% Evo`,
              color: '#34D399',
              life: 0.85,
              vy: 28,
            });
            continue;
          }
          nextBerries.push(b);
        }
        rs.berries = nextBerries;
      }

      // 3. Enemies & Bosses (Smooth Scaling + Telegraphed Shots + Anti-Stacking + Anti-Corner Pin)
      let activeEnemyProjCount = 0;
      for (let pi = 0; pi < rs.projectiles.length; pi += 1) {
        if (!rs.projectiles[pi].fromPlayer) activeEnemyProjCount += 1;
      }

      const maxEnemyWalkSpeed = Math.min(
        ENEMY_MAX_WALK_SPEED,
        Math.max(38, p.moveSpeed * 0.54)
      );

      for (const e of rs.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - enemyDt);
        if ((e.staggerTimer || 0) > 0) e.staggerTimer = Math.max(0, (e.staggerTimer || 0) - dt);
        if ((e.markedTimer || 0) > 0) e.markedTimer = Math.max(0, (e.markedTimer || 0) - enemyDt);
        if (e.isGoldenChest && e.hp > 0) {
          e.goldenEscapeTimer = Math.max(0, (e.goldenEscapeTimer ?? 14) - dt);
          if ((e.goldenEscapeTimer ?? 0) <= 0) {
            continue;
          }
        }
        if ((e.turnPauseTimer || 0) > 0) e.turnPauseTimer = Math.max(0, (e.turnPauseTimer || 0) - enemyDt);
        if ((e.dashLungeTimer || 0) > 0) {
          e.dashLungeTimer = Math.max(0, (e.dashLungeTimer || 0) - enemyDt);
          if (e.dashLungeTimer <= 0) {
            e.turnPauseTimer = Math.max(e.turnPauseTimer || 0, 0.3);
          }
        }
        if ((e.hazardBurnTimer || 0) > 0) e.hazardBurnTimer = Math.max(0, (e.hazardBurnTimer || 0) - enemyDt);
        if ((e.terrainVfxCooldown || 0) > 0) e.terrainVfxCooldown = Math.max(0, (e.terrainVfxCooldown || 0) - enemyDt);

        if (e.recoilVx || e.recoilVy) {
          const decay = Math.pow(0.008, dt);
          e.recoilVx = Math.abs(e.recoilVx || 0) < 3 ? 0 : (e.recoilVx || 0) * decay;
          e.recoilVy = Math.abs(e.recoilVy || 0) < 3 ? 0 : (e.recoilVy || 0) * decay;
        }

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - enemyDt);
          e.hp = Math.max(0, e.hp - e.burnDps * enemyDt);
          if (Math.random() < 0.18) spawnParticles(e.x, e.y - 6, '#F97316', 1, 35);
        }
        if (e.chillTimer > 0) {
          e.chillTimer = Math.max(0, e.chillTimer - enemyDt);
        }
        if (e.poisonTimer > 0) {
          e.poisonTimer = Math.max(0, e.poisonTimer - enemyDt);
          e.hp = Math.max(0, e.hp - e.poisonDps * Math.max(1, e.poisonStacks) * enemyDt);
          if (Math.random() < 0.16) spawnParticles(e.x, e.y - 6, '#A855F7', 1, 32);
          if (e.poisonTimer <= 0) e.poisonStacks = 0;
        }
        if (e.hp <= 0) continue;

        // Interactive arena terrain & obstacle effects for enemies
        let enemyTerrainSpeedMult = 1;
        let enemyWindX = 0;
        let enemyWindY = 0;
        let enemyOnIce = false;
        for (const obs of rs.obstacles) {
          if (obs.kind === 'water' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyTerrainSpeedMult = Math.min(enemyTerrainSpeedMult, e.behavior === 'boss' ? 0.92 : 0.8);
            if ((e.terrainVfxCooldown || 0) <= 0 && Math.hypot(e.vx, e.vy) > 18) {
              rs.terrainContacts.push({ kind: 'water', x: e.x, y: e.y, color: '#38BDF8' });
              e.terrainVfxCooldown = 0.42;
            }
          } else if (obs.kind === 'quicksand' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyTerrainSpeedMult = Math.min(enemyTerrainSpeedMult, e.behavior === 'boss' ? 0.9 : 0.78);
            if ((e.terrainVfxCooldown || 0) <= 0 && Math.hypot(e.vx, e.vy) > 16) {
              rs.terrainContacts.push({ kind: 'quicksand', x: e.x, y: e.y, color: '#F59E0B' });
              e.terrainVfxCooldown = 0.48;
            }
          } else if (obs.kind === 'wind' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyWindX += (obs.windDirX ?? 0) * (e.behavior === 'boss' ? 12 : 26);
            enemyWindY += (obs.windDirY ?? -1) * (e.behavior === 'boss' ? 12 : 26);
          } else if (obs.kind === 'ice' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            enemyOnIce = true;
          } else if (obs.kind === 'lava') {
            const rimHit = circleRectResolve(e.x, e.y, e.radius + 3, obs, rs.animTime);
            if (rimHit.hit && (e.hazardBurnTimer || 0) <= 0) {
              e.hazardBurnTimer = 0.9;
              const burnDmg = Math.max(4, Math.round(e.maxHp * 0.035));
              e.hp = Math.max(0, e.hp - burnDmg);
              e.hitFlashTimer = Math.max(e.hitFlashTimer, 0.14);
              const outDx = rimHit.x - e.x;
              const outDy = rimHit.y - e.y;
              const outLen = Math.hypot(outDx, outDy);
              if (outLen > 0.01 && e.behavior !== 'boss') {
                e.recoilVx = (e.recoilVx || 0) + (outDx / outLen) * 140;
                e.recoilVy = (e.recoilVy || 0) + (outDy / outLen) * 140;
              }
              rs.terrainContacts.push({ kind: 'lava', x: e.x, y: e.y, color: '#F97316' });
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 8,
                text: `🌋 ${burnDmg}`,
                color: '#FB923C',
                life: 0.62,
              });
            }
          } else if (obs.kind === 'shock' && pointInRect(e.x, e.y, obs, 2, rs.animTime)) {
            const padState = rs.shockPads.find((sp) => sp.id === obs.id);
            if (padState?.discharging && (e.hazardBurnTimer || 0) <= 0) {
              e.hazardBurnTimer = 1.0;
              const zapDmg = Math.max(5, Math.round(e.maxHp * 0.045));
              e.hp = Math.max(0, e.hp - zapDmg);
              e.hitFlashTimer = 0.2;
              e.staggerTimer = Math.max(e.staggerTimer || 0, e.behavior === 'boss' ? 0.16 : 0.36);
              if (e.behavior !== 'boss' && e.telegraphKind !== 'none') {
                e.telegraphKind = 'none';
                e.aoePoints = [];
              }
              rs.terrainContacts.push({ kind: 'shock', x: e.x, y: e.y, color: '#38BDF8' });
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 8,
                text: `⚡ ${zapDmg}`,
                color: '#38BDF8',
                life: 0.66,
              });
            }
          }
        }
        if (e.hp <= 0) continue;

        const chillMult =
          (e.chillTimer > 0 ? (p.chillLevel >= 2 ? 0.65 : 0.76) : 1.0) * enemyTerrainSpeedMult;

        const toPlayerX = p.x - e.x;
        const toPlayerY = p.y - e.y;
        const distToPlayer = Math.max(1, Math.hypot(toPlayerX, toPlayerY));
        const dirX = toPlayerX / distToPlayer;
        const dirY = toPlayerY / distToPlayer;
        e.facingAngle = Math.atan2(dirY, dirX);

        if (e.behavior === 'boss' && !e.isBossClone) {
          const curPhaseLv = e.bossPhaseLevel ?? (e.bossPhase2Triggered ? 1 : 0);
          if (curPhaseLv < 1 && e.hp <= e.maxHp * 0.6) {
            e.bossPhaseLevel = 1;
            e.bossPhase2Triggered = true;
            rs.bannerText = `⚡ ${e.name} Fase 2 · ${e.signature.moveName}`;
            rs.bannerTimer = 1.65;
            rs.shakeTimer = 0.28;
            spawnParticles(e.x, e.y, '#EF4444', 20, 185);
            playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
            if (rs.enemies.length < MAX_ROOM_ENEMIES) {
              const cloneSafe = resolveSafeArenaPoint(
                Math.max(WALL_PAD + 30, Math.min(ARENA_W - WALL_PAD - 30, e.x + 68)),
                Math.max(WALL_TOP + 30, Math.min(ARENA_H - WALL_PAD - 30, e.y + 30)),
                18,
                rs.obstacles,
                rs.animTime
              );
              const cloneHp = Math.max(24, Math.round(e.maxHp * 0.16));
              rs.enemies.push({
                ...e,
                id: nextEnemyIdRef.current++,
                name: `${e.name} (Clon)`,
                levelDisplay: '🪞 Ilusión',
                x: cloneSafe.x,
                y: cloneSafe.y,
                vx: 0,
                vy: 0,
                radius: 17,
                hp: cloneHp,
                maxHp: cloneHp,
                atk: Math.max(6, Math.round(e.atk * 0.55)),
                behavior: 'dasher',
                telegraphKind: 'none',
                telegraphTimer: 0,
                actionTimer: 1.4,
                aoePoints: [],
                isBossClone: true,
                bossShieldHits: 0,
                bossShieldMax: 0,
                aiFlankSign: -1,
              });
            }
          } else if (curPhaseLv < 2 && e.hp <= e.maxHp * 0.3) {
            e.bossPhaseLevel = 2;
            e.bossPhase2Triggered = true;
            e.actionTimer = Math.min(e.actionTimer, 0.35);
            rs.bannerText = `🔥 ${e.name} · ¡FURIA FINAL! · ${e.signature.moveName}`;
            rs.bannerTimer = 1.9;
            rs.shakeTimer = 0.34;
            spawnParticles(e.x, e.y, '#F97316', 24, 210);
            playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
          } else if (
            rs.spotModifier?.id === 'boss_overdrive' &&
            curPhaseLv < 3 &&
            e.hp <= e.maxHp * 0.25
          ) {
            e.bossPhaseLevel = 3;
            e.actionTimer = Math.min(e.actionTimer, 0.22);
            rs.bannerText = `💥 ${e.name} · ¡SOBRECARGA EXTRA!`;
            rs.bannerTimer = 1.95;
            rs.shakeTimer = 0.38;
            spawnParticles(e.x, e.y, '#FB7185', 28, 225);
            playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
          }
        }

        if (e.sweepHitCooldown > 0) e.sweepHitCooldown = Math.max(0, e.sweepHitCooldown - enemyDt);

        const brakeDecay = Math.pow(0.05, enemyDt);
        if ((e.staggerTimer || 0) > 0) {
          e.vx *= brakeDecay;
          e.vy *= brakeDecay;
        } else if (e.punishTimer > 0) {
          e.punishTimer = Math.max(0, e.punishTimer - enemyDt);
          e.vx *= brakeDecay;
          e.vy *= brakeDecay;
        } else if ((e.dashLungeTimer || 0) > 0) {
          const lungeDrag = Math.pow(0.08, enemyDt);
          e.vx *= lungeDrag;
          e.vy *= lungeDrag;
        } else if ((e.turnPauseTimer || 0) > 0) {
          e.vx *= brakeDecay;
          e.vy *= brakeDecay;
        } else if (e.sweepActiveTimer > 0) {
          e.sweepActiveTimer = Math.max(0, e.sweepActiveTimer - enemyDt);
          e.vx *= brakeDecay;
          e.vy *= brakeDecay;
          const sweepProg = 1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer);
          const curAng = e.sweepAngle + (e.sweepEndAngle - e.sweepAngle) * sweepProg;
          e.facingAngle = curAng;
          const beamDist = rayClipToSolidObstacles(e.x, e.y, curAng, 380, rs.obstacles, rs.animTime);
          const beamEndX = e.x + Math.cos(curAng) * beamDist;
          const beamEndY = e.y + Math.sin(curAng) * beamDist;
          if (beamDist < 378 && Math.random() < 0.35) {
            spawnParticles(beamEndX, beamEndY, '#38BDF8', 2, 75);
          } else if (Math.random() < 0.45) {
            spawnParticles(
              e.x + Math.cos(curAng) * Math.min(140, beamDist * 0.55),
              e.y + Math.sin(curAng) * Math.min(140, beamDist * 0.55),
              e.signature.primaryColor,
              1,
              65
            );
          }
          if (
            p.dashTimer <= 0 &&
            e.sweepHitCooldown <= 0 &&
            distPointToRaySegment(p.x, p.y, e.x, e.y, beamEndX, beamEndY) <=
              PLAYER_RADIUS + 11
          ) {
            e.sweepHitCooldown = 0.48;
            damagePlayer(Math.round(e.atk * 1.1), false, '⚡ BARRIDO');
          }
          if (e.sweepActiveTimer <= 0) {
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            e.punishTimer = isPhase3 ? 0.88 : e.bossPhase2Triggered ? 0.98 : 1.08;
            e.turnPauseTimer = 0.28;
            e.actionTimer = Math.max(
              BOSS_MIN_ACTION_CD,
              isPhase3 ? 1.15 : e.bossPhase2Triggered ? 1.3 : 1.5
            );
            rs.floats.push({
              x: e.x,
              y: e.y - e.radius - 12,
              text: '💥 ¡CASTIGA!',
              color: '#2DD4BF',
              life: 0.85,
            });
          }
        } else if (e.telegraphKind !== 'none') {
          e.telegraphTimer -= enemyDt;
          if (e.telegraphTimer <= 0) {
            e.attackAnimTimer = 0.24;
            const sig = e.signature;
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            if (e.telegraphKind === 'sweep_beam') {
              e.sweepMaxTimer = isPhase3 ? 1.38 : e.bossPhase2Triggered ? 1.52 : 1.68;
              e.sweepActiveTimer = e.sweepMaxTimer;
              e.sweepHitCooldown = 0;
              playRoomTowerSound('boss_phase2', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
            } else if (e.telegraphKind === 'meteor_combo') {
              const comboDrops = (e.bossPhaseLevel || 0) >= 2 ? 3 : e.bossPhase2Triggered ? 3 : 2;
              for (let m = 0; m < comboDrops; m += 1) {
                if (rs.meteorStrikes.length >= 3) break;
                const offsetAng = (Math.PI * 2 * m) / comboDrops + Math.random() * 0.6;
                const spreadR = m === 0 ? 18 : 72;
                let mx = Math.max(
                  WALL_PAD + 46,
                  Math.min(ARENA_W - WALL_PAD - 46, p.x + Math.cos(offsetAng) * spreadR)
                );
                let my = Math.max(
                  WALL_TOP + 54,
                  Math.min(ARENA_H - WALL_PAD - 48, p.y + Math.sin(offsetAng) * spreadR)
                );
                for (const obs of rs.obstacles) {
                  if (!isSolidObstacle(obs)) continue;
                  const res = circleRectResolve(mx, my, 24, obs, rs.animTime);
                  mx = res.x;
                  my = res.y;
                }
                const fallDuration = 2.95 + Math.random() * 0.55;
                rs.meteorStrikes.push({
                  id: nextEnemyIdRef.current++,
                  x: mx,
                  y: my,
                  r: 38,
                  timer: fallDuration,
                  maxTimer: fallDuration,
                  damage: Math.max(11, Math.round(e.atk * 1.1)),
                  color: '#F97316',
                });
              }
              const ringCount = (e.bossPhaseLevel || 0) >= 2 ? 10 : e.bossPhase2Triggered ? 8 : 6;
              const ringBase = Math.atan2(p.y - e.y, p.x - e.x);
              const ringSpd = Math.min(ENEMY_MAX_PROJ_SPEED, 76 * theme.projSpeedMult);
              for (let k = 0; k < ringCount; k += 1) {
                const a = ringBase + (Math.PI * 2 * k) / ringCount;
                const isBossMainShot = e.behavior === 'boss' && k === 0;
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * ringSpd,
                  vy: Math.sin(a) * ringSpd,
                  radius: isBossMainShot ? 10.2 : 6.2,
                  damage: isBossMainShot ? Math.round(e.atk * 1.15) : e.atk,
                  style: 'meteor_orb',
                  color: '#F97316',
                  coreColor: '#FDE047',
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossMainShot,
                  isEliteShot: !isBossMainShot && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 6.2,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.punishTimer = isPhase3 ? 0.84 : 0.94;
              e.turnPauseTimer = 0.28;
              e.actionTimer = Math.max(
                BOSS_MIN_ACTION_CD,
                isPhase3 ? 1.15 : e.bossPhase2Triggered ? 1.3 : 1.5
              );
            } else if (e.telegraphKind === 'dash_strike') {
              const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const dashSpd = Math.min(
                ENEMY_MAX_DASH_SPEED,
                (e.behavior === 'boss' ? (isPhase3 ? 72 : 66) : 62) * chillMult
              );
              e.vx = Math.cos(ang) * dashSpd;
              e.vy = Math.sin(ang) * dashSpd;
              e.dashLungeTimer = 0.24;
              if (
                e.behavior === 'dasher' &&
                rs.room >= 18 &&
                activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN
              ) {
                const sparkAngles = rs.room >= 55 ? [-0.28, 0, 0.28] : [-0.26, 0.26];
                const spdSpark = Math.min(
                  ENEMY_MAX_PROJ_SPEED,
                  (70 + waveRatio * 16) * theme.projSpeedMult
                );
                for (const dAng of sparkAngles) {
                  const a = ang + dAng;
                  rs.projectiles.push({
                    fromPlayer: false,
                    x: e.x,
                    y: e.y,
                    vx: Math.cos(a) * spdSpark,
                    vy: Math.sin(a) * spdSpark,
                    radius: 4.8,
                    damage: Math.round(e.atk * 0.72),
                    style: sig.style,
                    color: sig.primaryColor,
                    coreColor: sig.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    isEliteShot: Boolean(e.isElite),
                    isBreakable: !e.isElite,
                    life: 5.2,
                  });
                  activeEnemyProjCount += 1;
                }
              }
              if (e.behavior === 'boss') {
                e.punishTimer = isPhase3 ? 0.68 : 0.78;
              }
              e.actionTimer =
                e.behavior === 'boss'
                  ? Math.max(BOSS_MIN_ACTION_CD, isPhase3 ? 1.15 : e.bossPhase2Triggered ? 1.28 : 1.45)
                  : e.isEnemyPet
                  ? isTorre
                    ? 1.72
                    : 2.02
                  : Math.max(ENEMY_MIN_ACTION_CD + 0.2, 1.82 - waveRatio * 0.32);
            } else if (e.telegraphKind === 'beam_line') {
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const burstCount =
                e.behavior === 'boss'
                  ? isPhase3
                    ? 6
                    : e.bossPhase2Triggered
                    ? 5
                    : 3
                  : e.shooterShots || 1;
              const spreadGap =
                e.behavior === 'boss'
                  ? isPhase3
                    ? 0.14
                    : 0.16
                  : e.isEnemyPet
                  ? 0.2
                  : burstCount === 2
                  ? 0.26
                  : 0.24;
              const spd = Math.min(
                ENEMY_MAX_PROJ_SPEED,
                (e.behavior === 'boss' ? (isPhase3 ? 90 : 82) : e.isEnemyPet ? 80 : 72 + waveRatio * 18) *
                  theme.projSpeedMult
              );
              for (let b = 0; b < burstCount; b += 1) {
                const a = baseAng + (b - (burstCount - 1) / 2) * spreadGap;
                const isBossCenter = e.behavior === 'boss' && b === Math.floor(burstCount / 2);
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: isBossCenter ? 10.5 : e.behavior === 'boss' ? 7.2 : e.isEnemyPet ? 4.8 : 5.6,
                  damage: burstCount >= 3 && e.behavior !== 'boss' ? Math.round(e.atk * 0.88) : e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossCenter,
                  isEliteShot: !isBossCenter && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 6.2,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.turnPauseTimer = 0.26;
              if (e.behavior === 'boss') {
                e.punishTimer = isPhase3 ? 0.66 : 0.74;
              }
              e.actionTimer =
                e.behavior === 'boss'
                  ? Math.max(BOSS_MIN_ACTION_CD, isPhase3 ? 1.15 : e.bossPhase2Triggered ? 1.28 : 1.45)
                  : e.isEnemyPet
                  ? isTorre
                    ? 1.68
                    : 1.98
                  : Math.max(ENEMY_MIN_ACTION_CD + 0.14, 1.76 - waveRatio * 0.32);
            } else if (e.telegraphKind === 'radial_orbs' || e.telegraphKind === 'slash_fan') {
              const isFan = e.telegraphKind === 'slash_fan';
              const count = isFan
                ? isPhase3
                  ? 7
                  : e.bossPhase2Triggered
                  ? 6
                  : 5
                : isPhase3
                ? 10
                : e.bossPhase2Triggered
                ? 8
                : 6;
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const spd = Math.min(
                ENEMY_MAX_PROJ_SPEED,
                (isPhase3 ? 88 : e.bossPhase2Triggered ? 80 : 74) * theme.projSpeedMult
              );
              for (let k = 0; k < count; k += 1) {
                const a = isFan
                  ? baseAng + (k - (count - 1) / 2) * 0.22
                  : baseAng + (Math.PI * 2 * k) / count;
                const isBossCenter =
                  e.behavior === 'boss' && k === (isFan ? Math.floor(count / 2) : 0);
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: isBossCenter ? 9.8 : e.behavior === 'boss' ? 6.8 : 5.5,
                  damage: e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  isBossHeavy: isBossCenter,
                  isEliteShot: !isBossCenter && (e.behavior === 'boss' || Boolean(e.isElite)),
                  isBreakable: e.behavior !== 'boss' && !e.isElite,
                  life: 6.2,
                });
                activeEnemyProjCount += 1;
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.punishTimer = e.behavior === 'boss' ? 0.65 : 0;
              e.turnPauseTimer = 0.26;
              e.actionTimer = Math.max(
                BOSS_MIN_ACTION_CD,
                e.bossPhase2Triggered ? 1.28 : 1.48
              );
            } else if (e.telegraphKind === 'aoe_blast') {
              if (e.isEnemyPet && e.enemyPetRole === 'support') {
                // Support pet pulse: heals most injured ally & gently readies nearby allies
                let injuredAlly: RoomEnemy | null = null;
                let lowestRatio = 0.98;
                for (const ally of rs.enemies) {
                  if (ally.hp <= 0) continue;
                  const ratio = ally.hp / Math.max(1, ally.maxHp);
                  if (ratio < lowestRatio) {
                    lowestRatio = ratio;
                    injuredAlly = ally;
                  }
                  if (ally.id !== e.id && Math.hypot(ally.x - e.x, ally.y - e.y) <= 170) {
                    ally.actionTimer = Math.max(0.55, ally.actionTimer - 0.2);
                  }
                }
                if (injuredAlly) {
                  const healAmt = Math.max(
                    10,
                    Math.round(injuredAlly.maxHp * (isTorre ? 0.16 : 0.12))
                  );
                  injuredAlly.hp = Math.min(injuredAlly.maxHp, injuredAlly.hp + healAmt);
                  spawnParticles(injuredAlly.x, injuredAlly.y, '#22C55E', 10, 110);
                  rs.floats.push({
                    x: injuredAlly.x,
                    y: injuredAlly.y - injuredAlly.radius - 8,
                    text: `+${healAmt} 🐾`,
                    color: '#4ADE80',
                    life: 0.72,
                    vy: 24,
                  });
                }
                spawnParticles(e.x, e.y, '#4ADE80', 12, 120);
                playRoomTowerSound('pet', {
                  charId: e.charId,
                  anime: e.anime,
                  skillName: sig.moveName,
                });
                e.turnPauseTimer = 0.24;
                e.actionTimer = isTorre ? 3.4 : 4.1;
              } else {
                for (const zone of e.aoePoints) {
                  spawnParticles(zone.x, zone.y, sig.primaryColor, 14, 140);
                  if (
                    p.dashTimer <= 0 &&
                    Math.hypot(p.x - zone.x, p.y - zone.y) <=
                      zone.r + PLAYER_RADIUS * 0.65
                  ) {
                    damagePlayer(Math.round(e.atk * 1.18), false, '💥 EXPLOSIÓN');
                  }
                }
                playRoomTowerSound('hit', {
                  charId: e.charId,
                  anime: e.anime,
                  skillName: sig.moveName,
                });
                e.punishTimer = 0.8;
                e.turnPauseTimer = 0.26;
                e.actionTimer = Math.max(
                  BOSS_MIN_ACTION_CD,
                  e.bossPhase2Triggered ? 1.28 : 1.48
                );
              }
            }
            e.telegraphKind = 'none';
            e.aoePoints = [];
          } else {
            e.vx *= Math.pow(0.06, enemyDt);
            e.vy *= Math.pow(0.06, enemyDt);
          }
        } else {
          e.actionTimer -= enemyDt;
          const flankSign = e.aiFlankSign || (e.id % 2 === 0 ? 1 : -1);
          const steerLerp = 1 - Math.exp(-4.0 * enemyDt);
          if (e.isGoldenChest) {
            const fleeSpd = Math.min(maxEnemyWalkSpeed * 1.18, p.moveSpeed * 0.78);
            const steered = computeEnemyUnstuckSteering(
              e,
              -dirX * 0.85 - dirY * flankSign * 0.52,
              -dirY * 0.85 + dirX * flankSign * 0.52,
              fleeSpd,
              rs.obstacles,
              rs.animTime,
              enemyDt
            );
            e.vx += (steered.vx - e.vx) * steerLerp;
            e.vy += (steered.vy - e.vy) * steerLerp;
            if (Math.hypot(e.vx, e.vy) > 4) {
              const chestAng = Math.atan2(e.vy, e.vx);
              e.facingAngle += angleDiffRad(chestAng, e.facingAngle) * (1 - Math.exp(-12 * enemyDt));
            }
          } else if (e.isEnemyPet) {
            if (e.enemyPetRole === 'support') {
              let anchor: RoomEnemy | null = null;
              let bestRatio = 1.01;
              for (const ally of rs.enemies) {
                if (ally.id === e.id || ally.hp <= 0) continue;
                const r = ally.hp / Math.max(1, ally.maxHp);
                if (ally.behavior === 'boss' || r < bestRatio) {
                  bestRatio = r;
                  anchor = ally;
                  if (ally.behavior === 'boss') break;
                }
              }
              const spd = Math.min(
                maxEnemyWalkSpeed,
                (38 + waveRatio * 9) * theme.enemySpeedMult * chillMult
              );
              let goalDirX = 0;
              let goalDirY = 0;
              if (anchor) {
                const ax = anchor.x - dirX * 52 - dirY * flankSign * 38 - e.x;
                const ay = anchor.y - dirY * 52 + dirX * flankSign * 38 - e.y;
                const ad = Math.max(1, Math.hypot(ax, ay));
                goalDirX = ad > 14 ? ax / ad : -dirY * flankSign;
                goalDirY = ad > 14 ? ay / ad : dirX * flankSign;
              } else {
                const desiredDist = 175;
                const radialBias =
                  distToPlayer < desiredDist - 24 ? -0.7 : distToPlayer > desiredDist + 24 ? 0.7 : 0;
                goalDirX = dirX * radialBias - dirY * flankSign * 0.72;
                goalDirY = dirY * radialBias + dirX * flankSign * 0.72;
              }
              const steered = computeEnemyUnstuckSteering(
                e,
                goalDirX,
                goalDirY,
                spd,
                rs.obstacles,
                rs.animTime,
                enemyDt
              );
              e.vx += (steered.vx - e.vx) * steerLerp;
              e.vy += (steered.vy - e.vy) * steerLerp;
              if (e.actionTimer <= 0) {
                const someoneHurt = rs.enemies.some(
                  (ally) => ally.hp > 0 && ally.hp < ally.maxHp * 0.88
                );
                if (someoneHurt) {
                  e.telegraphKind = 'aoe_blast';
                  e.telegraphMax = 1.05;
                  e.telegraphTimer = 1.05;
                  e.aoePoints = [{ x: e.x, y: e.y, r: 44 }];
                } else if (activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                  e.shooterShots = 1;
                  e.telegraphKind = 'beam_line';
                  e.telegraphMax = 0.82;
                  e.telegraphTimer = 0.82;
                  e.targetX = p.x + p.vx * 0.16;
                  e.targetY = p.y + p.vy * 0.16;
                } else {
                  e.actionTimer = 0.5;
                }
              }
            } else if (e.enemyPetRole === 'flanker') {
              const targetAng = p.facingAngle + Math.PI + flankSign * 0.65;
              const goalX = Math.max(WALL_PAD + 20, Math.min(ARENA_W - WALL_PAD - 20, p.x + Math.cos(targetAng) * 102));
              const goalY = Math.max(WALL_TOP + 20, Math.min(ARENA_H - WALL_PAD - 20, p.y + Math.sin(targetAng) * 102));
              const gx = goalX - e.x;
              const gy = goalY - e.y;
              const gd = Math.max(1, Math.hypot(gx, gy));
              const spd = Math.min(
                maxEnemyWalkSpeed,
                (42 + waveRatio * 10) * theme.enemySpeedMult * chillMult
              );
              const steered = computeEnemyUnstuckSteering(
                e,
                gx / gd,
                gy / gd,
                spd,
                rs.obstacles,
                rs.animTime,
                enemyDt
              );
              e.vx += (steered.vx - e.vx) * steerLerp;
              e.vy += (steered.vy - e.vy) * steerLerp;
              if (e.actionTimer <= 0 && distToPlayer <= 175) {
                e.telegraphKind = 'dash_strike';
                e.telegraphMax = 0.98;
                e.telegraphTimer = 0.98;
                e.targetX = p.x + p.vx * 0.16;
                e.targetY = p.y + p.vy * 0.16;
              }
            } else {
              // 'harasser' enemy pet: calm diagonal strafe-kiting + telegraphed bolts
              const desiredDist = 172;
              const radialBias =
                distToPlayer < desiredDist - 24 ? -0.58 : distToPlayer > desiredDist + 24 ? 0.58 : 0;
              const spd = Math.min(
                maxEnemyWalkSpeed,
                (39 + waveRatio * 9) * theme.enemySpeedMult * chillMult
              );
              const steered = computeEnemyUnstuckSteering(
                e,
                dirX * radialBias - dirY * flankSign * 0.85,
                dirY * radialBias + dirX * flankSign * 0.85,
                spd,
                rs.obstacles,
                rs.animTime,
                enemyDt
              );
              e.vx += (steered.vx - e.vx) * steerLerp;
              e.vy += (steered.vy - e.vy) * steerLerp;
              if (e.actionTimer <= 0) {
                if (activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                  e.shooterShots =
                    isTorre && rs.room >= 24 ? 3 : isTorre || rs.room >= 12 ? 2 : 1;
                  e.telegraphKind = 'beam_line';
                  e.telegraphMax = isTorre ? 0.82 : 0.88;
                  e.telegraphTimer = e.telegraphMax;
                  e.targetX = p.x + p.vx * 0.18;
                  e.targetY = p.y + p.vy * 0.18;
                } else {
                  e.actionTimer = 0.5;
                }
              }
            }
          } else if (e.behavior === 'chaser') {
            // Heavy brawler chaser: steady calm advance + telegraphed heavy strike / bolt + cover unstuck steering
            const spd = Math.min(
              maxEnemyWalkSpeed,
              (39 + waveRatio * 10) *
                theme.enemySpeedMult *
                waveMod.enemySpeedMult *
                chillMult
            );
            const predX = p.x + p.vx * 0.16 - e.x;
            const predY = p.y + p.vy * 0.16 - e.y;
            const predD = Math.max(1, Math.hypot(predX, predY));
            const pDirX = predX / predD;
            const pDirY = predY / predD;
            const flankBias = distToPlayer > 74 ? flankSign * 0.42 : flankSign * 0.14;
            const steered = computeEnemyUnstuckSteering(
              e,
              pDirX - pDirY * flankBias,
              pDirY + pDirX * flankBias,
              spd,
              rs.obstacles,
              rs.animTime,
              enemyDt
            );
            e.vx += (steered.vx - e.vx) * steerLerp;
            e.vy += (steered.vy - e.vy) * steerLerp;
            if (e.actionTimer <= 0 && distToPlayer < 215) {
              if (distToPlayer <= 130 && rs.room >= 5) {
                e.telegraphKind = 'dash_strike';
                e.telegraphMax = 0.98;
                e.telegraphTimer = 0.98;
                e.targetX = p.x + p.vx * 0.14;
                e.targetY = p.y + p.vy * 0.14;
              } else if (
                rs.room >= 12 &&
                distToPlayer > 78 &&
                activeEnemyProjCount < MAX_ENEMY_PROJECTILES_ON_SCREEN
              ) {
                e.shooterShots = 1;
                e.telegraphKind = 'beam_line';
                e.telegraphMax = 0.92;
                e.telegraphTimer = 0.92;
                e.targetX = p.x + p.vx * 0.16;
                e.targetY = p.y + p.vy * 0.16;
              } else {
                e.actionTimer = 0.65;
              }
            }
          } else if (e.behavior === 'shooter') {
            // Ranged kiter: calm lateral repositioning + cover unstuck steering
            const desiredDist = 185;
            const spd = Math.min(
              maxEnemyWalkSpeed,
              (37 + waveRatio * 9) * theme.enemySpeedMult * chillMult
            );
            const radialBias =
              distToPlayer < desiredDist - 25 ? -0.78 : distToPlayer > desiredDist + 30 ? 0.72 : 0;
            const steered = computeEnemyUnstuckSteering(
              e,
              dirX * radialBias - dirY * flankSign * 0.78,
              dirY * radialBias + dirX * flankSign * 0.78,
              spd,
              rs.obstacles,
              rs.animTime,
              enemyDt
            );
            e.vx += (steered.vx - e.vx) * steerLerp;
            e.vy += (steered.vy - e.vy) * steerLerp;
            if (e.actionTimer <= 0) {
              if (activeEnemyProjCount >= MAX_ENEMY_PROJECTILES_ON_SCREEN) {
                e.actionTimer = 0.55;
              } else {
                const shots =
                  rs.room >= 55 || (e.isElite && rs.room >= 28)
                    ? 3
                    : rs.room >= 14
                    ? 2
                    : 1;
                e.shooterShots = shots;
                e.telegraphKind = 'beam_line';
                e.telegraphMax = 0.92;
                e.telegraphTimer = 0.92;
                const leadScale = 0.2;
                e.targetX = p.x + p.vx * leadScale;
                e.targetY = p.y + p.vy * leadScale;
              }
            }
          } else if (e.behavior === 'dasher') {
            if (e.actionTimer <= 0) {
              e.telegraphKind = 'dash_strike';
              e.telegraphMax = 1.04;
              e.telegraphTimer = 1.04;
              e.targetX = p.x + p.vx * 0.16;
              e.targetY = p.y + p.vy * 0.16;
            } else {
              // Measured flank hunter weave before lunging + cover unstuck steering
              const weaveSpd = Math.min(
                maxEnemyWalkSpeed,
                (40 + waveRatio * 9) * theme.enemySpeedMult * chillMult
              );
              const steered = computeEnemyUnstuckSteering(
                e,
                dirX * 0.76 - dirY * flankSign * 0.65,
                dirY * 0.76 + dirX * flankSign * 0.65,
                weaveSpd,
                rs.obstacles,
                rs.animTime,
                enemyDt
              );
              e.vx += (steered.vx - e.vx) * steerLerp;
              e.vy += (steered.vy - e.vy) * steerLerp;
            }
          } else if (e.behavior === 'boss') {
            const isPhase3 = (e.bossPhaseLevel || 0) >= 2;
            const spd = Math.min(
              maxEnemyWalkSpeed,
              (isPhase3 ? 44 : e.bossPhase2Triggered ? 39 : 35) *
                theme.enemySpeedMult *
                chillMult
            );
            const bossOrbitSign = e.patternCursor % 2 === 0 ? 1 : -1;
            const bossRadial = distToPlayer < 130 ? -0.45 : distToPlayer > 210 ? 0.68 : 0.12;
            const steered = computeEnemyUnstuckSteering(
              e,
              dirX * bossRadial - dirY * bossOrbitSign * 0.74,
              dirY * bossRadial + dirX * bossOrbitSign * 0.74,
              spd,
              rs.obstacles,
              rs.animTime,
              enemyDt
            );
            const bossLerp = 1 - Math.exp(-3.8 * enemyDt);
            e.vx += (steered.vx - e.vx) * bossLerp;
            e.vy += (steered.vy - e.vy) * bossLerp;
            if (e.actionTimer <= 0) {
              const isKeyBossWave = rs.room >= 20;
              const cycle: EnemyTelegraphPattern[] = isKeyBossWave
                ? [
                    'sweep_beam',
                    'beam_line',
                    'meteor_combo',
                    'slash_fan',
                    'aoe_blast',
                    'radial_orbs',
                  ]
                : [
                    'sweep_beam',
                    e.signature.telegraph,
                    'slash_fan',
                    'aoe_blast',
                    'dash_strike',
                  ];
              const chosen = cycle[e.patternCursor % cycle.length];
              e.patternCursor += 1;
              e.telegraphKind = chosen;
              e.telegraphMax =
                chosen === 'sweep_beam'
                  ? isPhase3
                    ? 1.32
                    : e.bossPhase2Triggered
                    ? 1.46
                    : 1.6
                  : chosen === 'meteor_combo'
                  ? isPhase3
                    ? 1.22
                    : 1.36
                  : chosen === 'beam_line'
                  ? isPhase3
                    ? 1.06
                    : e.bossPhase2Triggered
                    ? 1.18
                    : 1.32
                  : chosen === 'dash_strike'
                  ? isPhase3
                    ? 0.96
                    : e.bossPhase2Triggered
                    ? 1.06
                    : 1.18
                  : isPhase3
                  ? 1.0
                  : e.bossPhase2Triggered
                  ? 1.1
                  : 1.22;
              e.telegraphTimer = e.telegraphMax;
              e.targetX = p.x + p.vx * 0.16;
              e.targetY = p.y + p.vy * 0.16;

              if (chosen === 'sweep_beam') {
                const aimAng = Math.atan2(p.y - e.y, p.x - e.x);
                const sweepDir = e.patternCursor % 2 === 0 ? 1 : -1;
                e.sweepAngle = aimAng - sweepDir * 0.68;
                e.sweepEndAngle = aimAng + sweepDir * 0.68;
              } else if (chosen === 'aoe_blast') {
                e.aoePoints = [
                  { x: p.x, y: p.y, r: 42 },
                  {
                    x: Math.max(
                      60,
                      Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? 78 : -78))
                    ),
                    y: Math.max(92, Math.min(ARENA_H - 76, p.y - 52)),
                    r: 36,
                  },
                  ...(e.bossPhase2Triggered
                    ? [
                        {
                          x: Math.max(60, Math.min(ARENA_W - 60, p.x)),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 62)),
                          r: 35,
                        },
                      ]
                    : []),
                  ...(isPhase3
                    ? [
                        {
                          x: Math.max(
                            60,
                            Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? -84 : 84))
                          ),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 44)),
                          r: 34,
                        },
                      ]
                    : []),
                ];
              }
              playRoomTowerSound('boss_warn', { charId: e.charId, anime: e.anime });
            }
          }
        }

        const prevEx = e.x;
        const prevEy = e.y;
        const recoilSpeedMag = Math.hypot(e.recoilVx || 0, e.recoilVy || 0);
        const isDashLunging = (e.dashLungeTimer || 0) > 0;
        const activeAiCap = isDashLunging ? ENEMY_MAX_DASH_SPEED : maxEnemyWalkSpeed;
        let aiVx = (enemyOnIce ? e.vx * 1.04 : e.vx) + enemyWindX;
        let aiVy = (enemyOnIce ? e.vy * 1.04 : e.vy) + enemyWindY;
        const aiSpeedMag = Math.hypot(aiVx, aiVy);
        if (aiSpeedMag > activeAiCap && aiSpeedMag > 0.001) {
          const capScale = activeAiCap / aiSpeedMag;
          aiVx *= capScale;
          aiVy *= capScale;
        }
        const effVx = aiVx + (e.recoilVx || 0);
        const effVy = aiVy + (e.recoilVy || 0);
        let stepX = effVx * enemyDt;
        let stepY = effVy * enemyDt;
        const maxFrameStep =
          recoilSpeedMag > 10
            ? 7.5
            : isDashLunging
            ? ENEMY_MAX_DASH_SPEED * enemyDt * 1.04
            : maxEnemyWalkSpeed * enemyDt * 1.05;
        const rawStepDist = Math.hypot(stepX, stepY);
        if (rawStepDist > maxFrameStep && rawStepDist > 0.001) {
          const stepScale = maxFrameStep / rawStepDist;
          stepX *= stepScale;
          stepY *= stepScale;
        }
        e.x += stepX;
        e.y += stepY;
        const hitSideWall =
          e.x <= WALL_PAD + e.radius || e.x >= ARENA_W - WALL_PAD - e.radius;
        e.x = Math.max(
          WALL_PAD + e.radius,
          Math.min(ARENA_W - WALL_PAD - e.radius, e.x)
        );
        e.y = Math.max(
          WALL_TOP + e.radius,
          Math.min(ARENA_H - WALL_PAD - e.radius, e.y)
        );
        let hitSolidObs = false;
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const resPrevX = e.x;
          const resPrevY = e.y;
          const res = circleRectResolve(e.x, e.y, e.radius, obs, rs.animTime);
          if (res.hit) {
            hitSolidObs = true;
            e.x = res.x;
            e.y = res.y;
            // Slide velocity smoothly along obstacle normal instead of snagging
            const pushX = res.x - resPrevX;
            const pushY = res.y - resPrevY;
            const pushLen = Math.hypot(pushX, pushY);
            if (pushLen > 0.0001) {
              const nrmX = pushX / pushLen;
              const nrmY = pushY / pushLen;
              const vn = e.vx * nrmX + e.vy * nrmY;
              if (vn < 0) {
                e.vx -= vn * nrmX;
                e.vy -= vn * nrmY;
              }
            }
            if (recoilSpeedMag > 110 && obs.kind === 'stone') {
              e.recoilVx = (e.recoilVx || 0) * -0.25;
              e.recoilVy = (e.recoilVy || 0) * -0.25;
              spawnParticles(e.x, e.y, '#CBD5E1', 5, 95);
              if (e.behavior !== 'boss') {
                e.staggerTimer = Math.max(e.staggerTimer || 0, 0.22);
              }
              const wallSlamDmg = Math.max(4, Math.round(e.maxHp * 0.03));
              e.hp = Math.max(0, e.hp - wallSlamDmg);
              e.hitFlashTimer = Math.max(e.hitFlashTimer, 0.14);
              rs.floats.push({
                x: e.x,
                y: e.y - e.radius - 6,
                text: `🪨 ${wallSlamDmg}`,
                color: '#CBD5E1',
                life: 0.52,
              });
            }
          }
        }
        if (
          (hitSideWall || hitSolidObs) &&
          (e.behavior === 'shooter' || e.isEnemyPet) &&
          (e.turnPauseTimer || 0) <= 0
        ) {
          e.aiFlankSign = (e.aiFlankSign || 1) === 1 ? -1 : 1;
          e.turnPauseTimer = 0.28;
        }
        const actualEnemySpeed =
          Math.hypot(e.x - prevEx, e.y - prevEy) / Math.max(0.001, enemyDt);
        if (actualEnemySpeed > 6 || Math.hypot(e.vx, e.vy) > 10) {
          const strideSpeed = Math.max(2.2, Math.min(8.5, Math.max(actualEnemySpeed, Math.hypot(e.vx, e.vy) * 0.5) * 0.088));
          e.walkPhase += enemyDt * strideSpeed;
        }
      }

      // 3b. Soft Pairwise Enemy Separation (smooth damped push prevents popping & keeps silhouettes readable)
      for (let i = 0; i < rs.enemies.length; i += 1) {
        const ei = rs.enemies[i];
        if (ei.hp <= 0) continue;
        for (let j = i + 1; j < rs.enemies.length; j += 1) {
          const ej = rs.enemies[j];
          if (ej.hp <= 0) continue;
          const dx = ej.x - ei.x;
          const dy = ej.y - ei.y;
          const d = Math.hypot(dx, dy);
          const minSep = ei.radius + ej.radius + 9;
          if (d < minSep) {
            const overlap = (minSep - d) * 0.55;
            const nx = d > 0.01 ? dx / d : Math.cos(i + j);
            const ny = d > 0.01 ? dy / d : Math.sin(i + j);
            const wi = ei.behavior === 'boss' ? 0.12 : ej.behavior === 'boss' ? 0.88 : 0.5;
            const wj = 1 - wi;
            ei.x -= nx * overlap * wi;
            ei.y -= ny * overlap * wi;
            ej.x += nx * overlap * wj;
            ej.y += ny * overlap * wj;
          }
        }
      }

      // Re-clamp & check fair melee contact with smooth knockback (zero instant teleport jump)
      for (const e of rs.enemies) {
        if (e.hp <= 0) continue;
        e.x = Math.max(
          WALL_PAD + e.radius,
          Math.min(ARENA_W - WALL_PAD - e.radius, e.x)
        );
        e.y = Math.max(
          WALL_TOP + e.radius,
          Math.min(ARENA_H - WALL_PAD - e.radius, e.y)
        );
        for (const obs of rs.obstacles) {
          if (!isSolidObstacle(obs)) continue;
          const res = circleRectResolve(e.x, e.y, e.radius, obs, rs.animTime);
          e.x = res.x;
          e.y = res.y;
        }

        const cDx = e.x - p.x;
        const cDy = e.y - p.y;
        const cDist = Math.hypot(cDx, cDy);
        if (
          !e.isGoldenChest &&
          p.dashTimer <= 0 &&
          (e.staggerTimer || 0) <= 0 &&
          cDist < PLAYER_RADIUS + e.radius - 2
        ) {
          damagePlayer(e.atk);
          if (e.behavior !== 'boss') {
            const pnx = cDist > 0.5 ? cDx / cDist : 0;
            const pny = cDist > 0.5 ? cDy / cDist : -1;
            e.recoilVx = pnx * 70;
            e.recoilVy = pny * 70;
            e.vx *= 0.25;
            e.vy *= 0.25;
            e.staggerTimer = 0.34;
          }
        }
      }

      // 4. Projectiles update & collisions (with Ataque 2/3 projectile shattering & Attack 3 vs Boss Heavy Clash)
      const survivingProj: RoomProjectile[] = [];
      const consumedEnemyProj = new Set<RoomProjectile>();
      for (const proj of rs.projectiles) {
        if (!proj.fromPlayer && consumedEnemyProj.has(proj)) continue;
        const projDt = proj.fromPlayer ? dt : enemyDt;
        proj.x += proj.vx * projDt;
        proj.y += proj.vy * projDt;
        proj.life -= projDt;
        if (proj.life <= 0) continue;

        let bouncedOrDead = false;
        if (
          proj.x - proj.radius < WALL_PAD ||
          proj.x + proj.radius > ARENA_W - WALL_PAD
        ) {
          if (proj.bounceLeft > 0) {
            proj.vx *= -1;
            proj.x = Math.max(
              WALL_PAD + proj.radius,
              Math.min(ARENA_W - WALL_PAD - proj.radius, proj.x)
            );
            proj.bounceLeft -= 1;
          } else {
            bouncedOrDead = true;
          }
        }
        if (
          proj.y - proj.radius < WALL_TOP ||
          proj.y + proj.radius > ARENA_H - WALL_PAD
        ) {
          if (proj.bounceLeft > 0) {
            proj.vy *= -1;
            proj.y = Math.max(
              WALL_TOP + proj.radius,
              Math.min(ARENA_H - WALL_PAD - proj.radius, proj.y)
            );
            proj.bounceLeft -= 1;
          } else {
            bouncedOrDead = true;
          }
        }
        if (bouncedOrDead) continue;

        const hitObs = rs.obstacles.find(
          (o) => doesBlockProjectiles(o) && pointInRect(proj.x, proj.y, o, 0, rs.animTime)
        );
        if (hitObs) {
          if (hitObs.ultimateOnlyDestructible) {
            if (proj.fromPlayer && proj.attackTier === 3) {
              hitObs.hp = 0;
              rs.obstacles = rs.obstacles.filter((o) => o.id !== hitObs.id);
              spawnParticles(proj.x, proj.y, '#FACC15', 18, 170);
              rs.shakeTimer = Math.max(rs.shakeTimer, 0.2);
              spawnBerriesAt(hitObs.x + hitObs.w / 2, hitObs.y + hitObs.h / 2, 1, false);
              rs.floats.push({
                x: hitObs.x + hitObs.w / 2,
                y: hitObs.y + hitObs.h / 2 - 14,
                text: '💥 ¡MURO DESTRUIDO!',
                color: '#FDE047',
                life: 0.9,
                vy: 28,
              });
              survivingProj.push(proj);
              continue;
            }
            rs.obstacleRicochetCounts[hitObs.id] =
              (rs.obstacleRicochetCounts[hitObs.id] || 0) + 1;
            spawnParticles(proj.x, proj.y, '#38BDF8', 4, 85);
            spawnParticles(proj.x, proj.y, proj.color, 3, 70);
            if (proj.fromPlayer && !proj.fromPet && rs.ultCoverFloatCooldown <= 0) {
              rs.ultCoverFloatCooldown = 1.4;
              rs.floats.push({
                x: proj.x,
                y: proj.y - 12,
                text: '🛡️ Solo Definitiva',
                color: '#94A3B8',
                life: 0.65,
                vy: 20,
              });
            }
          } else if (hitObs.destructible && typeof hitObs.hp === 'number') {
            if (proj.fromPlayer && !rs.seenHazardKinds.has('stone')) {
              rs.seenHazardKinds.add('stone');
              rs.obstacleNotice = {
                id: 'stone',
                icon: '🪨',
                label: 'Roca (Rompible)',
                desc: 'Ataca para agrietarla y romperla en fragmentos',
                color: '#CBD5E1',
              };
              rs.obstacleNoticeTimer = 1.95;
            }
            const rockDmg = Math.max(
              14,
              Math.round(proj.damage * (proj.fromPlayer ? 0.55 : 0.95))
            );
            hitObs.hp = Math.max(0, hitObs.hp - rockDmg);
            spawnParticles(
              proj.x,
              proj.y,
              hitObs.hp <= 0 ? '#CBD5E1' : '#94A3B8',
              hitObs.hp <= 0 ? 16 : 6,
              hitObs.hp <= 0 ? 150 : 95
            );
            if (hitObs.hp <= 0) {
              rs.obstacles = rs.obstacles.filter((o) => o.id !== hitObs.id);
              rs.shakeTimer = Math.max(rs.shakeTimer, 0.16);
              rs.floats.push({
                x: hitObs.x + hitObs.w / 2,
                y: hitObs.y + hitObs.h / 2 - 14,
                text: '💥 ¡ROCA DESTRUIDA!',
                color: '#FDE047',
                life: 0.85,
                vy: 26,
              });
            }
          } else {
            spawnParticles(proj.x, proj.y, proj.color, 4, 70);
          }
          if (proj.bounceLeft > 0) {
            const dynHit = evaluateDynamicObstacleBounds(hitObs, rs.animTime);
            const dx = proj.x - dynHit.cx;
            const dy = proj.y - dynHit.cy;
            const c = Math.cos(-dynHit.rotRad);
            const s = Math.sin(-dynHit.rotRad);
            const lx = dx * c - dy * s;
            const ly = dx * s + dy * c;
            const lvx = proj.vx * c - proj.vy * s;
            const lvy = proj.vx * s + proj.vy * c;
            const penX = Math.max(0, dynHit.halfW - Math.abs(lx));
            const penY = Math.max(0, dynHit.halfH - Math.abs(ly));
            let nLx = lx;
            let nLy = ly;
            let nVx = lvx;
            let nVy = lvy;
            if (penX < penY) {
              nVx *= -1;
              nLx = (lx >= 0 ? 1 : -1) * (dynHit.halfW + proj.radius + 1);
            } else {
              nVy *= -1;
              nLy = (ly >= 0 ? 1 : -1) * (dynHit.halfH + proj.radius + 1);
            }
            const wc = Math.cos(dynHit.rotRad);
            const ws = Math.sin(dynHit.rotRad);
            proj.x = dynHit.cx + nLx * wc - nLy * ws;
            proj.y = dynHit.cy + nLx * ws + nLy * wc;
            proj.vx = nVx * wc - nVy * ws;
            proj.vy = nVx * ws + nVy * wc;
            proj.bounceLeft -= 1;
            survivingProj.push(proj);
            continue;
          }
          continue;
        }

        if (proj.fromPlayer) {
          let clashedIntoDispute = false;
          if (proj.attackTier === 2 || proj.attackTier === 3) {
            for (const other of rs.projectiles) {
              if (other.fromPlayer || consumedEnemyProj.has(other)) continue;
              const hitDist = Math.hypot(proj.x - other.x, proj.y - other.y);
              if (other.isBreakable && hitDist <= proj.radius + other.radius + 7) {
                consumedEnemyProj.add(other);
                spawnParticles(other.x, other.y, other.color, 6, 95);
                if (Math.random() < 0.35) {
                  rs.floats.push({
                    x: other.x,
                    y: other.y - 10,
                    text: '💥 ANULADO',
                    color: '#6EE7B7',
                    life: 0.45,
                    vy: 24,
                  });
                }
              } else if (
                proj.attackTier === 3 &&
                other.isBossHeavy &&
                !rs.clash.active &&
                hitDist <= proj.radius + other.radius + 14
              ) {
                consumedEnemyProj.add(other);
                clashedIntoDispute = true;
                const boss = rs.enemies.find((e) => e.behavior === 'boss') || rs.enemies[0];
                const clashX = (proj.x + other.x) * 0.5;
                const clashY = (proj.y + other.y) * 0.5;
                const clashColor = proj.isGenkidama ? '#38BDF8' : proj.color || '#FACC15';
                rs.clash = {
                  active: true,
                  x: clashX,
                  y: clashY,
                  playerPower: 48,
                  elapsed: 0,
                  maxDuration: 3.8,
                  lastTapTs: performance.now(),
                  drainRate:
                    16.5 +
                    Math.min(18, rs.room * 0.22) +
                    (boss?.bossPhase2Triggered ? 4 : 0),
                  tapGain: 12,
                  bossId: boss ? boss.id : -1,
                  color: clashColor,
                  playerMoveName: warriorMovesetRef.current.ultimate.name,
                  bossMoveName: boss?.signature.moveName || 'Poder Oscuro',
                  playerDmg: proj.damage,
                  bossDmg: other.damage,
                };
                p.invulnTimer = Math.max(p.invulnTimer, 0.9);
                spawnParticles(clashX, clashY, clashColor, 18, 175);
                rs.bannerText = '⚔️ ¡CHOQUE DE PODER · TOCA RÁPIDO!';
                rs.bannerTimer = 1.8;
                setClashOverlay({
                  playerPower: 48,
                  timeLeft: 3.8,
                  maxDuration: 3.8,
                  playerMoveName: rs.clash.playerMoveName,
                  bossMoveName: rs.clash.bossMoveName,
                  color: clashColor,
                });
                playRoomTowerSound('boss_warn', actorMeta);
                break;
              }
            }
          }
          if (clashedIntoDispute) continue;

          let consumed = false;
          for (const e of rs.enemies) {
            if (proj.hitEnemyIds.has(e.id)) continue;
            if (Math.hypot(proj.x - e.x, proj.y - e.y) <= proj.radius + e.radius) {
              proj.hitEnemyIds.add(e.id);
              let hitDmg = proj.damage;
              let hitCrit = Boolean(proj.isCrit);

              if (!proj.fromPet && (e.behavior === 'boss' || e.isElite) && p.bossSlayerBonus > 0) {
                hitDmg = Math.round(hitDmg * (1 + p.bossSlayerBonus));
              }
              if (e.punishTimer > 0) {
                hitDmg = Math.round(hitDmg * 1.2);
              }
              if (!proj.fromPet && !hitCrit && p.ambushCrit && e.hp > e.maxHp * 0.85) {
                hitCrit = true;
                hitDmg = Math.round(hitDmg * p.critMult);
              }
              if (e.poisonStacks > 0) {
                hitDmg = Math.round(hitDmg * (1 + e.poisonStacks * 0.08));
              }
              if (
                activeSynSet.has('syn_fusion_termica') &&
                e.burnTimer > 0 &&
                e.chillTimer > 0
              ) {
                hitDmg = Math.round(hitDmg * 1.16);
              }
              const hasTargetSyn =
                !proj.fromPet &&
                proj.isSpecialKi &&
                (e.burnTimer > 0 ||
                  e.chillTimer > 0 ||
                  e.poisonStacks > 0 ||
                  (e.markedTimer || 0) > 0);
              if (hasTargetSyn) {
                hitDmg = Math.round(hitDmg * 1.25);
              }

              if (!proj.fromPet && proj.attackTier === 1) {
                p.manualHitStreak = Math.min(5, p.manualHitStreak + 1);
                p.manualHitStreakTimer = 2.6;
                if (p.manualHitStreak >= 2) {
                  hitDmg = Math.round(hitDmg * (1 + p.manualHitStreak * 0.025));
                }
              }

              if (!proj.fromPet) {
                hitDmg = computeEnemyIncomingDamage(
                  e,
                  hitDmg,
                  proj.attackTier === 3 ? 2 : 1,
                  rs
                );
              }

              e.hp = Math.max(0, e.hp - hitDmg);
              if (!proj.fromPet) {
                rs.totalDamageDealt += hitDmg;
                if (hitCrit) rs.critHits += 1;
                registerPlayerComboHit(p, rs, hitDmg);
              }
              if (proj.isSpecialKi && e.hp <= 0) {
                advanceRunMission('m_dash_kills', 1);
              }
              e.hitFlashTimer = hitCrit ? 0.22 : 0.16;
              applyElementalToEnemy(
                e,
                proj.elementEffect,
                !proj.fromPet,
                hitDmg,
                activeSynSet,
                elemMult
              );

              if (!proj.fromPet) {
                // Strict rule: Damage charges Especial ONLY (Definitiva charges ONLY with Cargar Ki)
                if (!proj.isSpecialKi && proj.attackTier !== 3) {
                  const specThreshold = hasTempBuff('ki_charge_discount') ? 22 : 35;
                  const specSurgeMult = hasTempBuff('special_rapid_surge') ? 1.55 : 1;
                  const spotKiMult = rs.spotModifier?.kiGainMult ?? 1;
                  const prevSpec = p.specialCharge;
                  const manualSynergyBonus = proj.attackTier === 1 ? 2.5 : 0;
                  const specGain =
                    (Math.min(
                      26,
                      Math.max(4, (hitDmg / Math.max(18, e.maxHp)) * 42 + 4.5) * specSurgeMult +
                        manualSynergyBonus
                    )) * spotKiMult;
                  p.specialCharge = Math.min(100, p.specialCharge + specGain);
                  if (prevSpec < specThreshold && p.specialCharge >= specThreshold) {
                    rs.floats.push({
                      x: p.x,
                      y: p.y - 30,
                      text: '⚡ ¡ESPECIAL READY!',
                      color: '#34D399',
                      life: 0.8,
                      vy: 26,
                    });
                  }
                }
                const spdMag = Math.max(1, Math.hypot(proj.vx, proj.vy));
                const impulse =
                  e.behavior === 'boss'
                    ? hitCrit
                      ? 42
                      : 22
                    : 105 + p.knockbackBonus * 14 + (hitCrit ? 78 : 0);
                e.recoilVx = (e.recoilVx || 0) + (proj.vx / spdMag) * impulse;
                e.recoilVy = (e.recoilVy || 0) + (proj.vy / spdMag) * impulse;
                if (proj.attackTier === 3) {
                  const stag = e.behavior === 'boss' ? 0.65 : 1.05;
                  e.staggerTimer = Math.max(e.staggerTimer || 0, stag);
                  rs.floats.push({
                    x: e.x,
                    y: e.y - e.radius - 22,
                    text: '¡STAGGER!',
                    color: '#38BDF8',
                    life: 0.72,
                    vy: 28,
                  });
                } else if (hitCrit && e.behavior !== 'boss') {
                  e.staggerTimer = Math.max(e.staggerTimer || 0, e.isElite ? 0.12 : 0.22);
                }
              }

              const impactAccent =
                !proj.fromPet
                  ? getStreakImpactVisual(userRef.current.equippedCosmetics?.streakImpactId)
                  : null;
              rs.floats.push({
                x: e.x + (Math.random() * 14 - 7),
                y: e.y - e.radius - 8,
                text: e.punishTimer > 0 ? `💥 ${hitDmg}` : hitCrit ? `CRIT ${hitDmg}!` : `${hitDmg}`,
                color: e.punishTimer > 0 ? '#2DD4BF' : hitCrit ? '#FACC15' : '#F8FAFC',
                life: 0.55,
              });
              spawnParticles(
                proj.x,
                proj.y,
                impactAccent?.color || proj.color,
                proj.attackTier === 3 ? 12 : 6,
                proj.attackTier === 3 ? 150 : 110
              );
              if (proj.fromPlayer && !proj.fromPet) {
                pushTechImpact(
                  proj.x,
                  proj.y,
                  proj.attackTier === 3 ? 38 : proj.attackTier === 2 ? 26 : 16,
                  impactAccent?.color || proj.color,
                  impactAccent?.coreColor || proj.coreColor,
                  proj.impactKind || 'kamehameha_flare',
                  Math.atan2(proj.vy, proj.vx),
                  proj.attackTier === 3 ? 0.36 : 0.24
                );
              }
              playRoomTowerSound('hit', actorMeta);

              if (proj.pierceLeft > 0) {
                proj.pierceLeft -= 1;
                proj.damage = Math.max(5, Math.round(proj.damage * (proj.attackTier === 3 ? 0.85 : 0.6)));
              } else {
                consumed = true;
                break;
              }
            }
          }
          if (!consumed) survivingProj.push(proj);
        } else {
          if (
            Math.hypot(proj.x - p.x, proj.y - p.y) <=
            proj.radius + PLAYER_RADIUS - 2
          ) {
            damagePlayer(proj.damage);
            continue;
          }
          survivingProj.push(proj);
        }
      }
      rs.projectiles = survivingProj.filter(
        (pr) => pr.fromPlayer || !consumedEnemyProj.has(pr)
      );

      // 4b. Step Active 3D Technique Beams, Real 3D Shadow Clones, Domain/Dragon Auras & Distinct Impacts
      if (rs.roomBeams.length > 0) {
        const nextBeams: RoomBeamEffect[] = [];
        for (const bm of rs.roomBeams) {
          bm.life -= dt;
          bm.x = p.x + Math.cos(bm.angle) * 16;
          bm.y = p.y + Math.sin(bm.angle) * 16;
          bm.length = rayClipToSolidObstacles(p.x, p.y, bm.angle, bm.length, rs.obstacles, rs.animTime);
          for (const e of rs.enemies) {
            if (e.hp <= 0 || bm.hitEnemyIds.has(e.id)) continue;
            const dRay = distPointToRaySegment(bm.x, bm.y, bm.angle, bm.length, e.x, e.y);
            if (dRay <= e.radius + bm.width * 0.72) {
              bm.hitEnemyIds.add(e.id);
              const rawBmDmg = Math.max(10, Math.round(bm.dmg * (e.behavior === 'boss' ? 0.9 : 1)));
              const hitDmg = computeEnemyIncomingDamage(
                e,
                rawBmDmg,
                bm.slot === 'ultimate' ? 2 : 1,
                rs
              );
              e.hp = Math.max(0, e.hp - hitDmg);
              rs.totalDamageDealt += hitDmg;
              if (bm.isCrit) rs.critHits += 1;
              registerPlayerComboHit(p, rs, hitDmg);
              e.hitFlashTimer = 0.22;
              if (bm.slot === 'physical') grantSpecialChargeFromDamage(p, rs, hitDmg, e.maxHp);
              if (bm.slot !== 'physical' && e.hp <= 0) advanceRunMission('m_dash_kills', 1);
              pushTechImpact(e.x, e.y, bm.width * 1.35, bm.color, bm.coreColor, bm.impactKind, bm.angle, 0.34);
              pushCappedFloat(rs.floats, {
                x: e.x,
                y: e.y - e.radius - 8,
                text: `🌊 ${hitDmg}`,
                color: bm.color,
                life: 0.62,
                vy: 28,
              });
            }
          }
          if (bm.life > 0) nextBeams.push(bm);
        }
        rs.roomBeams = nextBeams;
      }

      if (rs.roomClones.length > 0) {
        const nextClones: RoomCloneSummon[] = [];
        for (const cl of rs.roomClones) {
          cl.life -= dt;
          const tEnemy =
            (cl.targetEnemyId !== null
              ? rs.enemies.find((e) => e.id === cl.targetEnemyId && e.hp > 0)
              : null) || rs.enemies.find((e) => e.hp > 0);
          if (tEnemy) {
            cl.targetX = tEnemy.x;
            cl.targetY = tEnemy.y;
          }
          const dx = cl.targetX - cl.x;
          const dy = cl.targetY - cl.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14 && !cl.strikeDone) {
            const dashSpd = 164;
            cl.angle = Math.atan2(dy, dx);
            cl.x += (dx / dist) * dashSpd * dt;
            cl.y += (dy / dist) * dashSpd * dt;
          } else if (!cl.strikeDone) {
            cl.strikeDone = true;
            if (tEnemy && tEnemy.hp > 0 && Math.hypot(tEnemy.x - cl.x, tEnemy.y - cl.y) <= tEnemy.radius + 36) {
              const cloneDmg = computeEnemyIncomingDamage(
                tEnemy,
                cl.damage,
                cl.slot === 'ultimate' ? 2 : 1,
                rs
              );
              tEnemy.hp = Math.max(0, tEnemy.hp - cloneDmg);
              rs.totalDamageDealt += cloneDmg;
              registerPlayerComboHit(p, rs, cloneDmg);
              tEnemy.hitFlashTimer = 0.2;
              if (cl.slot === 'physical') grantSpecialChargeFromDamage(p, rs, cloneDmg, tEnemy.maxHp);
              if (cl.slot !== 'physical' && tEnemy.hp <= 0) advanceRunMission('m_dash_kills', 1);
              pushCappedFloat(rs.floats, {
                x: tEnemy.x + (Math.random() * 14 - 7),
                y: tEnemy.y - tEnemy.radius - 8,
                text: `🥷 ${cloneDmg}`,
                color: cl.color,
                life: 0.58,
                vy: 26,
              });
            }
            pushTechImpact(cl.x, cl.y, 28, cl.color, '#FFFFFF', 'clone_poof', cl.angle, 0.3);
            spawnParticles(cl.x, cl.y, cl.color, 6, 110);
          }
          if (cl.life > 0) nextClones.push(cl);
        }
        rs.roomClones = nextClones;
      }

      if (rs.roomTechAuras.length > 0) {
        const nextAuras: RoomTechAura[] = [];
        for (const au of rs.roomTechAuras) {
          au.life -= dt;
          if (au.followPlayer) {
            au.x = p.x;
            au.y = p.y;
          }
          au.tickTimer -= dt;
          if (au.tickTimer <= 0) {
            au.tickTimer = 0.34;
            for (const e of rs.enemies) {
              if (e.hp <= 0) continue;
              if (Math.hypot(e.x - au.x, e.y - au.y) <= au.radius + e.radius) {
                e.hp = Math.max(0, e.hp - au.dmgPerTick);
                rs.totalDamageDealt += au.dmgPerTick;
                e.hitFlashTimer = 0.14;
                pushTechImpact(e.x, e.y, 22, au.color, au.coreColor, au.impactKind, au.angle, 0.22);
                pushCappedFloat(rs.floats, {
                  x: e.x,
                  y: e.y - e.radius - 6,
                  text: `✨ ${au.dmgPerTick}`,
                  color: au.color,
                  life: 0.45,
                  vy: 22,
                });
              }
            }
          }
          if (au.life > 0) nextAuras.push(au);
        }
        rs.roomTechAuras = nextAuras;
      }

      if (rs.roomTechImpacts.length > 0) {
        rs.roomTechImpacts = rs.roomTechImpacts.filter((imp) => {
          imp.life -= dt;
          return imp.life > 0;
        });
      }

      const remainingEnemies: RoomEnemy[] = [];
      const maxStageForChar = Math.max(0, activeStageRef.current.char.stages.length - 1);
      let killsThisStep = 0;
      for (const e of rs.enemies) {
        if (e.isGoldenChest && e.hp > 0 && (e.goldenEscapeTimer ?? 1) <= 0) {
          spawnParticles(e.x, e.y, '#FACC15', 10, 125);
          pushCappedFloat(rs.floats, {
            x: e.x,
            y: e.y - 16,
            text: '💨 Escapó el Cofre',
            color: '#94A3B8',
            life: 0.88,
            vy: 26,
          });
          continue;
        }
        if (e.hp <= 0) {
          if (e.isGoldenChest) {
            killsThisStep += 1;
            rs.goldenChestCaughtThisRun += 1;
            rs.runSecondaryEarned += 25;
            p.specialCharge = Math.min(100, p.specialCharge + 20);
            p.hp = Math.min(p.maxHp, p.hp + Math.max(12, Math.round(p.maxHp * 0.15)));
            spawnBerriesAt(e.x, e.y, 2, true);
            spawnParticles(e.x, e.y, '#FACC15', 22, 185);
            spawnParticles(e.x, e.y, '#FFFFFF', 10, 140);
            pushCappedFloat(rs.floats, {
              x: e.x,
              y: e.y - 20,
              text: '💰 ¡COFRE DORADO! +25 🍇 · +20% Esp.',
              color: '#FACC15',
              life: 1.15,
              vy: 30,
            });
            playRoomTowerSound('berry_pickup');
            const goldSealRes = unlockRunSeals(userRef.current.username, ['seal_golden_hunter'], {
              goldenChestsCaughtDelta: 1,
            });
            setCollectionMeta(goldSealRes.meta);
            if (goldSealRes.newlyUnlocked.length > 0) {
              setNewlyUnlockedSeals((prev) => [
                ...prev,
                ...goldSealRes.newlyUnlocked.filter((n) => !prev.some((x) => x.id === n.id)),
              ]);
            }
            continue;
          }
          killsThisStep += 1;
          rs.enemiesDefeated += 1;
          rs.lastKillX = e.x;
          rs.lastKillY = e.y;
          rs.lastKillColor = e.auraColor || '#FACC15';
          const steppedCapKill = getSteppedPhaseCapForWave(rs.room, maxStageForChar);
          const canReadyNext =
            rs.stageIndex < steppedCapKill ||
            (isTorre && rs.room >= 90 && rs.stageIndex >= maxStageForChar);
          if (isTorre || rs.stageIndex < maxStageForChar) {
            const baseKillKi =
              e.behavior === 'boss'
                ? 45
                : e.isElite
                ? 28
                : rs.room <= 25
                ? 20
                : 15;
            const killKi = Math.round(
              baseKillKi *
                (isTorre && rs.towerModifier ? rs.towerModifier.kiGainMult : 1) *
                (rs.spotModifier?.kiGainMult ?? 1)
            );
            rs.evolutionKi = Math.min(100, rs.evolutionKi + killKi);
            if (rs.evolutionKi >= 100 && canReadyNext) {
              rs.evolutionReady = true;
            }
          }
          if (e.behavior === 'boss') {
            spawnBerriesAt(e.x, e.y, 5, true);
          } else if (e.isElite) {
            spawnBerriesAt(e.x, e.y, 1, false);
          }
          if (p.postDashKillTimer > 0) {
            advanceRunMission('m_dash_kills', 1);
          }
          spawnParticles(
            e.x,
            e.y,
            e.auraColor || '#FACC15',
            e.behavior === 'boss' ? 24 : 13,
            175
          );
          spawnParticles(e.x, e.y, '#FFFFFF', e.behavior === 'boss' ? 10 : 5, 130);
          playRoomTowerSound('enemy_defeat', {
            charId: e.charId,
            anime: e.anime,
          });
          const killHeal =
            p.vampiricHeal + (activeSynSet.has('syn_voluntad_inmortal') ? 2 : 0);
          if (killHeal > 0) {
            p.hp = Math.min(p.maxHp, p.hp + killHeal);
          }
          const plagueCombo =
            activeSynSet.has('syn_plaga_explosiva') && e.poisonStacks > 0;
          if (p.killBlastLevel > 0 || plagueCombo) {
            const blastRadius = plagueCombo ? 124 : 92;
            const blastDmg = Math.max(
              10,
              Math.round(
                p.baseDmg *
                  p.damageMult *
                  (0.34 + Math.max(1, p.killBlastLevel) * 0.2) *
                  (plagueCombo ? 1.38 : 1)
              )
            );
            for (const other of rs.enemies) {
              if (other.id !== e.id && other.hp > 0) {
                if (Math.hypot(other.x - e.x, other.y - e.y) <= blastRadius) {
                  other.hp = Math.max(0, other.hp - blastDmg);
                  other.hitFlashTimer = 0.14;
                  rs.floats.push({
                    x: other.x,
                    y: other.y - other.radius - 6,
                    text: plagueCombo ? `☣️ ${blastDmg}` : `💣 ${blastDmg}`,
                    color: plagueCombo ? '#C084FC' : '#FB7185',
                    life: 0.55,
                  });
                }
              }
            }
            spawnParticles(e.x, e.y, plagueCombo ? '#A855F7' : '#FB7185', 10, 130);
          }
        } else {
          remainingEnemies.push(e);
        }
      }
      rs.enemies = remainingEnemies.filter(
        (e) => e.hp > 0 && !(e.isGoldenChest && (e.goldenEscapeTimer ?? 1) <= 0)
      );
      if (rs.enemies.length === 0) {
        // Immediate Ki-charging cutoff the instant the last living enemy dies
        p.isChargingKi = false;
        p.specialChargeVfxCooldown = 0;
      }
      if (
        killsThisStep > 0 &&
        rs.evolutionReady &&
        rs.enemies.length > 0 &&
        rs.transformTimer <= 0 &&
        rs.autoTransformDelay <= 0
      ) {
        rs.autoTransformDelay = 0.24;
      }

      if (rs.enemies.length === 0 && !rs.portalOpen && !rs.finisherTriggered) {
        rs.finisherTriggered = true;
        rs.finishersCount += 1;
        const wasBossFinisher = isTorre ? rs.room % 5 === 0 : isTowerBossWave(rs.room);
        rs.finisherIsBoss = wasBossFinisher;
        rs.finisherTimer = wasBossFinisher ? 0.92 : 0.72;
        rs.projectiles = [];
        rs.meteorStrikes = [];
        rs.shakeTimer = Math.max(rs.shakeTimer, wasBossFinisher ? 0.28 : 0.16);
        spawnParticles(
          rs.lastKillX,
          rs.lastKillY,
          wasBossFinisher ? '#FACC15' : rs.lastKillColor,
          wasBossFinisher ? 30 : 20,
          210
        );
        spawnParticles(rs.lastKillX, rs.lastKillY, '#2DD4BF', 12, 145);
        rs.floats.push({
          x: rs.lastKillX,
          y: rs.lastKillY - 22,
          text: wasBossFinisher ? '👑 ¡GOLPE DE GRACIA!' : '⚡ ¡REMATE!',
          color: '#FACC15',
          life: 0.9,
        });
        rs.bannerText = wasBossFinisher
          ? '👑 ¡GOLPE DE GRACIA!'
          : '⚡ ¡ÚLTIMO ALIENTO · REMATE!';
        rs.bannerTimer = 1.1;
        setFinisherFlashKey((k) => k + 1);
        setFinisherOverlay({
          active: true,
          isBoss: wasBossFinisher,
          label: wasBossFinisher ? '👑 ¡GOLPE DE GRACIA!' : '⚡ ¡REMATE FINAL!',
        });
      }

      if (rs.portalOpen) {
        const portalDist = Math.hypot(p.x - ARENA_W / 2, p.y - (WALL_TOP + 10));
        const climbedTorreStairs =
          isTorre && Math.abs(p.x - ARENA_W / 2) <= 46 && p.y <= WALL_TOP - 14;
        if ((!isTorre && portalDist <= 36) || climbedTorreStairs) {
          handleRoomClearedTransition();
          return;
        }
      }

      rs.particles = rs.particles.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        return pt.life > 0;
      });
      rs.floats = rs.floats.filter((fl) => {
        fl.y -= (fl.vy ?? 30) * dt;
        fl.life -= dt;
        return fl.life > 0;
      });
      while (rs.floats.length > MAX_FLOATS_ON_SCREEN) {
        const dropIdx = rs.floats.findIndex((fl) => !fl.isPlayerDamage);
        if (dropIdx >= 0) {
          rs.floats.splice(dropIdx, 1);
        } else {
          rs.floats.shift();
        }
      }
    };

    const renderArenaDom = () => {
      const reg = domRegistryRef.current;
      const rs = roomStateRef.current;
      const p = playerRef.current;

      let lockTargetId: number | null = null;
      let minD = Infinity;
      for (const e of rs.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          lockTargetId = e.id;
        }
      }

      if (reg.syncThreeFrame) {
        const activePet = equippedPetRef.current;
        const petRt = petStateRef.current;
        const flankThreats: SyncFlankThreatInput[] = [];
        for (const e of rs.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          const ang = Math.atan2(dy, dx);
          const offAxis = Math.abs(angleDiffRad(ang, p.facingAngle)) > 0.95;
          const isFlankRush =
            (offAxis && dist <= 235) ||
            (e.telegraphKind === 'dash_strike' && offAxis && dist <= 290) ||
            (e.enemyPetRole === 'flanker' && dist <= 210);
          if (isFlankRush) {
            const urgency = Math.max(
              0.35,
              Math.min(
                1,
                1 - dist / 285 + (e.telegraphKind === 'dash_strike' ? 0.32 : 0)
              )
            );
            flankThreats.push({
              angle: ang,
              urgency,
              color: e.telegraphKind !== 'none' ? '#EF4444' : '#FB923C',
            });
          }
        }
        for (const proj of rs.projectiles) {
          if (proj.fromPlayer) continue;
          const dx = proj.x - p.x;
          const dy = proj.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= 170) {
            const ang = Math.atan2(dy, dx);
            if (Math.abs(angleDiffRad(ang, p.facingAngle)) > 0.95) {
              flankThreats.push({
                angle: ang,
                urgency: 0.95,
                color: '#F87171',
              });
            }
          }
        }
        flankThreats.sort((a, b) => b.urgency - a.urgency);
        const topFlankThreats = flankThreats.slice(0, 2);

        reg.syncThreeFrame({
          animTime: rs.animTime,
          shakeTimer: rs.shakeTimer,
          portalOpen: rs.portalOpen,
          player: {
            x: p.x,
            y: p.y,
            vx: p.vx,
            vy: p.vy,
            facingAngle: p.facingAngle,
            walkPhase: p.walkPhase,
            isMoving: p.isMoving,
            attackAnimTimer: p.attackAnimTimer,
            hitFlashTimer: p.hitFlashTimer,
            staggerTimer: playerHitRecoilRef.current.timer,
            hitFromAngle: playerHitRecoilRef.current.fromAngle,
            lookAngle: (() => {
              let bestD = Infinity;
              let ang: number | undefined;
              for (let i = 0; i < rs.enemies.length; i += 1) {
                const en = rs.enemies[i];
                if (en.hp <= 0) continue;
                const d = (en.x - p.x) * (en.x - p.x) + (en.y - p.y) * (en.y - p.y);
                if (d < bestD) {
                  bestD = d;
                  ang = Math.atan2(en.y - p.y, en.x - p.x);
                }
              }
              return ang;
            })(),
            invulnTimer: p.invulnTimer,
            dashTimer: p.dashTimer,
            hp: p.hp,
            maxHp: p.maxHp,
            shieldCharges: p.shieldCharges,
            inWater: rs.playerTerrainStatus.wet,
            inQuicksand: rs.playerTerrainStatus.sinking,
            burning: rs.playerTerrainStatus.burning,
            isSlidingIce: Boolean(rs.playerTerrainStatus.slidingIce),
            isChargingKi: p.isChargingKi,
            specialChargePct: Math.round(p.specialCharge),
            attackTier: p.attackTier,
            overheadOrbTimer: p.overheadOrbTimer,
            isJustDodging: p.justDodgeActiveTimer > 0,
            isGenkidama: p.isGenkidamaCast,
            techPoseId: p.techPoseId,
            techCastPhase: p.techCastPhase,
            techCastProgress:
              p.techCastDuration > 0
                ? 1 - Math.max(0, Math.min(1, p.techCastTimer / p.techCastDuration))
                : 0,
            techAccentColor: p.techAccentColor,
            awakeningActive: p.awakeningTimer > 0,
          },
          pet: activePet
            ? {
                x: petRt.x,
                y: petRt.y,
                angle: petRt.angle,
                facingAngle: petRt.facingAngle,
                castFlashTimer: petRt.castFlashTimer,
                castProgress:
                  petRt.castFlashTimer > 0 && (petRt.castFlashMax || 0) > 0
                    ? 1 -
                      Math.max(
                        0,
                        Math.min(1, petRt.castFlashTimer / (petRt.castFlashMax || 0.3))
                      )
                    : 0,
                animStyle: petRt.animStyle || getPetUniqueSignature(activePet).animStyle,
                shockwaveTimer: petRt.shockwaveTimer,
                shockwaveX: petRt.shockwaveX,
                shockwaveY: petRt.shockwaveY,
              }
            : null,
          enemies: rs.enemies.map((e) => ({
            id: e.id,
            x: e.x,
            y: e.y,
            vx: e.vx,
            vy: e.vy,
            radius: e.radius,
            hp: e.hp,
            maxHp: e.maxHp,
            facingAngle: e.facingAngle,
            walkPhase: e.walkPhase,
            attackAnimTimer: e.attackAnimTimer,
            hitFlashTimer: e.hitFlashTimer,
            isBoss: e.behavior === 'boss',
            isElite: Boolean(e.isElite),
            isEnemyPet: Boolean(e.isEnemyPet),
            enemyPetRole: e.enemyPetRole,
            isGoldenChest: Boolean(e.isGoldenChest),
            isBossClone: Boolean(e.isBossClone),
            bossShieldHits: e.bossShieldHits || 0,
            bossPhase2: e.bossPhase2Triggered,
            telegraphKind: e.telegraphKind,
            telegraphTimer: e.telegraphTimer,
            telegraphMax: e.telegraphMax,
            targetX: e.targetX,
            targetY: e.targetY,
            aoePoints: e.aoePoints,
            telegraphColor: e.bossPhase2Triggered ? '#EF4444' : e.signature.primaryColor,
            sweepAngle:
              e.sweepActiveTimer > 0
                ? e.sweepAngle +
                  (e.sweepEndAngle - e.sweepAngle) *
                    (1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer))
                : e.sweepAngle,
            sweepEndAngle: e.sweepEndAngle,
            sweepActive: e.sweepActiveTimer > 0,
            sweepLength:
              e.sweepActiveTimer > 0
                ? rayClipToSolidObstacles(
                    e.x,
                    e.y,
                    e.sweepAngle +
                      (e.sweepEndAngle - e.sweepAngle) *
                        (1 - e.sweepActiveTimer / Math.max(0.1, e.sweepMaxTimer)),
                    380,
                    rs.obstacles,
                    rs.animTime
                  )
                : 380,
            punishWindow: e.punishTimer > 0,
            frozen: rs.transformTimer > 0,
            staggerTimer: e.staggerTimer || 0,
          })),
          projectiles: rs.projectiles,
          playerBeams: rs.roomBeams,
          playerClones: rs.roomClones,
          techAuras: rs.roomTechAuras,
          techImpacts: rs.roomTechImpacts,
          berries: rs.berries.map((b) => ({
            id: b.id,
            x: b.x,
            y: b.y,
            z: b.z,
            color: b.color,
            glowColor: b.glowColor,
            magnetic: Math.hypot(b.x - p.x, b.y - p.y) <= 95 || rs.enemies.length === 0,
            absorbedScale: b.absorbedScale,
          })),
          meteorStrikes: rs.meteorStrikes,
          particles: rs.particles,
          floats: rs.floats,
          lockTargetId,
          aimGuide: (() => {
            if (lockTargetId === null) return null;
            const tgt = rs.enemies.find((cand) => cand.id === lockTargetId && cand.hp > 0);
            if (!tgt) return null;
            const dist = Math.hypot(tgt.x - p.x, tgt.y - p.y);
            if (dist < 18) return null;
            return {
              x: p.x,
              y: p.y,
              angle: Math.atan2(tgt.y - p.y, tgt.x - p.x),
              length: p.isChargingKi ? 82 : p.justDodgeEmpowerTimer > 0 ? 72 : 52,
              color:
                p.ultimateCharge >= 100
                  ? '#FACC15'
                  : p.justDodgeEmpowerTimer > 0
                    ? '#2DD4BF'
                    : p.isChargingKi
                      ? '#38BDF8'
                      : '#7DD3FC',
              opacity: p.isChargingKi ? 0.72 : 0.42,
            };
          })(),
          dashTrailColor:
            playerChibiRef.current.trimColor ||
            playerChibiRef.current.auraColor ||
            '#2DD4BF',
          justDodgeFlashTimer: p.justDodgeFlashTimer,
          justDodgeEmpowerTimer: p.justDodgeEmpowerTimer,
          ultimateFlashTimer: p.ultimateBlastTimer,
          ultimateFlashMaxTimer: 0.72,
          ultimateFlashColor: p.ultimateFlashColor,
          stairClimbProgress: rs.stairClimbProgress,
          playerSinkY: p.playerSinkY,
          terrainContacts: rs.terrainContacts,
          shockPads: rs.shockPads,
          flankThreats: topFlankThreats,
          obstaclesState: rs.allObstacles
            .filter((o) => o.destructible)
            .map((o) => ({
              id: o.id,
              hpPct: o.maxHp ? Math.max(0, (o.hp ?? 0) / o.maxHp) : 1,
              destroyed: (o.hp ?? 0) <= 0,
              ricochetCount: rs.obstacleRicochetCounts[o.id] || 0,
            })),
          transform: {
            active: rs.transformTimer > 0,
            progress:
              rs.transformTimer > 0
                ? 1 - Math.max(0, Math.min(1, rs.transformTimer / Math.max(0.1, rs.transformDuration)))
                : 0,
            color: rs.transformColor,
            waveTimer: rs.transformWaveTimer,
          },
          clashState: rs.clash.active
            ? {
                active: true,
                x: rs.clash.x,
                y: rs.clash.y,
                playerRatio: Math.max(0, Math.min(1, rs.clash.playerPower / 100)),
                color: rs.clash.color,
              }
            : null,
          hudOverlay: {
            playerHpFill: reg.playerHpFill,
            playerBarWrap: reg.playerBarWrap,
            hurtVignette: reg.hurtVignette,
            lowHpVignette: reg.lowHpVignette,
            lowHpSplatter: reg.lowHpSplatter,
            enemyBars: reg.enemyBars,
            floatLayer: reg.floatLayer,
            flankIndicators: reg.flankIndicators,
          },
        });
        rs.terrainContacts = [];
      }

      // Virtual Dynamic Floating Touch Joystick Indicator (Screen Coordinates)
      if (reg.joystickWrap && reg.joystickKnob) {
        if (joyRef.current.active && joyRef.current.source === 'stage') {
          reg.joystickWrap.style.display = 'block';
          reg.joystickWrap.style.left = `${joyRef.current.originX.toFixed(1)}px`;
          reg.joystickWrap.style.top = `${joyRef.current.originY.toFixed(1)}px`;
          reg.joystickKnob.style.transform = `translate(calc(-50% + ${(
            joyRef.current.dx * 28
          ).toFixed(1)}px), calc(-50% + ${(joyRef.current.dy * 28).toFixed(1)}px))`;
        } else {
          reg.joystickWrap.style.display = 'none';
        }
      }
    };

    const tick = (now: number) => {
      if (screenRef.current !== 'PLAYING') return;
      const dt = Math.min(0.033, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const rsPre = roomStateRef.current;
      let simDt = dt;
      if (rsPre.transformTimer > 0) {
        simDt = dt;
      } else if (rsPre.finisherTimer > 0) {
        rsPre.finisherTimer = Math.max(0, rsPre.finisherTimer - dt);
        simDt = dt * 0.24;
        if (rsPre.finisherTimer <= 0) {
          const dyingRemaining = domRegistryRef.current.getDyingCount?.() ?? 0;
          if (dyingRemaining > 0) {
            rsPre.finisherTimer = 0.08;
          } else {
            rsPre.portalOpen = true;
            rsPre.bannerText = isTorre
              ? 'Escalinata Norte iluminada ▲'
              : 'Portal superior abierto ▲';
            rsPre.bannerTimer = 1.75;
            setFinisherOverlay({ active: false, isBoss: false, label: '' });
            playRoomTowerSound('room_clear', {
              charId: activeStageRef.current.char.id,
              anime: activeStageRef.current.char.anime,
            });
          }
        }
      } else if (rsPre.hitStopTimer > 0) {
        rsPre.hitStopTimer = Math.max(0, rsPre.hitStopTimer - dt);
        simDt = dt * 0.58;
      }

      stepSimulation(simDt);
      renderArenaDom();

      const rs = roomStateRef.current;
      const enemyIdsKey = rs.enemies.map((e) => e.id).join(',');
      if (
        enemyIdsKey !== lastRenderedEnemyIdsRef.current ||
        rs.portalOpen !== lastRenderedPortalOpenRef.current
      ) {
        lastRenderedEnemyIdsRef.current = enemyIdsKey;
        lastRenderedPortalOpenRef.current = rs.portalOpen;
        const aliveSet = new Set(rs.enemies.map((e) => e.id));
        for (const id of Array.from(domRegistryRef.current.enemyBars.keys())) {
          if (!aliveSet.has(id)) {
            domRegistryRef.current.enemyBars.delete(id);
          }
        }
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: toEnemySnapshots(rs.enemies),
          portalOpen: rs.portalOpen,
        }));
        if (rs.enemies.length === 0 || rs.portalOpen) {
          playerRef.current.isChargingKi = false;
          playerRef.current.specialChargeVfxCooldown = 0;
          setHudState((prev) => ({
            ...prev,
            enemiesLeft: rs.enemies.length,
            portalOpen: rs.portalOpen,
            isChargingKi: false,
          }));
        }
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.09) {
        hudSyncAccum = 0;
        const p = playerRef.current;
        const boss = rs.enemies.find((e) => e.behavior === 'boss');
        const curCharObj = activeStageRef.current.char;
        const curStObj = curCharObj.stages[rs.stageIndex] || curCharObj.stages[0];
        const nextStObj = curCharObj.stages[rs.stageIndex + 1] || null;
        setHudState((prev) => ({
          ...prev,
          sagaId: rs.sagaId,
          room: rs.room,
          hp: Math.max(0, Math.round(p.hp)),
          maxHp: Math.round(p.maxHp),
          shield: p.shieldCharges,
          dashReadyPct: (() => {
            const totalCd = Math.max(0.6, 2.9 * p.dashCooldownMult);
            return p.dashCooldown <= 0
              ? 100
              : Math.min(99, Math.round(((totalCd - p.dashCooldown) / totalCd) * 100));
          })(),
          dashCdLeft: Number(Math.max(0, p.dashCooldown).toFixed(1)),
          justDodgeReady: p.justDodgeCooldown <= 0,
          justDodgeReadyPct: (() => {
            const maxJd = Math.max(1.5, p.justDodgeMaxCooldown || 4.5);
            return p.justDodgeCooldown <= 0
              ? 100
              : Math.min(99, Math.round(((maxJd - p.justDodgeCooldown) / maxJd) * 100));
          })(),
          justDodgeCdLeft: Number(Math.max(0, p.justDodgeCooldown).toFixed(1)),
          justDodgeEmpowered: p.justDodgeEmpowerTimer > 0,
          justDodgeReadyAlert: p.justDodgeReadyAlertTimer > 0,
          ultimateCharge: Math.round(p.ultimateCharge),
          ultimateName:
            rs.runLoadout?.ultimate.name || warriorMovesetRef.current.ultimate.name,
          ultimateEffect:
            rs.runLoadout?.ultimate.effect || warriorMovesetRef.current.ultimate.effect,
          basicName:
            rs.runLoadout?.physical.name || warriorMovesetRef.current.physical.name,
          isChargingKi: p.isChargingKi,
          specialCharge: Math.round(p.specialCharge),
          specialName:
            rs.runLoadout?.special.name || warriorMovesetRef.current.special.name,
          specialThreshold: hasTempBuff('ki_charge_discount') ? 22 : 35,
          isJustDodging: p.justDodgeActiveTimer > 0,
          petBoostLabel: equippedPetRef.current
            ? `🐾 ${equippedPetRef.current.name}`
            : '',
          petReady: petStateRef.current.cooldownTimer <= 0,
          petCdLeft: Number(Math.max(0, petStateRef.current.cooldownTimer).toFixed(1)),
          terrainComboKind: p.terrainComboTimer > 0 ? p.terrainComboKind : null,
          orbCharges: rs.orbCharges,
          orbName: rs.orbName,
          orbIcon: rs.orbIcon,
          portalOpen: rs.portalOpen,
          enemiesLeft: rs.enemies.length,
          enemiesTotal: rs.enemiesTotal,
          activeBlessingIds: TOWER_BLESSINGS_CATALOG.filter(
            (b) => (p.upgradeCounts[b.id] || 0) > 0
          ).map((b) => b.id),
          bossName: boss ? boss.name : '',
          bossStage: boss ? boss.stageName : '',
          bossMove: boss ? boss.signature.moveName : '',
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
          bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
          bossPhase2: Boolean(boss?.bossPhase2Triggered),
          runSecondaryEarned: rs.runSecondaryEarned,
          bannerText: rs.bannerTimer > 0 ? rs.bannerText : '',
          stageIndex: rs.stageIndex,
          stageName: curStObj?.phase || prev.stageName,
          nextStageName: nextStObj?.phase || '',
          evolutionKi: Math.round(rs.evolutionKi),
          evolutionReady: rs.evolutionReady,
          isTransforming: rs.transformTimer > 0,
          transformLabel: rs.transformLabel,
          evolutionMastery: rs.evolutionMastery,
          towerTimeLeft: Math.ceil(rs.towerTimeLeft),
          towerTimeLimit: rs.towerTimeLimit,
          towerTimedExpired: rs.towerTimedExpired,
          towerModNotice: rs.towerModNoticeTimer > 0 ? rs.towerModNotice : null,
          obstacleNotice: rs.obstacleNoticeTimer > 0 ? rs.obstacleNotice : null,
          playerTerrainStatus: rs.playerTerrainStatus,
          activeTempBuffs: rs.activeTempBuffs.map((b) => ({
            id: b.id,
            icon: b.icon,
            title: b.title,
            remainingSec: Math.ceil(b.remainingSec),
            remainingRooms: b.remainingRooms,
            accent: b.accent,
          })),
          expiredBuffTitle:
            rs.expiredBuffNotice && rs.expiredBuffNotice.timer > 0
              ? rs.expiredBuffNotice.title
              : null,
          encounterTag: rs.encounterIdentity?.shortTag || '',
          encounterIcon: rs.encounterIdentity?.icon || '',
          encounterAccent: rs.encounterIdentity?.accent || '#38BDF8',
          dailyTrainingBadge:
            rs.dailyTrainingBonus?.active && rs.room === rs.startWave
              ? rs.dailyTrainingBonus.shortBadge
              : null,
          spotModifier: rs.spotModifier
            ? {
                label: rs.spotModifier.label,
                shortRule: rs.spotModifier.shortRule,
                color: rs.spotModifier.color,
              }
            : null,
          comboHits: p.comboHits,
          comboMult: p.comboMult,
          awakeningReady: p.awakeningReady,
          awakeningActive: p.awakeningTimer > 0,
          awakeningTimeLeft: Math.max(0, Number(p.awakeningTimer.toFixed(1))),
          almostPerfectStreak: p.almostPerfectStreak,
          weatherKind: rs.weatherKind,
          isDailySeedRun: rs.isDailySeedRun,
          goldenChestTimeLeft: Math.ceil(
            rs.enemies.find((e) => e.isGoldenChest && e.hp > 0)?.goldenEscapeTimer || 0
          ),
          flashChallenge: rs.flashChallenge ? { ...rs.flashChallenge } : null,
        }));
        if (rs.clash.active) {
          setClashOverlay({
            playerPower: Math.round(rs.clash.playerPower),
            timeLeft: Math.max(0, Number((rs.clash.maxDuration - rs.clash.elapsed).toFixed(1))),
            maxDuration: rs.clash.maxDuration,
            playerMoveName: rs.clash.playerMoveName,
            bossMoveName: rs.clash.bossMoveName,
            color: rs.clash.color,
          });
        } else {
          setClashOverlay((prev) => (prev ? null : prev));
        }
      }

      if (screenRef.current === 'PLAYING') {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    renderArenaDom();
    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    screen,
    advanceRunMission,
    clearInputs,
    computeEnemyIncomingDamage,
    dailySeedInfo.goalWave,
    findConeTargetEnemy,
    grantRunChestOnce,
    handleRoomClearedTransition,
    hasTempBuff,
    isTorre,
    registerPlayerComboHit,
    spawnBerriesAt,
    triggerLiveTransformation,
    triggerManualBasicAttack,
  ]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const stageEl = domRegistryRef.current.stageRoot;
    if (!stageEl) return { x: clientX, y: clientY };
    const rect = stageEl.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenRef.current !== 'PLAYING' || roomStateRef.current.clash.active) return;
    if (
      joyRef.current.active &&
      joyRef.current.source === 'stage' &&
      joyRef.current.pointerId !== null &&
      joyRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    unlockPvpAudio();
    const stageEl = domRegistryRef.current.stageRoot;
    const rect = stageEl?.getBoundingClientRect();
    const pt = toStageCoords(e.clientX, e.clientY);
    const maxJoyX = rect
      ? rect.width < rect.height
        ? Math.max(150, rect.width * 0.46)
        : Math.max(240, rect.width * 0.56)
      : 380;
    if (pt.x > maxJoyX || pt.y < 64) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore pointer capture issues on simulated pointers
    }
    joyRef.current = {
      active: true,
      source: 'stage',
      pointerId: e.pointerId,
      originX: pt.x,
      originY: pt.y,
      curX: pt.x,
      curY: pt.y,
      dx: 0,
      dy: 0,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !joyRef.current.active ||
      joyRef.current.source !== 'stage' ||
      joyRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    const pt = toStageCoords(e.clientX, e.clientY);
    const rx = pt.x - joyRef.current.originX;
    const ry = pt.y - joyRef.current.originY;
    const dist = Math.hypot(rx, ry);
    const maxR = 38;
    const clamped = Math.min(1, (dist / maxR) * hudPrefsRef.current.joystickSensitivity);
    joyRef.current.curX = pt.x;
    joyRef.current.curY = pt.y;
    if (dist > 3) {
      joyRef.current.dx = (rx / dist) * clamped;
      joyRef.current.dy = (ry / dist) * clamped;
    } else {
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyRef.current.source === 'stage' && joyRef.current.pointerId === e.pointerId) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Safe cleanup
      }
      joyRef.current.active = false;
      joyRef.current.source = null;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const activeTier = getTowerBiomeTheme(hudState.room, hudState.sagaId);
  const activeSagaObj = getSagaById(hudState.sagaId);

  const activePlayerSnapshot = useMemo(
    () => ({
      charId: warrior.id,
      name: warrior.name,
      stageName: activeStage.stageName,
      stageIndex: activeStage.stageIndex,
      effectiveLevel: activeStage.effectiveLevel,
      profile: playerChibiProfile,
      radius: PLAYER_RADIUS,
      levelLabel: activeStage.stageName
        ? `Lv.${activeStage.effectiveLevel} ${activeStage.stageName}`
        : `Lv.${activeStage.effectiveLevel} ${warrior.name}`,
      hpPct: hudState.hp / Math.max(1, hudState.maxHp),
      shieldCharges: hudState.shield,
      equippedAccessories,
    }),
    [
      warrior.id,
      warrior.name,
      activeStage.stageName,
      activeStage.stageIndex,
      activeStage.effectiveLevel,
      playerChibiProfile,
      hudState.hp,
      hudState.maxHp,
      hudState.shield,
      equippedAccessories,
    ]
  );

  // ================= LOBBY VIEW =================
  if (screen === 'LOBBY') {
    const unlockedCount = ANIME_SAGAS.filter(
      (s) => sagaProgressMap[s.id]?.unlocked
    ).length;

    const unlockedCheckpoints = selectedSagaEntry.checkpoints || [];
    const latestCheckpoint =
      unlockedCheckpoints.length > 0 ? Math.max(...unlockedCheckpoints) : null;
    const completedDailyCount = dailyMissionsSnapshot.missions.filter(
      (m) => m.completed
    ).length;
    const sagaCarryover = isTorre
      ? computeTowerCrossSagaCarryover(
          sagaProgressMap,
          roomSagaProgressForCarry,
          selectedSaga.id
        )
      : computeCrossSagaCarryover(sagaProgressMap, selectedSaga.id);

    const previewFloorNum = Math.max(1, selectedSagaEntry.bestWave || 1);
    const previewBiome = getTowerBiomeTheme(previewFloorNum, selectedSaga.id);
    const previewAscent = isTorre ? getTowerAscentFloorInfo(previewFloorNum) : null;

    return (
      <div className="flex flex-col gap-3">
        {/* Weekly Challenge Modifier Banner */}
        {(() => {
          const mod = getWeeklyChallengeModifier();
          return (
            <div
              className="rounded-xl border bg-[#07090F] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              style={{ borderColor: `${mod.accentColor}55` }}
            >
              <div className="min-w-0">
                <span
                  className="font-black uppercase tracking-wider mr-1.5"
                  style={{ color: mod.accentColor }}
                >
                  ✦ {mod.weekLabel} · {mod.title}
                </span>
                <span className="text-slate-300">{mod.effect}</span>
              </div>
              <span className="text-[10px] font-bold text-slate-400 whitespace-nowrap">
                {mod.rewardHint}
              </span>
            </div>
          );
        })()}
        {/* Compact Hero & Currency Header */}
        <section
          className={`rounded-2xl border p-3.5 sm:p-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)] ${
            isTorre
              ? 'bg-[radial-gradient(circle_at_15%_15%,rgba(230,33,41,0.16),#090B10_72%)]'
              : 'bg-[radial-gradient(circle_at_15%_15%,rgba(45,212,191,0.11),#090B10_72%)]'
          }`}
          style={{
            borderColor: isTorre ? 'rgba(230,33,41,0.55)' : `${SECONDARY_CURRENCY_COLOR}55`,
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <ChibiPortrait3D
                charId={warrior.id}
                stageIndex={activeStage.stageIndex}
                stageName={activeStage.stageName}
                level={activeStage.effectiveLevel}
                auraColor={playerChibiProfile.trimColor || warrior.auraColor}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-[10.5px] font-black uppercase tracking-wider leading-tight"
                    style={{ color: isTorre ? '#E62129' : SECONDARY_CURRENCY_COLOR }}
                  >
                    {isTorre
                      ? 'Modo Torre · Ascenso Extremo · Bloques ×5 y Jefes ×10'
                      : 'Modo Salas · 12 Sagas × 100 Oleadas · Jefes ×10 y ×25'}
                  </span>
                  {isTorre && (
                    <span className="px-1.5 py-0.5 rounded bg-[#E62129]/15 border border-[#E62129]/45 text-[9.5px] font-black uppercase text-rose-200">
                      Alta exigencia
                    </span>
                  )}
                </div>
                <h2 className="text-base sm:text-lg font-black text-[#F1F5F9] leading-tight flex flex-wrap items-baseline gap-x-2 gap-y-0.5 mt-0.5">
                  <span>{warrior.name}</span>
                  <span
                    className="text-xs sm:text-sm font-extrabold"
                    style={{ color: playerChibiProfile.trimColor || warrior.auraColor }}
                  >
                    {activeStage.stageName}
                  </span>
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#8A92A2] mt-0.5 tabular-nums">
                  <span>Nv.{lv.level}</span>
                  <span>·</span>
                  <span>Sagas {unlockedCount}/12</span>
                  <span>·</span>
                  <span className="text-amber-300 font-bold">
                    {isTorre ? `Récord: Piso ${bestFloor}/100` : `Récord: Sala ${bestFloor}/100`}
                  </span>
                  <span>·</span>
                  <span className="text-teal-300 font-bold">
                    ATK {lobbyEffectiveStats.totalAtkWithEquip} · HP {lobbyEffectiveStats.totalHpWithEquip}
                  </span>
                  {lobbyEffectiveStats.activeSets.length > 0 && (
                    <span className="text-amber-300 font-bold">
                      · {lobbyEffectiveStats.activeSets.length} set(s)
                    </span>
                  )}
                </div>
                {(() => {
                  const dailyCompletedToday =
                    collectionMeta.dailyRecord.lastCompletedDate === dailySeedInfo.dateKey;
                  const presetCount = Object.keys(collectionMeta.presets || {}).length;
                  const hint = getAlmostReadyHint({
                    bestFloor,
                    meta: collectionMeta,
                    dailyWorkoutActive: dailyTrainingBonusLobby.active,
                    dailyCompletedToday,
                    presetCount,
                    isTorre,
                  });
                  return (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold leading-tight truncate max-w-full ${
                          hint.tone === 'gold'
                            ? 'bg-amber-500/10 border-amber-400/45 text-amber-200'
                            : hint.tone === 'emerald'
                            ? 'bg-emerald-500/10 border-emerald-400/45 text-emerald-200'
                            : 'bg-cyan-500/10 border-cyan-400/45 text-cyan-200'
                        }`}
                      >
                        ✨ {hint.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSealsModalOpen(true)}
                        className="px-2 py-0.5 rounded-lg border border-amber-400/50 bg-[#121014] hover:bg-amber-500/15 text-[10px] font-black text-amber-300 inline-flex items-center gap-1"
                      >
                        🏆 Sellos ({collectionMeta.unlockedSeals.length}/{RUN_SEALS_CATALOG.length})
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleMuteQuotes}
                        className="px-2 py-0.5 rounded-lg border border-[#1E2534] bg-[#07080B] text-[10px] font-bold text-slate-300 hover:text-white"
                        title={collectionMeta.combatQuotesMuted ? 'Activar frases de combate' : 'Silenciar frases de combate'}
                      >
                        {collectionMeta.combatQuotesMuted ? '💬 Off' : '💬 Frases'}
                      </button>
                    </div>
                  );
                })()}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-start lg:self-center">
              <HudSettingsButton
                showCameraSlider={false}
                className="min-h-[42px] px-3 rounded-xl bg-[#07080B] border border-[#1B1E26] hover:border-[#2DD4BF]/60 text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5"
              />
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
                className="min-h-[42px] px-3 rounded-xl bg-[#07080B] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#8A92A2]" />
                )}
              </button>
              <div className="rounded-xl border border-[#FACC15]/40 bg-[#07080B] px-3 py-1.5 text-right tabular-nums">
                <div className="text-[9px] font-bold uppercase text-[#FACC15]">Monedas</div>
                <div className="text-xs sm:text-sm font-black text-[#FACC15]">
                  🪙 {primaryCoinsBalance.toLocaleString('es-ES')}
                </div>
              </div>
              <div
                className="rounded-xl border bg-[#07080B] px-3 py-1.5 text-right tabular-nums"
                style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}55` }}
              >
                <div
                  className="text-[9px] font-bold uppercase"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_NAME}
                </div>
                <div
                  className="text-xs sm:text-sm font-black"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_ICON} {secondaryBalance.toLocaleString('es-ES')}
                </div>
              </div>
            </div>
          </div>

          {/* 12-Saga Selector Carousel */}
          <div className="mt-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-black text-white uppercase tracking-wider">
                {isTorre
                  ? 'Torres de Ascenso · 10 Torres (100 Pisos)'
                  : 'Zona de Combate · Sagas (100 Oleadas)'}
              </span>
              <span className="text-[10.5px] text-slate-400">
                {isTorre
                  ? 'Reglas por piso/bloque · Bendiciones cada 5 pisos y Cofre por récord cada 25'
                  : 'Botín garantizado Épico/Legendario/Mítico cada 25 salas'}
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1.5 snap-x">
              {ANIME_SAGAS.map((saga) => {
                const entry = sagaProgressMap[saga.id];
                const isUnlocked = Boolean(entry?.unlocked);
                const isCompleted = Boolean(entry?.completed);
                const isSelected = selectedSagaId === saga.id;
                const best = entry?.bestWave || 0;
                return (
                  <button
                    key={saga.id}
                    type="button"
                    onClick={() => setSelectedSagaId(saga.id)}
                    className={`snap-start shrink-0 w-[154px] rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? isTorre
                          ? 'bg-[#180B10] ring-1 ring-[#E62129]/70'
                          : 'bg-[#101827] ring-1 ring-teal-400/60'
                        : isUnlocked
                        ? 'bg-[#07080B] border-[#1B1E26] hover:border-slate-600'
                        : 'bg-[#050609] border-[#141720] opacity-70'
                    }`}
                    style={
                      isSelected ? { borderColor: isTorre ? '#E62129' : saga.accentColor } : undefined
                    }
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-base">{saga.badgeIcon}</span>
                      {isCompleted ? (
                        <span className="text-[10px] font-black text-emerald-400 inline-flex items-center gap-0.5">
                          <CheckCircle2 className="w-3 h-3" /> 100%
                        </span>
                      ) : isUnlocked ? (
                        <span
                          className="text-[10px] font-black tabular-nums"
                          style={{ color: saga.accentColor }}
                        >
                          {best}/100
                        </span>
                      ) : (
                        <Lock className="w-3.5 h-3.5 text-slate-500" />
                      )}
                    </div>
                    <div className="text-xs font-black text-white truncate mt-0.5">
                      {saga.order}. {saga.shortTitle}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {saga.animeFocus}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Combat Card: Tactical Preview + Risk Pact + Boost Banners + Launch */}
          <div
            className="mt-2 rounded-xl border bg-[#07080B] p-3.5 space-y-3"
            style={{
              borderColor: isTorre ? 'rgba(230,33,41,0.45)' : `${selectedSaga.accentColor}44`,
            }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{selectedSaga.badgeIcon}</span>
                  <h3 className="text-sm sm:text-base font-black text-white truncate">
                    {selectedSaga.title}
                  </h3>
                </div>
                <p className="text-[11px] text-slate-400">{selectedSaga.subtitle}</p>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xs font-black tabular-nums text-teal-300">
                  {isTorre
                    ? `Mejor piso: ${selectedSagaEntry.bestWave}/100`
                    : `Mejor oleada: ${selectedSagaEntry.bestWave}/100`}
                </div>
                <div className="text-[10px] font-bold text-slate-400 tabular-nums">
                  Récord global: {isTorre ? 'Piso' : 'Sala'} {bestFloor}/100
                </div>
                {(sagaCarryover.carryoverKiPct > 0 || sagaCarryover.carryoverDmgBonusPct > 0) && (
                  <div className="text-[10px] font-bold text-amber-300 tabular-nums">
                    Conservación: +{sagaCarryover.carryoverKiPct}% Ki inicial
                    {sagaCarryover.carryoverDmgBonusPct > 0
                      ? ` · +${sagaCarryover.carryoverDmgBonusPct}% Poder`
                      : ''}
                    {isTorre && 'inheritedMastery' in sagaCarryover && sagaCarryover.inheritedMastery > 0
                      ? ` · Maestría +${sagaCarryover.inheritedMastery}`
                      : ''}
                  </div>
                )}
              </div>
            </div>

            {/* Vista Previa Táctica del Piso / Sala */}
            <div
              className="rounded-xl border p-2.5 flex flex-wrap items-center justify-between gap-2"
              style={{
                borderColor: `${previewBiome.accentColor}55`,
                background: `linear-gradient(125deg, ${previewBiome.floorBase}88, #06080D 78%)`,
              }}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-[10px] font-black uppercase tracking-wider text-slate-300">
                  Vista Previa Táctica · {isTorre ? `Piso ${previewFloorNum}` : `Sala ${previewFloorNum}`}
                </div>
                <div className="text-xs font-black text-white flex flex-wrap items-center gap-1.5">
                  <span style={{ color: previewBiome.accentColor }}>{previewBiome.name}</span>
                  <span className="text-slate-400 font-bold">· {previewBiome.modifierLabel}</span>
                </div>
                {previewAscent && (
                  <div className="text-[10.5px] font-bold" style={{ color: previewAscent.modifier.color }}>
                    Torre {previewAscent.towerRoman} · Modificador: {previewAscent.modifier.label} —{' '}
                    <span className="text-slate-300 font-normal">{previewAscent.modifier.shortRule}</span>
                  </div>
                )}
              </div>
              <div className="text-[10px] font-black px-2.5 py-1 rounded-lg bg-[#05070B]/90 border border-[#1E2534] text-slate-200 tabular-nums shrink-0">
                {isTorre
                  ? 'Max 5 enemigos · Mascotas élite · Jefes ×5/×10'
                  : 'Max 5 enemigos · Escala fase c/10 oleadas'}
              </div>
            </div>

            {!selectedSagaEntry.unlocked ? (
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  {isTorre ? (
                    <>
                      Torre bloqueada. Alcanza el <strong>Piso 20</strong> de{' '}
                      <strong>{getSagaById(selectedSaga.unlocksAfterSagaId).shortTitle}</strong> para desbloquearla.
                    </>
                  ) : (
                    <>
                      Saga bloqueada. Completa la <strong>Sala 100</strong> de{' '}
                      <strong>{getSagaById(selectedSaga.unlocksAfterSagaId).shortTitle}</strong> para desbloquearla.
                    </>
                  )}
                </span>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {RISK_PACT_OPTIONS.map((pact) => {
                    const isSel = selectedRiskPact === pact.id;
                    return (
                      <button
                        key={pact.id}
                        type="button"
                        onClick={() => setSelectedRiskPact(pact.id)}
                        className={`min-h-[52px] rounded-xl border px-3 py-2 text-left transition ${
                          isSel
                            ? 'bg-[#101625] text-white'
                            : 'bg-[#05070B] border-[#181D29] text-slate-300 hover:border-slate-600'
                        }`}
                        style={
                          isSel
                            ? {
                                borderColor: pact.color,
                                boxShadow: `0 0 14px ${pact.color}24`,
                              }
                            : undefined
                        }
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span
                            className="text-xs font-black truncate"
                            style={{ color: isSel ? pact.color : '#E2E8F0' }}
                          >
                            {pact.label}
                          </span>
                          <span className="text-[10px] font-black text-amber-300 shrink-0">
                            {pact.badge}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-snug mt-0.5">
                          {pact.desc}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {(dailyTrainingBonusLobby.active ||
                  lobbyCombatScaling.furyActive ||
                  (user.salasWorkoutBoost?.charges || 0) > 0) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dailyTrainingBonusLobby.active && (
                      <div className="sm:col-span-2 rounded-xl border border-emerald-400/55 bg-gradient-to-r from-[#081F1A] to-[#0A111A] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-emerald-300 flex items-center gap-1 truncate">
                            <Sparkles className="w-3.5 h-3.5 shrink-0" />
                            <span>{dailyTrainingBonusLobby.shortBadge}</span>
                          </div>
                          <div className="text-[10px] text-emerald-100/75 truncate">
                            {dailyTrainingBonusLobby.detailLabel}
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-400 text-slate-950 shrink-0">
                          Activo hoy
                        </span>
                      </div>
                    )}
                    {lobbyCombatScaling.furyActive && (
                      <div className="rounded-xl border border-rose-500/55 bg-gradient-to-r from-[#22090D] to-[#120A10] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-rose-300 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                            <span>Furia +{lobbyCombatScaling.furyAtkBonusPct}% ATK</span>
                          </div>
                          <div className="text-[10px] text-rose-100/75 truncate">
                            Activa en combate
                          </div>
                        </div>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/45 text-rose-200 tabular-nums shrink-0">
                          {formatFuryCountdown(lobbyCombatScaling.furyRemainingMs)}
                        </span>
                      </div>
                    )}
                    {(user.salasWorkoutBoost?.charges || 0) > 0 && (
                      <div className="rounded-xl border border-[#FACC15]/55 bg-[#161306] px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[11px] font-black text-[#FACC15] flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 shrink-0" />
                            <span>Impulso Entreno ×{user.salasWorkoutBoost?.charges}</span>
                          </div>
                          <div className="text-[10px] text-amber-100/75 truncate">
                            +25 HP, +12% daño, +1 Escudo
                          </div>
                        </div>
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-[#FACC15] text-slate-950 shrink-0">
                          Listo
                        </span>
                      </div>
                    )}
                  </div>
                )}

                {/* Clima Semanal (Torre), Ascenso Express (c/10 pisos), Pactos y Museo */}
                <div className="rounded-xl bg-[#070910] border border-[#1E2536] p-2.5 flex flex-col gap-2">
                  {isTorre && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#161C2A]">
                      <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase tracking-wider" style={{ color: weeklyTowerInfo.modifier.accentHex }}>
                          {weeklyTowerInfo.modifier.icon} Clima Semanal · {weeklyTowerInfo.modifier.name}
                        </div>
                        <p className="text-[10px] text-slate-300 leading-snug">
                          {weeklyTowerInfo.modifier.summary}
                        </p>
                      </div>
                      <span className="px-2 py-0.5 rounded-md bg-[#111624] border border-[#242D42] text-[10px] font-black text-amber-200 tabular-nums shrink-0">
                        Récord sem: Piso {weeklyTowerRecord.bestFloor}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setExtrasModalTab('pacts');
                        setExtrasModalOpen(true);
                      }}
                      className={`min-h-[32px] px-2.5 rounded-lg border text-[10.5px] font-black transition-colors ${
                        selectedBloodPacts.length > 0
                          ? 'bg-red-950/55 border-red-400/65 text-red-100'
                          : 'bg-[#0C101A] border-[#21293C] text-slate-300 hover:border-red-400/50'
                      }`}
                    >
                      🩸 Pactos de Sangre ({selectedBloodPacts.length}/2)
                      {activeBloodEffects.rewardBonusPct > 0
                        ? ` · +${activeBloodEffects.rewardBonusPct}%`
                        : ''}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExtrasModalTab('museum');
                        setExtrasModalOpen(true);
                      }}
                      className="min-h-[32px] px-2.5 rounded-lg border border-[#21293C] bg-[#0C101A] text-[10.5px] font-black text-amber-200 hover:border-amber-400/55 transition-colors"
                    >
                      🏛️ Museo de Builds ({museumEntries.length}/10)
                    </button>
                  </div>

                  {isTorre && expressFloorOptions.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-[#161C2A]">
                      <span className="text-[10px] font-bold text-cyan-200 mr-1">
                        Ascenso Express ({expressTicketsLeft} ticket{expressTicketsLeft === 1 ? '' : 's'} hoy):
                      </span>
                      {expressFloorOptions.slice(-4).map((floor) => (
                        <button
                          key={floor}
                          type="button"
                          disabled={expressTicketsLeft <= 0}
                          onClick={() => {
                            if (expressTicketsLeft <= 0) return;
                            consumeDailyExpressTicket(user.username);
                            setExpressRefreshKey((k) => k + 1);
                            startNewTowerRun(selectedSaga.id, floor);
                          }}
                          className={`px-2 py-1 rounded-md border text-[10px] font-black tabular-nums transition-colors ${
                            expressTicketsLeft > 0
                              ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-100 hover:bg-cyan-500/25'
                              : 'bg-[#090B12] border-[#1A202E] text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          P.{floor}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <SalasMuseumAndPactsModal
                  open={extrasModalOpen}
                  onClose={() => setExtrasModalOpen(false)}
                  initialTab={extrasModalTab}
                  isTorre={isTorre}
                  selectedPactIds={selectedBloodPacts}
                  onTogglePact={handleToggleBloodPact}
                  museumEntries={museumEntries}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => startNewTowerRun(selectedSaga.id, 1)}
                    className="af-crimson-btn sm:col-span-2 min-h-[48px] px-4 rounded-xl text-white font-black text-sm inline-flex items-center justify-center gap-2 transition active:scale-[0.98]"
                  >
                    <Swords className="w-4 h-4" />
                    <span className="truncate">
                      {isTorre
                        ? `INICIAR PISO 1 · ${selectedSaga.shortTitle}`
                        : `INICIAR SALA 1 · ${selectedSaga.shortTitle}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={!latestCheckpoint}
                    onClick={() =>
                      latestCheckpoint && startNewTowerRun(selectedSaga.id, latestCheckpoint)
                    }
                    className={`min-h-[48px] px-3 rounded-xl border font-black text-xs inline-flex items-center justify-center gap-1.5 transition ${
                      latestCheckpoint
                        ? isTorre
                          ? 'bg-[#190B0E] border-[#E62129]/60 text-rose-200 hover:bg-[#260E14] active:scale-[0.98]'
                          : 'bg-[#0E1726] border-[#2DD4BF]/60 text-teal-200 hover:bg-[#15243A] active:scale-[0.98]'
                        : 'bg-[#050609] border-[#161922] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {latestCheckpoint ? (
                      <>
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>
                          {isTorre
                            ? `Checkpoint Piso ${latestCheckpoint}`
                            : `Checkpoint Sala ${latestCheckpoint}`}
                        </span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>{isTorre ? 'Checkpoint P.11+' : 'Checkpoint S.26+'}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Compact Reto Diario (Seed Fija) + 3 Presets Guardados */}
                <div className="pt-1.5 border-t border-[#151A25] grid grid-cols-1 lg:grid-cols-12 gap-2">
                  <button
                    type="button"
                    onClick={handleStartDailySeedRun}
                    className="lg:col-span-5 min-h-[44px] rounded-xl border border-cyan-400/50 bg-[#08131E] hover:bg-[#0D1E2E] px-3 py-1.5 text-left flex items-center justify-between gap-2 transition active:scale-[0.98]"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-cyan-200 truncate">
                        📅 Reto Diario · {dailySeedInfo.title}
                      </div>
                      <div className="text-[9.5px] text-slate-300 truncate">
                        {dailySeedInfo.sagaTitle} · {dailySeedInfo.ruleSummary}
                      </div>
                    </div>
                    <span className="shrink-0 px-2 py-0.5 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-[10px] font-black text-cyan-100 tabular-nums">
                      Hoy {collectionMeta.dailyRecord.todayBestWave}/{dailySeedInfo.goalWave}
                    </span>
                  </button>

                  <div className="lg:col-span-7 flex flex-col gap-1">
                    <div className="grid grid-cols-3 gap-1.5">
                      {PRESET_SLOT_META.map((slotMeta) => {
                        const saved = collectionMeta.presets?.[slotMeta.key];
                        const charLabel = saved
                          ? CHARACTERS.find((c) => c.id === saved.charId)?.name || saved.charId
                          : 'Vacío';
                        return (
                          <div
                            key={slotMeta.key}
                            className="rounded-xl border border-[#1B2230] bg-[#06090F] px-2 py-1.5 flex items-center justify-between gap-1 min-w-0"
                          >
                            <button
                              type="button"
                              disabled={!saved}
                              onClick={() => saved && handleApplyPresetSlot(saved)}
                              className="min-w-0 flex-1 text-left disabled:opacity-55"
                              title={saved ? `Aplicar preset ${slotMeta.defaultLabel}` : 'Guarda tu build actual aquí'}
                            >
                              <div
                                className="text-[10.5px] font-black truncate"
                                style={{ color: slotMeta.accent }}
                              >
                                {slotMeta.icon} {slotMeta.defaultLabel}
                              </div>
                              <div className="text-[9px] text-slate-400 truncate">
                                {saved ? `${charLabel} · ${SKILL_SLOT_LABELS[saved.skillSlot]}` : 'Sin guardar'}
                              </div>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSavePresetSlot(slotMeta.key)}
                              className="shrink-0 px-1.5 py-1 rounded-lg bg-[#101827] hover:bg-[#19253C] border border-[#273248] text-[9.5px] font-black text-slate-200"
                              title={`Guardar build actual en ${slotMeta.defaultLabel}`}
                            >
                              💾
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    {presetNotice && (
                      <div className="text-[10px] font-bold text-teal-300 text-right">
                        {presetNotice}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Clean Aligned 6-Control Loadout & Extras Grid */}
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'technique' ? 'none' : 'technique'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'technique'
                  ? isTorre
                    ? 'bg-[#180B0E] border-[#E62129] text-white'
                    : 'bg-[#0C1919] border-[#2DD4BF] text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
              <span className="truncate">Técnica: {SKILL_SLOT_LABELS[selectedSkillSlot]}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLobbyDrawer((d) => (d === 'pets' ? 'none' : 'pets'));
                if ((user.newContentIndicators?.pets?.length || 0) > 0) {
                  onAcknowledgeNewContent?.('pets');
                }
              }}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'pets'
                  ? 'bg-[#1A1408] border-[#FACC15] text-amber-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">
                Mascota{equippedPet ? `: ${equippedPet.name}` : ` (${ownedPetIds.length})`}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setLobbyDrawer((d) => (d === 'accessories' ? 'none' : 'accessories'));
                if ((user.newContentIndicators?.accessories?.length || 0) > 0) {
                  onAcknowledgeNewContent?.('accessories');
                }
              }}
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'accessories'
                  ? 'bg-[#0C1919] border-[#2DD4BF] text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-teal-400/50'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
              <span className="truncate">Equipo ({equippedAccessories.length}/9)</span>
              {(user.newContentIndicators?.accessories?.length || 0) > 0 && (
                <span className="px-1 rounded bg-emerald-500/20 text-[9px] text-emerald-300 shrink-0">
                  Nuevo
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'checkpoints' ? 'none' : 'checkpoints'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'checkpoints'
                  ? isTorre
                    ? 'bg-[#180B0E] border-[#E62129] text-white'
                    : 'bg-[#0C1919] border-teal-400 text-teal-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-slate-600'
              }`}
            >
              <Compass className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span className="truncate">
                Checkpoints ({unlockedCheckpoints.length}/{activeCheckpointsList.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setCodexTab('synergies');
                setCodexOpen(true);
              }}
              className="min-h-[40px] px-2.5 rounded-xl border border-[#1B1E26] bg-[#07080B] hover:border-[#FACC15]/50 text-xs font-black text-slate-300 inline-flex items-center justify-center gap-1.5 transition truncate"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
              <span className="truncate">
                Boosts y Sinergias ({(user.discoveredRoomUpgrades || []).length}/
                {RUN_UPGRADES_CATALOG.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                setLobbyDrawer((d) => (d === 'missions' ? 'none' : 'missions'))
              }
              className={`min-h-[40px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition truncate ${
                lobbyDrawer === 'missions'
                  ? 'bg-emerald-950/35 border-emerald-400 text-emerald-200'
                  : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-emerald-400/50'
              }`}
            >
              <Target className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="truncate">Misiones ({completedDailyCount}/3)</span>
            </button>
          </div>
        </section>

        {lobbyDrawer === 'technique' && (
          <section className="rounded-2xl border border-[#2DD4BF]/35 bg-[#0A0B0F] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black text-white">
                Técnica de Auto-Ataque ({activeStage.stageName})
              </span>
              <span
                className="text-[11px] font-bold"
                style={{ color: playerProjVisual.color }}
              >
                {playerProjVisual.skillName}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(['physical', 'special', 'ultimate'] as RoomSkillSlot[]).map((slot) => {
                const skill = warriorMoveset[slot];
                const isSelected = selectedSkillSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleChangeSkillSlot(slot)}
                    className={`min-h-[48px] text-left rounded-xl border px-3 py-2 transition ${
                      isSelected
                        ? 'bg-[#101827] border-[#2DD4BF] text-white'
                        : 'bg-[#07080B] border-[#1B1E26] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      {SKILL_SLOT_LABELS[slot]}
                    </div>
                    <div className="text-xs font-black leading-tight mt-0.5">
                      {skill.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {lobbyDrawer === 'checkpoints' && (
          <section className="rounded-2xl border border-[#2DD4BF]/35 bg-[#0A0B0F] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1">
              <span className="text-xs font-black text-white">
                {isTorre
                  ? `Checkpoints de Torre · ${selectedSaga.shortTitle} (Pisos 11–91)`
                  : `Checkpoints post-jefe de ${selectedSaga.shortTitle} (26 / 51 / 76)`}
              </span>
              <span className="text-[10.5px] text-slate-400">
                {isTorre
                  ? 'Tras cada Jefe de Torre (×10) · Entras con fase y 1 de 3 boosts'
                  : 'Tras Jefe 25/50/75 · Eliges 1 de 3 boosts y cofres cada 25 salas'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {activeCheckpointsList.map((cp) => {
                const unlockedCp = selectedSagaEntry.checkpoints.includes(cp);
                return (
                  <button
                    key={cp}
                    type="button"
                    disabled={!unlockedCp}
                    onClick={() => startNewTowerRun(selectedSaga.id, cp)}
                    className={`min-h-[46px] rounded-xl border px-2.5 py-2 text-xs font-black flex flex-col items-center justify-center transition ${
                      unlockedCp
                        ? 'bg-[#0E1726] border-[#2DD4BF]/55 text-teal-200 hover:bg-[#15243A] active:scale-95'
                        : 'bg-[#050609] border-[#161922] text-slate-600 cursor-not-allowed'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      {!unlockedCp && <Lock className="w-3 h-3" />}
                      {isTorre ? `Piso ${cp}` : `Sala ${cp}`}
                    </span>
                    <span className="text-[9.5px] font-semibold opacity-75">
                      {unlockedCp ? 'Entrar ahora' : 'Bloqueado'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {lobbyDrawer === 'missions' && (
          <section className="rounded-2xl border border-emerald-400/35 bg-[#0A0B0F] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-black text-white flex items-center gap-1.5">
                <Target className="w-4 h-4 text-emerald-300" />
                Misiones Diarias ({completedDailyCount}/3)
              </span>
              <span className="text-[10.5px] text-slate-400">
                Se reinician automáticamente cada día
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {dailyMissionsSnapshot.missions.map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl border p-2.5 space-y-1.5 ${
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
                    <div className="h-1.5 rounded-full bg-[#151822] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: m.completed ? '#34D399' : '#2DD4BF',
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                      <span>
                        {SECONDARY_CURRENCY_ICON} +{m.rewardSecondary} · 🪙 +{m.rewardCoins} · +{m.rewardXp} XP
                      </span>
                      <span className={m.completed ? 'text-emerald-300 font-bold' : 'text-slate-500'}>
                        {m.completed ? '✓ Listo' : 'Activa'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Boosts & Synergies Collection Modal */}
        {codexOpen && (
          <div className="fixed inset-0 z-[130] bg-[#030406]/88 flex items-center justify-center p-3 sm:p-4">
            <div className="w-full max-w-2xl max-h-[88dvh] rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0B0F] flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#1B1E26]">
                <div>
                  <h3 className="text-sm sm:text-base font-black text-white flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#FACC15]" />
                    Colección de Boosts y Sinergias
                  </h3>
                  <p className="text-[11px] text-slate-400 tabular-nums">
                    Descubiertos en Salas: {(user.discoveredRoomUpgrades || []).length}/
                    {RUN_UPGRADES_CATALOG.length} boosts ·{' '}
                    {(user.discoveredRoomSynergies || []).length}/
                    {BOOST_SYNERGIES.length} sinergias
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCodexOpen(false)}
                  aria-label="Cerrar colección"
                  className="min-h-[38px] min-w-[38px] rounded-xl border border-[#1B1E26] bg-[#07080B] text-slate-300 hover:text-white flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="px-4 pt-3 pb-2 flex flex-wrap items-center gap-2 border-b border-[#151822]">
                <button
                  type="button"
                  onClick={() => setCodexTab('synergies')}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-black transition ${
                    codexTab === 'synergies'
                      ? 'bg-[#FACC15] text-slate-950 border-[#FACC15]'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300'
                  }`}
                >
                  🔗 Sinergias ({(user.discoveredRoomSynergies || []).length}/
                  {BOOST_SYNERGIES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setCodexTab('boosts')}
                  className={`min-h-[36px] px-3 rounded-xl border text-xs font-black transition ${
                    codexTab === 'boosts'
                      ? 'bg-[#2DD4BF] text-slate-950 border-[#2DD4BF]'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300'
                  }`}
                >
                  ⚡ Boosts ({(user.discoveredRoomUpgrades || []).length}/
                  {RUN_UPGRADES_CATALOG.length})
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-3">
                {codexTab === 'synergies' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BOOST_SYNERGIES.map((syn) => {
                      const discoveredSyns = new Set(user.discoveredRoomSynergies || []);
                      const discoveredUps = new Set(user.discoveredRoomUpgrades || []);
                      const isDiscovered = discoveredSyns.has(syn.id);
                      return (
                        <div
                          key={syn.id}
                          className={`rounded-xl border p-3 space-y-2 ${
                            isDiscovered
                              ? 'bg-[#0D1320] border-amber-400/50'
                              : 'bg-[#06080C] border-[#1B1E26] opacity-85'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-black inline-flex items-center gap-1.5"
                              style={{ color: isDiscovered ? syn.accent : '#94A3B8' }}
                            >
                              <span>{syn.icon}</span>
                              <span>{syn.title}</span>
                            </span>
                            <span
                              className={`text-[10px] font-black px-1.5 py-0.5 rounded border ${
                                isDiscovered
                                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                                  : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400'
                              }`}
                            >
                              {isDiscovered ? '✓ Descubierta' : 'Por descubrir'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {isDiscovered
                              ? syn.desc
                              : 'Combina un boost de cada grupo requerido en la misma run.'}
                          </p>
                          <div className="space-y-1 pt-1 border-t border-[#171C28]">
                            {syn.requiredGroups.map((grp, gIdx) => (
                              <div key={gIdx} className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1">
                                <span className="font-bold text-slate-500">
                                  Grupo {gIdx + 1}:
                                </span>
                                {grp.map((upId, uIdx) => {
                                  const upDef = RUN_UPGRADES_CATALOG.find((u) => u.id === upId);
                                  const hasUp = discoveredUps.has(upId);
                                  return (
                                    <span
                                      key={upId}
                                      className={hasUp ? 'text-teal-300 font-bold' : 'text-slate-500'}
                                    >
                                      {hasUp && upDef ? `${upDef.icon} ${upDef.title}` : '???'}
                                      {uIdx < grp.length - 1 ? ' / ' : ''}
                                    </span>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'Todos' },
                          { id: 'ataque', label: UPGRADE_CATEGORY_LABELS.ataque },
                          { id: 'movilidad', label: UPGRADE_CATEGORY_LABELS.movilidad },
                          { id: 'defensa', label: UPGRADE_CATEGORY_LABELS.defensa },
                          { id: 'elemental', label: UPGRADE_CATEGORY_LABELS.elemental },
                          { id: 'mascota', label: UPGRADE_CATEGORY_LABELS.mascota },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setCodexCatFilter(cat.id)}
                          className={`min-h-[32px] px-2.5 rounded-lg border text-[11px] font-bold transition ${
                            codexCatFilter === cat.id
                              ? 'bg-teal-400/20 border-teal-400 text-teal-200'
                              : 'bg-[#07080B] border-[#1B1E26] text-slate-400'
                          }`}
                        >
                          {cat.label}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {RUN_UPGRADES_CATALOG.filter(
                        (u) => codexCatFilter === 'all' || u.category === codexCatFilter
                      ).map((u) => {
                        const isDiscovered = (user.discoveredRoomUpgrades || []).includes(u.id);
                        return (
                          <div
                            key={u.id}
                            className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                              isDiscovered
                                ? 'bg-[#0B101B]'
                                : 'bg-[#06070B] border-[#161922] opacity-75'
                            }`}
                            style={
                              isDiscovered ? { borderColor: `${u.accent}55` } : undefined
                            }
                          >
                            <span className="text-lg shrink-0">
                              {isDiscovered ? u.icon : '🔒'}
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2 text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                                <span>
                                  {UPGRADE_CATEGORY_LABELS[u.category]} ·{' '}
                                  {UPGRADE_RARITY_LABELS[u.rarity]}
                                </span>
                                <span
                                  className={
                                    isDiscovered ? 'text-emerald-300' : 'text-slate-500'
                                  }
                                >
                                  {isDiscovered ? 'Descubierto' : 'Bloqueado'}
                                </span>
                              </div>
                              <div
                                className="text-xs font-black truncate mt-0.5"
                                style={{ color: isDiscovered ? u.accent : '#64748B' }}
                              >
                                {isDiscovered ? u.title : '??? · Boost por descubrir'}
                              </div>
                              <div className="text-[11px] text-slate-400 leading-snug mt-0.5">
                                {isDiscovered
                                  ? u.desc
                                  : 'Elígelo al superar salas para registrarlo en tu colección.'}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mini Pets Shop & Equip Panel */}
        {lobbyDrawer === 'pets' && (
          <section className="rounded-2xl border border-amber-400/35 bg-[#0A0B0F] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  Mascotas Chibi 3D ({ownedPetIds.length}/{MINI_PETS_CATALOG.length})
                </h3>
                <p className="text-xs text-slate-400">
                  100 compañeros Pokémon, Digimon y Bakugan con rol táctico, favoritas y rango de vínculo.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {onOpenPetPack && (
                  <button
                    type="button"
                    onClick={() => setPetShowPacks((v) => !v)}
                    className={`min-h-[38px] px-3 rounded-xl border text-xs font-black inline-flex items-center gap-1.5 transition ${
                      petShowPacks
                        ? 'bg-[#E62129] border-[#E62129] text-white'
                        : 'bg-[#120A0E] border-[#E62129]/60 text-[#FCA5A5] hover:bg-[#E62129]/20'
                    }`}
                  >
                    <PackageOpen className="w-3.5 h-3.5" />
                    {petShowPacks ? 'Ocultar Sobres' : 'Abrir Sobres'}
                  </button>
                )}
                {equippedPet && onEquipPet && (
                  <button
                    type="button"
                    onClick={() => onEquipPet(null)}
                    className="min-h-[38px] px-3 rounded-xl border border-[#1B1E26] bg-[#07080B] text-xs font-bold text-slate-300"
                  >
                    Guardar Mascota
                  </button>
                )}
              </div>
            </div>

            {petShowPacks && onOpenPetPack && (
              <div className="rounded-2xl border border-[#E62129]/35 bg-[#06080D] p-3">
                <PetPackOpenerSection
                  user={user}
                  onEquipPet={onEquipPet}
                  onToggleFavoritePet={onToggleFavoritePet}
                  onOpenPetPack={onOpenPetPack}
                  showCollectionGrid={false}
                  title="Sobres de Mascotas Chibi 3D"
                  subtitle="Consigue las 50 nuevas mascotas en Despertar Chibi, Torre Élite o PvP Élite."
                />
              </div>
            )}

            {/* Franchise + Quick Favorites / Wave 2 Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(['Todas', 'Pokémon', 'Digimon', 'Bakugan'] as const).map((tab) => {
                  const activeTab = petFranchiseFilter === tab;
                  const count =
                    tab === 'Todas'
                      ? MINI_PETS_CATALOG.length
                      : MINI_PETS_CATALOG.filter((p) => p.franchise === tab).length;
                  return (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setPetFranchiseFilter(tab)}
                      className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black transition ${
                        activeTab
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/50'
                      }`}
                    >
                      {tab} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setPetFavOnly((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black inline-flex items-center gap-1 transition ${
                    petFavOnly
                      ? 'bg-amber-400/20 border-amber-400 text-amber-300'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-amber-400/40'
                  }`}
                >
                  <Star
                    className="w-3.5 h-3.5"
                    fill={petFavOnly ? 'currentColor' : 'none'}
                  />
                  <span>Favoritas ({favoritePetIds.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPetNewOnly((v) => !v)}
                  className={`min-h-[34px] px-2.5 rounded-xl border text-xs font-black transition ${
                    petNewOnly
                      ? 'bg-[#E62129] border-[#E62129] text-white'
                      : 'bg-[#07080B] border-[#1B1E26] text-slate-300 hover:border-[#E62129]/50'
                  }`}
                >
                  50 Nuevas
                </button>
              </div>
            </div>

            {/* Quick Role Filters */}
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'Todas', label: 'Todos los roles', color: '#CBD5E1' },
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
                const active = petRoleFilter === rf.id;
                return (
                  <button
                    key={rf.id}
                    type="button"
                    onClick={() => setPetRoleFilter(rf.id)}
                    className="min-h-[32px] px-2.5 rounded-xl border text-[11px] font-black transition"
                    style={{
                      borderColor: active ? rf.color : '#1B1E26',
                      backgroundColor: active ? `${rf.color}22` : '#07080B',
                      color: active ? rf.color : '#94A3B8',
                    }}
                  >
                    {rf.label}
                  </button>
                );
              })}
            </div>

            {(() => {
              const filteredLobbyPets = MINI_PETS_CATALOG.filter((pet) => {
                if (
                  petFranchiseFilter !== 'Todas' &&
                  pet.franchise !== petFranchiseFilter
                ) {
                  return false;
                }
                if (
                  petRoleFilter !== 'Todas' &&
                  getPetTacticalRole(pet) !== petRoleFilter
                ) {
                  return false;
                }
                if (petFavOnly && !favoritePetSet.has(pet.id)) {
                  return false;
                }
                if (petNewOnly && !PET_WAVE_2_IDS.has(pet.id)) {
                  return false;
                }
                return true;
              }).sort((a, b) => {
                const aFav = favoritePetSet.has(a.id) ? 1 : 0;
                const bFav = favoritePetSet.has(b.id) ? 1 : 0;
                if (aFav !== bFav) return bFav - aFav;
                const aOwn = ownedPetIds.includes(a.id) ? 1 : 0;
                const bOwn = ownedPetIds.includes(b.id) ? 1 : 0;
                if (aOwn !== bOwn) return bOwn - aOwn;
                return 0;
              });

              if (filteredLobbyPets.length === 0) {
                return (
                  <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-4 text-center text-xs text-slate-400">
                    No hay mascotas que coincidan con los filtros activos.
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
                  {filteredLobbyPets.map((pet) => {
                    const owned = ownedPetIds.includes(pet.id);
                    const isFav = favoritePetSet.has(pet.id);
                    const isEq = equippedPet?.id === pet.id;
                    const canCoins = primaryCoinsBalance >= pet.priceCoins;
                    const canSec = secondaryBalance >= pet.priceSecondary;
                    const rarityMeta = PET_RARITY_LABELS[pet.rarity];
                    const tRole = getPetTacticalRole(pet);
                    const tMeta = PET_TACTICAL_ROLE_META[tRole];
                    const dupCount = getPetDuplicateCount(user, pet.id);
                    const mastery = getPetMasteryBonus(dupCount);
                    const isWave2 = PET_WAVE_2_IDS.has(pet.id);

                    return (
                      <div
                        key={pet.id}
                        className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                          isEq
                            ? 'bg-[#121926] border-amber-400'
                            : 'bg-[#07080B] border-[#1B1E26]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className="w-16 h-16 rounded-xl border bg-[radial-gradient(circle_at_50%_40%,#141B29_0%,#04060A_85%)] flex items-center justify-center shrink-0 p-1"
                            style={{
                              borderColor: `${pet.accentColor}66`,
                              boxShadow: `inset 0 0 14px ${pet.accentColor}26`,
                            }}
                          >
                            <PetAvatar
                              pet={pet}
                              size="md"
                              className="w-full h-full"
                              force3DOnly
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <div className="text-[10px] font-black uppercase tracking-wider flex flex-wrap items-center gap-1">
                                <span style={{ color: pet.accentColor }}>
                                  {pet.franchise}
                                </span>
                                <span className="text-slate-600">·</span>
                                <span style={{ color: rarityMeta.color }}>
                                  {rarityMeta.label}
                                </span>
                              </div>
                              {owned && onToggleFavoritePet && (
                                <button
                                  type="button"
                                  onClick={() => onToggleFavoritePet(pet.id)}
                                  className={`p-1 rounded-lg transition ${
                                    isFav
                                      ? 'text-amber-300 bg-amber-400/15'
                                      : 'text-slate-500 hover:text-amber-200'
                                  }`}
                                  title={isFav ? 'Quitar favorita' : 'Marcar favorita'}
                                >
                                  <Star
                                    className="w-3.5 h-3.5"
                                    fill={isFav ? 'currentColor' : 'none'}
                                  />
                                </button>
                              )}
                            </div>
                            <div className="text-sm font-black text-white truncate">
                              {pet.name}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] mt-0.5">
                              <span
                                className="font-black uppercase"
                                style={{ color: tMeta.color }}
                              >
                                {tMeta.label}
                              </span>
                              <span className="text-slate-600">·</span>
                              <span className="text-slate-400">
                                {PET_ROLE_LABELS[pet.role]}
                              </span>
                              {isWave2 && (
                                <span className="px-1 rounded bg-[#E62129]/20 text-[#FCA5A5] text-[9px] font-black">
                                  NUEVA
                                </span>
                              )}
                              {owned && dupCount > 0 && (
                                <span className="text-amber-300 font-black">
                                  Nv.{mastery.level} (+{mastery.powerBonusPct}%)
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-bold text-teal-300 mt-0.5 truncate">
                              {pet.abilityLabel}
                            </div>
                          </div>
                        </div>

                        <p className="text-[11px] text-slate-400 leading-snug">
                          {pet.description}
                        </p>

                        {owned ? (
                          <button
                            type="button"
                            onClick={() => onEquipPet?.(pet.id)}
                            className={`min-h-[40px] w-full rounded-xl text-xs font-black transition ${
                              isEq
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-[#111827] border border-teal-400/50 text-teal-200 hover:bg-teal-500/15'
                            }`}
                          >
                            {isEq ? '✓ Equipada en Combate' : 'Equipar Mascota'}
                          </button>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={!canCoins || !onBuyPet}
                              onClick={() => onBuyPet?.(pet.id, 'coins')}
                              className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-black inline-flex items-center justify-center gap-1 tabular-nums transition ${
                                canCoins
                                  ? 'bg-amber-400/15 border-amber-400/60 text-amber-200 hover:bg-amber-400/25'
                                  : 'bg-[#050609] border-[#171A23] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <Coins className="w-3.5 h-3.5" />
                              {pet.priceCoins.toLocaleString('es-ES')}
                            </button>
                            <button
                              type="button"
                              disabled={!canSec || !onBuyPet}
                              onClick={() => onBuyPet?.(pet.id, 'secondary')}
                              className={`min-h-[40px] px-2 rounded-xl border text-[11px] font-black inline-flex items-center justify-center gap-1 tabular-nums transition ${
                                canSec
                                  ? 'bg-teal-400/15 border-teal-400/60 text-teal-200 hover:bg-teal-400/25'
                                  : 'bg-[#050609] border-[#171A23] text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <span>{SECONDARY_CURRENCY_ICON}</span>
                              {pet.priceSecondary.toLocaleString('es-ES')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </section>
        )}

        {lobbyDrawer === 'accessories' && (
          <AccessoryShopPanel
            user={user}
            onBuyAccessory={onBuyAccessory}
            onEquipAccessory={onEquipAccessory}
            onEquipBestAccessories={onEquipBestAccessories}
            onOpenAccessorySupplyBox={onOpenAccessorySupplyBox}
            compact
          />
        )}

        {sealsModalOpen && (
          <div className="fixed inset-0 z-50 bg-[#030406]/90 flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-lg max-h-[88vh] overflow-y-auto rounded-2xl border border-amber-400/55 bg-[#0A0B10] p-4 space-y-3 shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                    🏆 Colección de Sellos de Combate
                  </div>
                  <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                    Desbloqueados: {collectionMeta.unlockedSeals.length}/{RUN_SEALS_CATALOG.length} · Racha casi perfecto: {collectionMeta.almostPerfectBest} · Dorados: {collectionMeta.goldenChestsCaught} · Retos Diarios: {collectionMeta.dailyRecord.dailyCompletions}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSealsModalOpen(false)}
                  className="px-3 py-1.5 rounded-xl border border-[#242B3A] bg-[#07080D] text-xs font-black text-slate-200 hover:border-amber-400/50"
                >
                  Cerrar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {RUN_SEALS_CATALOG.map((seal) => {
                  const unlocked = collectionMeta.unlockedSeals.includes(seal.id);
                  return (
                    <div
                      key={seal.id}
                      className={`rounded-xl border p-2.5 flex items-start gap-2.5 ${
                        unlocked
                          ? 'bg-[#0E131D] border-amber-400/50'
                          : 'bg-[#06080C] border-[#171C28] opacity-65'
                      }`}
                    >
                      <span className="text-xl shrink-0">{seal.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className="text-xs font-black truncate"
                            style={{ color: unlocked ? seal.accent : '#94A3B8' }}
                          >
                            {seal.title}
                          </span>
                          <span
                            className={`text-[9.5px] font-black px-1.5 py-0.5 rounded shrink-0 ${
                              unlocked
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-[#121622] text-slate-400'
                            }`}
                          >
                            {unlocked ? '✓ Sello' : seal.milestoneHint}
                          </span>
                        </div>
                        <p className="text-[10.5px] text-slate-300 leading-snug mt-0.5">
                          {seal.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= ACTIVE PLAY / PAUSED / UPGRADE / RESPITE / SAGA_VICTORY / GAME_OVER (TRUE FULLSCREEN) =================
  const fullscreenContent = (
    <div
      ref={fullscreenRootRef}
      className="fixed inset-0 z-[120] h-[100dvh] w-full bg-[#04060A] overflow-hidden select-none"
    >
      {/* Persistent Fullscreen Three.js 3D Chibi Arena (No teardown between waves) */}
      <ChibiArenaStage
        arenaW={ARENA_W}
        arenaH={ARENA_H}
        wallPad={WALL_PAD}
        wallTop={WALL_TOP}
        theme={activeTier}
        mode={isTorre ? 'torre' : 'salas'}
        roomNumber={hudState.room}
        obstacles={activeWaveMeta.obstacles}
        portalOpen={activeWaveMeta.portalOpen}
        waveKey={activeWaveMeta.waveKey}
        isBossRoom={isTorre ? hudState.room % 5 === 0 : isTowerBossWave(hudState.room)}
        milestoneFlashKey={milestoneFlashKey}
        finisherFlashKey={finisherFlashKey}
        finisherIsBoss={finisherOverlay.isBoss}
        playerMeta={activePlayerSnapshot}
        enemies={activeWaveMeta.enemies}
        equippedPet={equippedPet}
        weather={hudState.weatherKind}
        domRegistryRef={domRegistryRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      />

      {/* Smooth Compositor Room Transition Veil */}
      {activeWaveMeta.waveKey > 0 && screen === 'PLAYING' && (
        <div
          key={`veil_${activeWaveMeta.waveKey}`}
          className="salas-room-veil pointer-events-none fixed inset-0 z-[15]"
          style={{
            background: `radial-gradient(circle at 50% 42%, ${activeTier.accentColor}22 0%, #030408 82%)`,
          }}
        />
      )}

      <RoomTowerCombatHud
        screen={screen}
        isTorre={isTorre}
        hudState={hudState}
        activeBiomeName={activeTier.name}
        activeAccentColor={activeTier.accentColor}
        sagaShortTitle={activeSagaObj.shortTitle}
        soundEnabled={soundEnabled}
        isNativeFullscreen={isNativeFullscreen}
        equippedPet={equippedPet}
        finisherOverlay={finisherOverlay}
        clashOverlay={clashOverlay}
        onToggleSound={onToggleSound}
        onToggleFullscreen={toggleImmersiveFullscreen}
        onOpenPause={(subView) => {
          clearInputs();
          setPauseSubView(subView);
          setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
          setScreen('PAUSED');
        }}
        onResumePlay={() => {
          setPauseSubView('menu');
          setScreen('PLAYING');
        }}
        onTriggerEvolution={() => triggerLiveTransformation()}
        onTriggerAwakening={handleTriggerAwakening}
        onRoomClearedTransition={handleRoomClearedTransition}
        onKiChargeStart={handleKiChargeStart}
        onKiChargeEnd={handleKiChargeEnd}
        onBasicPointerDown={handleBasicPointerDown}
        onBasicPointerEnd={handleBasicPointerEnd}
        onSpecialClick={fireSpecialKiBlast}
        onUltimateClick={triggerUltimate}
        onOrbClick={triggerOrbActive}
        onDashClick={triggerPlayerDash}
        onJustDodgeClick={triggerPlayerJustDodge}
        onClashTap={handleClashTap}
      />

      {/* PAUSED / ACTIVE SYNERGIES OVERLAY */}
      {screen === 'PAUSED' && !exitChestSummary && !bodegaExitChest && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4">
          <div className="salas-modal-enter w-full max-w-sm max-h-[88vh] overflow-y-auto rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0D14] p-5 text-center space-y-3.5 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-black text-[#2DD4BF] uppercase tracking-wider text-left">
                {pauseSubView === 'synergies'
                  ? '✨ Sinergias de esta Run'
                  : 'Combate en Pausa'}
              </div>
              <div className="inline-flex rounded-lg border border-[#1B2130] bg-[#06080D] p-0.5 text-[10px] font-extrabold">
                <button
                  type="button"
                  onClick={() => setPauseSubView('menu')}
                  className={`px-2 py-1 rounded-md transition ${
                    pauseSubView === 'menu'
                      ? 'bg-[#1E293B] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Pausa
                </button>
                <button
                  type="button"
                  onClick={() => setPauseSubView('synergies')}
                  className={`px-2 py-1 rounded-md transition ${
                    pauseSubView === 'synergies'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Sinergias ({getActiveBoostSynergies(playerRef.current.upgradeCounts).length})
                </button>
              </div>
            </div>

            {pauseSubView === 'synergies' ? (
              <div className="space-y-2.5 text-left">
                {(() => {
                  const counts = playerRef.current.upgradeCounts;
                  const activeSyns = getActiveBoostSynergies(counts);
                  const nearSyns = BOOST_SYNERGIES.filter((syn) => {
                    if (activeSyns.some((a) => a.id === syn.id)) return false;
                    const readyGroups = syn.requiredGroups.filter((grp) =>
                      grp.some((id) => (counts[id] || 0) > 0)
                    ).length;
                    return readyGroups > 0;
                  });
                  return (
                    <>
                      {activeSyns.length > 0 ? (
                        <div className="space-y-2">
                          <div className="text-[11px] font-extrabold text-amber-300">
                            Activas ahora ({activeSyns.length}):
                          </div>
                          {activeSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-xl border bg-[#06080D] p-2.5"
                              style={{ borderColor: `${syn.accent}55` }}
                            >
                              <div
                                className="text-xs font-black flex items-center gap-1.5"
                                style={{ color: syn.accent }}
                              >
                                <span>{syn.icon}</span>
                                <span>{syn.title}</span>
                                <span className="ml-auto text-[10px] text-emerald-300 font-extrabold">
                                  ✓ Activa
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-200 leading-snug mt-1">
                                {syn.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-[#1B2130] bg-[#06080D] p-3 text-xs text-slate-300">
                          Aún no activaste ninguna sinergia en esta run. Combina boosts complementarios al subir de sala.
                        </div>
                      )}
                      {nearSyns.length > 0 && (
                        <div className="space-y-1.5 pt-1 border-t border-[#1B2130]">
                          <div className="text-[10.5px] font-bold text-slate-400">
                            A 1 grupo de activarse:
                          </div>
                          {nearSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-lg border border-[#1B2130] bg-[#06080D] px-2.5 py-2"
                            >
                              <div className="text-[11px] font-extrabold text-slate-200 flex items-center gap-1.5">
                                <span>{syn.icon}</span>
                                <span>{syn.title}</span>
                              </div>
                              <p className="text-[10.5px] text-slate-400 mt-0.5 leading-snug">
                                {syn.desc}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            ) : (
              <>
                <p className="text-xs text-slate-300">
                  {hudState.pauseReason === 'blur'
                    ? 'Se pausó automáticamente al cambiar de ventana o pestaña.'
                    : isTorre
                    ? `${activeSagaObj.shortTitle} · Torre ${getTowerAscentFloorInfo(hudState.room).towerRoman} · Piso ${hudState.room}/100`
                    : `${activeSagaObj.shortTitle} · Sala ${hudState.room}/100`}
                </p>
                <div className="rounded-xl border border-[#1B2130] bg-[#06080D] px-3 py-2 text-[11px] text-slate-400 space-y-1.5 tabular-nums">
                  <div className="flex items-center justify-between">
                    <span>
                      {warrior.name} ({activeStage.stageName}
                      {isTorre && hudState.evolutionMastery > 0
                        ? ` · Maestría ${hudState.evolutionMastery}`
                        : ''}
                      )
                    </span>
                    <strong className="text-emerald-300">
                      {hudState.hp}/{hudState.maxHp} HP
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">
                      {isTorre ? 'Regla del piso:' : 'Modificador cada 5 salas:'}
                    </span>
                    <strong
                      style={{
                        color: isTorre
                          ? getTowerAscentFloorInfo(hudState.room).modifier.color
                          : getWaveBracketModifier(hudState.room).color,
                      }}
                    >
                      {isTorre
                        ? getTowerAscentFloorInfo(hudState.room).modifier.label
                        : getWaveBracketModifier(hudState.room).label}
                    </strong>
                  </div>
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-500">Pacto activo:</span>
                    <strong
                      style={{
                        color:
                          RISK_PACT_MAP[roomStateRef.current.riskPact]?.color || '#2DD4BF',
                      }}
                    >
                      {RISK_PACT_MAP[roomStateRef.current.riskPact]?.label}
                      {roomStateRef.current.workoutBoostActive ? ' · 🔥 Impulso Entreno' : ''}
                    </strong>
                  </div>
                  {runMissions.length > 0 && (
                    <div className="pt-1 border-t border-[#161D2B] text-left space-y-1">
                      <div className="text-[10px] font-bold text-teal-300 flex items-center gap-1">
                        <Target className="w-3 h-3" />
                        Misiones rápidas de esta run (
                        {runMissions.filter((m) => m.completed).length}/{runMissions.length}):
                      </div>
                      {runMissions.map((m) => (
                        <div
                          key={m.id}
                          className={`text-[10px] flex items-center justify-between gap-2 px-1.5 py-0.5 rounded border ${
                            m.completed
                              ? 'bg-emerald-500/10 border-emerald-400/40 text-emerald-200'
                              : 'bg-[#0A0E17] border-[#1A2030] text-slate-300'
                          }`}
                        >
                          <span className="truncate">
                            {m.completed ? '✓' : m.icon} {m.desc}
                          </span>
                          <span className="shrink-0 font-black">
                            {m.progress}/{m.target}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {(() => {
                    const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                    if (activeSyns.length === 0) return null;
                    return (
                      <div className="pt-1.5 border-t border-[#161D2B] text-left space-y-1.5">
                        <div className="text-[10px] font-bold text-amber-300 flex items-center justify-between">
                          <span>Sinergias activas ({activeSyns.length}):</span>
                          <button
                            type="button"
                            onClick={() => setPauseSubView('synergies')}
                            className="text-[10px] text-[#FCA5A5] underline font-bold"
                          >
                            Ver detalle
                          </button>
                        </div>
                        <div className="space-y-1">
                          {activeSyns.map((syn) => (
                            <div
                              key={syn.id}
                              className="rounded-lg bg-[#0E1422] border border-amber-400/35 px-2 py-1.5"
                            >
                              <div
                                className="text-[10.5px] font-black"
                                style={{ color: syn.accent }}
                              >
                                {syn.icon} {syn.title}
                              </div>
                              <div className="text-[10px] text-slate-300 leading-snug">
                                {syn.desc}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </>
            )}
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setPauseSubView('menu');
                  setScreen('PLAYING');
                }}
                className="min-h-[46px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <Play className="w-4 h-4" />
                Reanudar Combate
              </button>
              <HudSettingsButton
                showCameraSlider={false}
                label="Ajustar HUD y Joystick"
                className="min-h-[42px] rounded-xl bg-[#0D1320] border border-[#2DD4BF]/45 hover:bg-[#131C2E] text-xs font-bold text-teal-200 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              />
              <button
                type="button"
                onClick={exitTowerRun}
                className="min-h-[44px] rounded-xl bg-[#131824] border border-rose-500/40 hover:bg-rose-500/15 text-xs font-bold text-rose-200 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <LogOut className="w-4 h-4" />
                Salir de la Partida
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EXIT CHEST OVERLAY (cuando el jugador sale limpiamente tras limpiar salas) */}
      {(exitChestSummary || bodegaExitChest) && (
        <div className="fixed inset-0 z-40 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            {exitChestSummary && <ChestRewardCard chest={exitChestSummary} />}
            {bodegaExitChest && (() => {
              const meta = BODEGA_CHEST_META[bodegaExitChest.kind];
              return (
                <div
                  className="rounded-xl border p-4 text-center space-y-2 bg-[#07080B]"
                  style={{ borderColor: `${meta.accentColor}77` }}
                >
                  <div className="text-3xl">{meta.badgeIcon}</div>
                  <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                    Cofre Enviado a tu Bodega
                  </div>
                  <h4 className="text-base font-black text-white">{meta.name}</h4>
                  <p className="text-xs text-slate-300">{bodegaExitChest.origin}</p>
                  <p className="text-[11px] text-slate-400">
                    Ábrelo con efecto 3D en la sección <strong className="text-amber-300">Bodega</strong>.
                  </p>
                </div>
              );
            })()}
            {bodegaExitChest && onOpenBodega && (
              <button
                type="button"
                onClick={() => {
                  finishExitToLobby();
                  onOpenBodega();
                }}
                className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
              >
                <PackageOpen className="w-4 h-4" />
                Ir a Bodega y Abrir Cofre
              </button>
            )}
            <button
              type="button"
              onClick={finishExitToLobby}
              className={`min-h-[46px] w-full rounded-xl font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition ${
                bodegaExitChest && onOpenBodega
                  ? 'bg-[#101218] border border-[#1B1E26] text-slate-200'
                  : 'bg-amber-400 text-slate-950'
              }`}
            >
              <LogOut className="w-4 h-4" />
              Guardar y Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* MILESTONE CHEST OVERLAY (cada 25 niveles: Salas 25, 50, 75) */}
      {(milestoneChestModal || bodegaMilestoneModal) &&
        !exitChestSummary &&
        !bodegaExitChest && (
          <div className="fixed inset-0 z-40 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
            <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
              {bodegaMilestoneModal ? (() => {
                const meta = BODEGA_CHEST_META[bodegaMilestoneModal.chest.kind];
                return (
                  <>
                    <div
                      className="rounded-xl border p-4 text-center space-y-2 bg-[#07080B]"
                      style={{ borderColor: `${meta.accentColor}77` }}
                    >
                      <div className="text-3xl">{meta.badgeIcon}</div>
                      <div className="text-[11px] font-black uppercase tracking-wider text-amber-300">
                        ¡Hito Alcanzado! Guardado en Bodega
                      </div>
                      <h4 className="text-base font-black text-white">{meta.name}</h4>
                      <p className="text-xs text-slate-300">
                        {bodegaMilestoneModal.chest.origin}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        Te espera en <strong className="text-amber-300">Bodega</strong> para abrirlo con animación 3D.
                      </p>
                    </div>
                    {lastClearSummary?.bossMilestoneDrop && (
                      <div className="rounded-xl border border-amber-400/50 bg-[#101624] p-3 text-left flex items-center gap-2.5">
                        <span className="text-2xl shrink-0">
                          {lastClearSummary.bossMilestoneDrop.accessory.icon}
                        </span>
                        <div className="min-w-0">
                          <div className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                            💎 Botín Garantizado de Jefe (×25)
                          </div>
                          <div className="text-xs font-black text-white truncate">
                            {lastClearSummary.bossMilestoneDrop.accessory.name} ·{' '}
                            <span className="capitalize text-teal-300">
                              {lastClearSummary.bossMilestoneDrop.accessory.rarity}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-300">
                            {lastClearSummary.bossMilestoneDrop.isDuplicate
                              ? `Maestría Nv.${lastClearSummary.bossMilestoneDrop.masteryLevel} (+${lastClearSummary.bossMilestoneDrop.bonusSecondary} ${SECONDARY_CURRENCY_ICON})`
                              : 'Desbloqueado en tu inventario de Equipo Anime'}
                          </div>
                        </div>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const resumeTo = bodegaMilestoneModal.resumeTo;
                        setBodegaMilestoneModal(null);
                        if (resumeTo === 'NEXT_ROOM') {
                          const rs = roomStateRef.current;
                          const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
                          setScreen('PLAYING');
                          spawnRoom(nextRoom, rs.sagaId);
                        }
                      }}
                      className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                    >
                      <Sparkles className="w-4 h-4" />
                      {bodegaMilestoneModal.resumeTo === 'NEXT_ROOM'
                        ? 'Guardar en Bodega y Avanzar'
                        : 'Guardar en Bodega y Elegir Mejora'}
                    </button>
                  </>
                );
              })() : milestoneChestModal ? (
                <>
                  <ChestRewardCard chest={milestoneChestModal.chest} />
                  <button
                    type="button"
                    onClick={() => {
                      const resumeTo = milestoneChestModal.resumeTo;
                      setMilestoneChestModal(null);
                      if (resumeTo === 'NEXT_ROOM') {
                        const rs = roomStateRef.current;
                        const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
                        setScreen('PLAYING');
                        spawnRoom(nextRoom, rs.sagaId);
                      }
                    }}
                    className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                  >
                    <Sparkles className="w-4 h-4" />
                    {milestoneChestModal.resumeTo === 'NEXT_ROOM'
                      ? 'Recoger Recompensas y Avanzar'
                      : 'Recoger Recompensas y Elegir Mejora'}
                  </button>
                </>
              ) : null}
            </div>
          </div>
        )}

      {/* CHECKPOINT PRE-ENTRY 3-BOOST SELECTION OVERLAY */}
      {screen === 'CHECKPOINT_BOOST_PICK' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-[#2DD4BF]/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl my-auto">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                {isTorre
                  ? `Checkpoint Torre ${getTowerAscentFloorInfo(hudState.room).towerRoman} · Piso ${hudState.room}/100`
                  : `Checkpoint Post-Jefe · Sala ${hudState.room}/100`}
              </div>
              <div className="text-[11px] font-bold text-slate-300 mt-0.5">
                {activeSagaObj.badgeIcon} {activeSagaObj.shortTitle} · {hudState.stageName}
                {isTorre && hudState.evolutionMastery > 0
                  ? ` · Maestría Nv.${hudState.evolutionMastery}`
                  : ''}
              </div>
              <h4 className="text-sm font-black text-white mt-2">
                Elige 1 de 3 boosts antes de ingresar:
              </h4>
            </div>

            <div className="flex flex-col gap-2">
              {checkpointBoostChoices.map((u) => {
                const curStacks = playerRef.current.upgradeCounts[u.id] || 0;
                const synLinks = getSynergyLinksForUpgrade(
                  playerRef.current.upgradeCounts,
                  u.id
                );
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handlePickCheckpointBoost(u)}
                    className="min-h-[58px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-center gap-3 transition active:scale-[0.98]"
                    style={{ borderColor: `${u.accent}66` }}
                  >
                    <span className="text-xl shrink-0">{u.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <span className={u.rarity === 'mítico' ? 'text-[#FCA5A5]' : u.rarity === 'legendario' ? 'text-amber-300' : ''}>
                          {UPGRADE_CATEGORY_LABELS[u.category]} · {UPGRADE_RARITY_LABELS[u.rarity]}
                        </span>
                        <span className="tabular-nums text-slate-300">
                          Nv {curStacks + 1}/{u.maxStacks}
                        </span>
                      </div>
                      <div
                        className="text-xs font-black truncate mt-0.5"
                        style={{ color: u.accent }}
                      >
                        {u.title}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {u.desc}
                      </div>
                      {synLinks.length > 0 && (
                        <div className="mt-1 space-y-0.5">
                          {synLinks.slice(0, 2).map((link) => (
                            <div
                              key={link.synergy.id}
                              className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                link.unlockedNow
                                  ? 'bg-[#121A2A] border-amber-400/55 text-amber-200'
                                  : link.ownedPartnerTitles.length > 0
                                  ? 'bg-[#0C1919] border-teal-400/45 text-teal-200'
                                  : 'bg-[#090D16] border-[#1F293D] text-slate-300'
                              }`}
                            >
                              {link.unlockedNow
                                ? `🔗 Activa sinergia: ${link.synergy.icon} ${link.synergy.title}`
                                : link.ownedPartnerTitles.length > 0
                                ? `💠 Conecta con ${link.ownedPartnerTitles[0]} → ${link.synergy.icon} ${link.synergy.title}`
                                : `✨ Parte de sinergia: ${link.synergy.icon} ${link.synergy.title}`}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={finishExitToLobby}
              className="min-h-[42px] w-full rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5 hover:border-slate-600 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* STARTER SEQUENTIAL SELECTION OVERLAY (STEP 1 -> STEP 2 -> STEP 3, 1 SLOT AT A TIME) */}
      {screen === 'STARTER_LOADOUT_PICK' &&
        !milestoneChestModal &&
        !bodegaMilestoneModal &&
        !exitChestSummary &&
        !bodegaExitChest && (
          <StarterLoadoutModal
            isTorre={isTorre}
            sagaShortTitle={activeSagaObj.shortTitle}
            stepSlot={starterStep}
            options={starterStepOptions}
            pickedSlots={starterPickedSlots}
            onSelectStepOption={handleSelectStarterStepOption}
            onJumpToStep={handleJumpStarterStep}
            onExitToLobby={finishExitToLobby}
          />
        )}

      {/* SEQUENTIAL UPGRADE / BLESSING / 5-ROUND MILESTONE PICK OVERLAY (NEVER STACKED) */}
      {screen === 'UPGRADE_PICK' &&
        !milestoneChestModal &&
        !bodegaMilestoneModal &&
        !exitChestSummary &&
        !bodegaExitChest && (
          <MilestoneUpgradeModal
            isTorre={isTorre}
            room={hudState.room}
            step={milestoneStep}
            isMilestone5={milestoneIs5Step}
            upgradeIsTowerBlessing={upgradeIsTowerBlessing}
            lastClearSummary={lastClearSummary}
            upgradeCounts={playerRef.current.upgradeCounts}
            tempChoices={milestoneTempChoices}
            upgradeChoices={upgradeChoices}
            swapOffer={milestoneSwapOffer}
            onPickTempBuff={handlePickTempBuffStep}
            onPickUpgradeChoice={handlePickUpgradeChoice}
            onResolveTechSwap={handleResolveTechSwap}
          />
        )}

      {/* COFRE RÁPIDO CADA 10 SALAS / PISOS (2 ELECCIONES) */}
      {screen === 'MILESTONE_10_CHEST' && milestone10Choices.length > 0 && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-amber-300">
                🎁 Cofre Rápido · Marca ×10 ({isTorre ? `Piso ${hudState.room}` : `Sala ${hudState.room}`})
              </div>
              <h4 className="text-sm font-black text-white mt-1">
                Elige 1 recompensa instantánea para seguir subiendo:
              </h4>
            </div>
            <div className="flex flex-col gap-2.5">
              {milestone10Choices.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handlePickMilestone10Chest(opt)}
                  className="min-h-[70px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-3 flex items-center gap-3 transition active:scale-[0.98]"
                  style={{ borderColor: `${opt.accent}88` }}
                >
                  <span className="text-2xl shrink-0">{opt.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-black" style={{ color: opt.accent }}>
                      {opt.title}
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                      {opt.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2-PATH CHOICE OVERLAY */}
      {screen === 'PATH_CHOICE' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300 inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" />
                {isTorre
                  ? `Camino hacia Piso ${hudState.room + 1}/100`
                  : `Camino hacia Sala ${hudState.room + 1}/100`}
              </div>
              <h4 className="text-sm font-black text-white mt-1">
                Elige 1 de los 2 caminos disponibles:
              </h4>
            </div>

            <div className="flex flex-col gap-2.5">
              {pathChoices.map((path) => (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => handleChooseRoomPath(path)}
                  className="min-h-[76px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-3 flex items-start gap-3 transition active:scale-[0.98]"
                  style={{ borderColor: `${path.accent}77` }}
                >
                  <span className="text-2xl shrink-0 mt-0.5">{path.icon}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-xs font-black truncate"
                        style={{ color: path.accent }}
                      >
                        {path.title}
                      </span>
                      <span className="text-[10px] font-black text-slate-300 shrink-0">
                        {path.tag}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-200 leading-snug mt-0.5">
                      {path.desc}
                    </p>
                    <div className="text-[10px] font-bold text-slate-400 mt-1 flex items-center gap-1">
                      <Shield className="w-3 h-3 shrink-0" />
                      <span>{path.tradeoff}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* RESPITE SANCTUARY OVERLAY */}
      {screen === 'RESPITE' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-emerald-400/50 bg-[#0A0B0F] p-5 text-center space-y-3.5 shadow-2xl">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Santuario · Sala {hudState.room}/100
            </div>
            <h4 className="text-base font-black text-white">
              Respiro antes del siguiente tramo
            </h4>
            <p className="text-xs text-slate-400">
              Prepárate para enfrentar al Jefe de la Sala{' '}
              {getNextBossWaveAfter(hudState.room)}.
            </p>

            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleRespiteChoice('heal')}
                className="min-h-[52px] w-full rounded-xl border border-emerald-400/60 bg-emerald-500/15 hover:bg-emerald-500/25 px-4 py-2.5 text-left flex items-center gap-3 transition"
              >
                <HeartPulse className="w-5 h-5 text-emerald-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-emerald-200">
                    Descanso Profundo (+32% HP)
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Cura tu vida y avanza a Sala {hudState.room + 1}.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleRespiteChoice('focus')}
                className="min-h-[52px] w-full rounded-xl border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500/25 px-4 py-2.5 text-left flex items-center gap-3 transition"
              >
                <Flame className="w-5 h-5 text-amber-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-amber-200">
                    Concentración (+14% Potencia y +14% HP)
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Potencia tu técnica para el Jefe ×10.
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SAGA VICTORY OVERLAY (WAVE 100 CLEARED) */}
      {screen === 'SAGA_VICTORY' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-5 text-center space-y-3.5 shadow-2xl my-auto">
            <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5">
              <Trophy className="w-4 h-4" />
              {isTorre ? '¡TORRE 100/100 CONQUISTADA!' : '¡SAGA 100/100 COMPLETADA!'}
            </div>
            <h4 className="text-lg font-black text-white">
              {activeSagaObj.badgeIcon} {activeSagaObj.shortTitle}
            </h4>

            {lastClearSummary?.unlockedNextSagaTitle && (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-2.5 text-xs font-black text-emerald-200">
                🔓 {isTorre ? 'Nueva Torre' : 'Nueva Saga'} Desbloqueada: {lastClearSummary.unlockedNextSagaTitle}
              </div>
            )}

            {runReport.isNewPersonalRecord && (
              <div className="rounded-xl border border-amber-400/65 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-300">
                🏆 ¡NUEVO RÉCORD PERSONAL! ({isTorre ? 'Piso' : 'Sala'} {runReport.reachedRoom}/100)
              </div>
            )}

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {isTorre ? 'Pisos superados:' : 'Salas superadas:'}
                </span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enemigos / Jefes derrotados:</span>
                <strong className="text-slate-100">
                  {runReport.enemiesDefeated} · 👑 {runReport.bossesDefeatedThisRun.length}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Récord personal:</span>
                <strong className="text-teal-300">
                  {isTorre ? 'Piso' : 'Sala'} {Math.max(bestFloor, runReport.reachedRoom)}/100
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total ganado:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
              {runReport.zeniEarned > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Pase de Batalla:</span>
                  <strong className="text-cyan-300">
                    {BATTLE_PASS_TOKEN_ICON} +{runReport.zeniEarned}{' '}
                    {BATTLE_PASS_TOKEN_NAME}
                  </strong>
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#151822] text-[10.5px]">
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Daño total</span>
                  <strong className="text-white">{runReport.totalDamageDealt.toLocaleString('es-ES')}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Críticos</span>
                  <strong className="text-amber-300">{runReport.critHits}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Remates</span>
                  <strong className="text-teal-300">{runReport.finishersCount}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Berries</span>
                  <strong className="text-emerald-300">{runReport.berriesCollected}</strong>
                </div>
              </div>
              <div className="pt-1.5 border-t border-[#151822] text-left">
                <div className="text-[10px] font-black uppercase text-cyan-300 mb-1">
                  ⚡ Momento Clave de la Incursión
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Mayor golpe</span>
                    <strong className="text-amber-300">{runReport.peakSingleHit}</strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Combo máx.</span>
                    <strong className="text-cyan-200">
                      {runReport.maxComboHits} (×{runReport.maxComboMult})
                    </strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Esquiva límite</span>
                    <strong className="text-purple-300">{runReport.bestJustDodgeHpPct}% HP</strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Dorados / Racha</span>
                    <strong className="text-emerald-300">
                      {runReport.goldenChestCaught} / {runReport.almostPerfectStreak}
                    </strong>
                  </div>
                </div>
              </div>
              {(() => {
                const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                if (activeSyns.length === 0) return null;
                return (
                  <div className="pt-1.5 border-t border-[#151822] text-left">
                    <div className="text-[10px] font-black uppercase text-amber-300 mb-1">
                      🔗 Sinergias activadas ({activeSyns.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeSyns.map((syn) => (
                        <span
                          key={syn.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-amber-400/35 text-slate-200"
                        >
                          {syn.icon} {syn.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {runReport.activeBlessingIds.length > 0 && (
                <div className="pt-1.5 border-t border-[#151822] text-left">
                  <div className="text-[10px] font-black uppercase text-orange-300 mb-1">
                    🏛️ Bendiciones de Torre ({runReport.activeBlessingIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TOWER_BLESSINGS_CATALOG.filter((b) =>
                      runReport.activeBlessingIds.includes(b.id)
                    ).map((b) => (
                      <span
                        key={b.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-orange-400/35 text-slate-200"
                      >
                        {b.icon} {b.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {bodegaVictoryMilestoneChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-300">
                    {BODEGA_CHEST_META[bodegaVictoryMilestoneChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaVictoryMilestoneChest.origin}
                  </div>
                </div>
              </div>
            )}
            {bodegaRunChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaRunChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaRunChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-teal-200">
                    {BODEGA_CHEST_META[bodegaRunChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaRunChest.origin}
                  </div>
                </div>
              </div>
            )}
            {victoryMilestoneChest && (
              <ChestRewardCard chest={victoryMilestoneChest} compact />
            )}
            {runChest && <ChestRewardCard chest={runChest} compact />}

            {runBossDrops.length > 0 && (
              <div className="rounded-xl border border-amber-400/45 bg-[#101624] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  💎 Botines de Jefes ×25 obtenidos ({runBossDrops.length})
                </div>
                {runBossDrops.map((d, i) => (
                  <div key={`${d.accessory.id}-${i}`} className="text-xs text-white flex items-center justify-between gap-2">
                    <span className="truncate">
                      {d.accessory.icon} {d.accessory.name}
                    </span>
                    <span className="text-[10px] font-black uppercase text-teal-300 shrink-0">
                      {d.accessory.rarity}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {newlyUnlockedSeals.length > 0 && (
              <div className="rounded-xl border border-amber-400/50 bg-[#12101A] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  🏆 Sellos desbloqueados ({newlyUnlockedSeals.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {newlyUnlockedSeals.map((seal) => (
                    <span
                      key={seal.id}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#080A11] border border-amber-400/40 text-amber-100"
                    >
                      {seal.icon} {seal.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!collectionMeta.combatQuotesMuted && runBannerQuote && (
              <div className="rounded-xl border border-[#1F293B] bg-[#07090F] px-3 py-2 flex items-center justify-between gap-2 text-left">
                <span className="text-[11px] italic text-slate-200">{runBannerQuote}</span>
                <button
                  type="button"
                  onClick={handleToggleMuteQuotes}
                  className="shrink-0 text-[10px] font-bold text-slate-400 hover:text-white"
                >
                  Silenciar
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {(bodegaVictoryMilestoneChest || bodegaRunChest) && onOpenBodega && (
                <button
                  type="button"
                  onClick={() => {
                    finishExitToLobby();
                    onOpenBodega();
                  }}
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <PackageOpen className="w-4 h-4" />
                  Abrir Cofres en Bodega
                </button>
              )}
              {lastClearSummary?.unlockedNextSagaId && (
                <button
                  type="button"
                  onClick={() =>
                    startNewTowerRun(lastClearSummary.unlockedNextSagaId!, 1)
                  }
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <Swords className="w-4 h-4" />
                  Ir a {lastClearSummary.unlockedNextSagaTitle} ({isTorre ? 'Piso 1' : 'Sala 1'})
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewTowerRun(runReport.sagaId, runReport.startWave)}
                className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar ahora ({isTorre ? 'Piso' : 'Sala'} {runReport.startWave})
              </button>
              <button
                type="button"
                onClick={() => {
                  finishExitToLobby();
                  setLobbyDrawer('accessories');
                }}
                className="min-h-[42px] rounded-xl bg-[#0D1522] border border-[#2DD4BF]/50 text-xs font-black text-teal-200 inline-flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4" />
                Cambiar equipo
              </button>
              <button
                type="button"
                onClick={finishExitToLobby}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Volver al Vestíbulo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/94 flex items-center justify-center p-4 overflow-y-auto">
          <div className="salas-modal-enter w-full max-w-sm rounded-2xl border border-rose-500/45 bg-[#0A0B0F] p-5 text-center space-y-3.5 my-auto shadow-2xl">
            <div className="text-xs font-black uppercase tracking-wider text-rose-400">
              Fin de Incursión
            </div>
            <h4 className="text-lg font-black text-white">
              Caíste en {isTorre ? 'el Piso' : 'la Sala'} {runReport.reachedRoom}/100
            </h4>

            {runReport.isNewPersonalRecord && (
              <div className="rounded-xl border border-amber-400/65 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-300">
                🏆 ¡NUEVO RÉCORD PERSONAL! ({isTorre ? 'Piso' : 'Sala'} {runReport.reachedRoom} · Antes {runReport.previousBest})
              </div>
            )}

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">{isTorre ? 'Torre:' : 'Saga:'}</span>
                <strong className="text-white">{getSagaById(runReport.sagaId).shortTitle}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">
                  {isTorre ? 'Pisos superados:' : 'Salas superadas:'}
                </span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Enemigos / Jefes derrotados:</span>
                <strong className="text-slate-100">
                  {runReport.enemiesDefeated} · 👑 {runReport.bossesDefeatedThisRun.length}
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Récord personal:</span>
                <strong className="text-teal-300">
                  {isTorre ? 'Piso' : 'Sala'} {Math.max(bestFloor, runReport.reachedRoom)}/100
                </strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ganado en esta incursión:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
              {runReport.zeniEarned > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-400">Pase de Batalla:</span>
                  <strong className="text-cyan-300">
                    {BATTLE_PASS_TOKEN_ICON} +{runReport.zeniEarned}{' '}
                    {BATTLE_PASS_TOKEN_NAME}
                  </strong>
                </div>
              )}
              <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#151822] text-[10.5px]">
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Daño total</span>
                  <strong className="text-white">{runReport.totalDamageDealt.toLocaleString('es-ES')}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Críticos</span>
                  <strong className="text-amber-300">{runReport.critHits}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Remates</span>
                  <strong className="text-teal-300">{runReport.finishersCount}</strong>
                </div>
                <div className="rounded-lg bg-[#0D1119] border border-[#1B2230] px-2 py-1 flex items-center justify-between">
                  <span className="text-slate-400">Berries</span>
                  <strong className="text-emerald-300">{runReport.berriesCollected}</strong>
                </div>
              </div>
              <div className="pt-1.5 border-t border-[#151822] text-left">
                <div className="text-[10px] font-black uppercase text-cyan-300 mb-1">
                  ⚡ Momento Clave de la Incursión
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Mayor golpe</span>
                    <strong className="text-amber-300">{runReport.peakSingleHit}</strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Combo máx.</span>
                    <strong className="text-cyan-200">
                      {runReport.maxComboHits} (×{runReport.maxComboMult})
                    </strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Esquiva límite</span>
                    <strong className="text-purple-300">{runReport.bestJustDodgeHpPct}% HP</strong>
                  </div>
                  <div className="rounded-lg bg-[#0B121C] border border-cyan-500/30 px-2 py-1 flex items-center justify-between">
                    <span className="text-slate-400">Dorados / Racha</span>
                    <strong className="text-emerald-300">
                      {runReport.goldenChestCaught} / {runReport.almostPerfectStreak}
                    </strong>
                  </div>
                </div>
              </div>
              {(() => {
                const activeSyns = getActiveBoostSynergies(playerRef.current.upgradeCounts);
                if (activeSyns.length === 0) return null;
                return (
                  <div className="pt-1.5 border-t border-[#151822] text-left">
                    <div className="text-[10px] font-black uppercase text-amber-300 mb-1">
                      🔗 Sinergias activadas ({activeSyns.length})
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {activeSyns.map((syn) => (
                        <span
                          key={syn.id}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-amber-400/35 text-slate-200"
                        >
                          {syn.icon} {syn.title}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
              {runReport.activeBlessingIds.length > 0 && (
                <div className="pt-1.5 border-t border-[#151822] text-left">
                  <div className="text-[10px] font-black uppercase text-orange-300 mb-1">
                    🏛️ Bendiciones activas ({runReport.activeBlessingIds.length})
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {TOWER_BLESSINGS_CATALOG.filter((b) =>
                      runReport.activeBlessingIds.includes(b.id)
                    ).map((b) => (
                      <span
                        key={b.id}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-[#101622] border border-orange-400/35 text-slate-200"
                      >
                        {b.icon} {b.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {runMissions.some((m) => m.completed) && (
                <div className="flex justify-between pt-1 border-t border-[#151822]">
                  <span className="text-slate-400">Misiones rápidas:</span>
                  <strong className="text-emerald-300">
                    {runMissions.filter((m) => m.completed).length}/{runMissions.length} completadas
                  </strong>
                </div>
              )}
            </div>

            {bodegaRunChest && (
              <div
                className="rounded-xl border p-3 text-left flex items-center gap-2.5 bg-[#07080B]"
                style={{
                  borderColor: `${BODEGA_CHEST_META[bodegaRunChest.kind].accentColor}77`,
                }}
              >
                <span className="text-2xl shrink-0">
                  {BODEGA_CHEST_META[bodegaRunChest.kind].badgeIcon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-300">
                    {BODEGA_CHEST_META[bodegaRunChest.kind].name} → Bodega
                  </div>
                  <div className="text-[10.5px] text-slate-300 truncate">
                    {bodegaRunChest.origin}
                  </div>
                </div>
              </div>
            )}
            {runChest && <ChestRewardCard chest={runChest} compact />}

            {runBossDrops.length > 0 && (
              <div className="rounded-xl border border-amber-400/45 bg-[#101624] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  💎 Botines de Jefes ×25 obtenidos ({runBossDrops.length})
                </div>
                {runBossDrops.map((d, i) => (
                  <div key={`${d.accessory.id}-${i}`} className="text-xs text-white flex items-center justify-between gap-2">
                    <span className="truncate">
                      {d.accessory.icon} {d.accessory.name}
                    </span>
                    <span className="text-[10px] font-black uppercase text-teal-300 shrink-0">
                      {d.accessory.rarity}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {newlyUnlockedSeals.length > 0 && (
              <div className="rounded-xl border border-amber-400/50 bg-[#12101A] p-2.5 text-left space-y-1">
                <div className="text-[10px] font-black uppercase text-amber-300">
                  🏆 Sellos desbloqueados ({newlyUnlockedSeals.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {newlyUnlockedSeals.map((seal) => (
                    <span
                      key={seal.id}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-[#080A11] border border-amber-400/40 text-amber-100"
                    >
                      {seal.icon} {seal.title}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {!collectionMeta.combatQuotesMuted && runBannerQuote && (
              <div className="rounded-xl border border-[#1F293B] bg-[#07090F] px-3 py-2 flex items-center justify-between gap-2 text-left">
                <span className="text-[11px] italic text-slate-200">{runBannerQuote}</span>
                <button
                  type="button"
                  onClick={handleToggleMuteQuotes}
                  className="shrink-0 text-[10px] font-bold text-slate-400 hover:text-white"
                >
                  Silenciar
                </button>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {bodegaRunChest && onOpenBodega && (
                <button
                  type="button"
                  onClick={() => {
                    finishExitToLobby();
                    onOpenBodega();
                  }}
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <PackageOpen className="w-4 h-4" />
                  Ir a Bodega y Abrir Cofre
                </button>
              )}
              <button
                type="button"
                onClick={() => startNewTowerRun(runReport.sagaId, runReport.startWave)}
                className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar ahora ({isTorre ? 'Piso' : 'Sala'} {runReport.startWave})
              </button>
              {(() => {
                const cps = sagaProgressMap[runReport.sagaId]?.checkpoints || [];
                const topCp = cps.length > 0 ? Math.max(...cps) : null;
                if (!topCp || topCp === runReport.startWave) return null;
                return (
                  <button
                    type="button"
                    onClick={() => startNewTowerRun(runReport.sagaId, topCp)}
                    className="min-h-[44px] rounded-xl bg-[#0E1726] border border-[#2DD4BF]/55 text-xs font-black text-teal-200 inline-flex items-center justify-center gap-1.5"
                  >
                    <Compass className="w-4 h-4" />
                    Entrar desde Checkpoint ({isTorre ? 'Piso' : 'Sala'} {topCp})
                  </button>
                );
              })()}
              <button
                type="button"
                onClick={() => {
                  finishExitToLobby();
                  setLobbyDrawer('accessories');
                }}
                className="min-h-[42px] rounded-xl bg-[#0D1522] border border-[#2DD4BF]/50 text-xs font-black text-teal-200 inline-flex items-center justify-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4" />
                Cambiar equipo
              </button>
              <button
                type="button"
                onClick={finishExitToLobby}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Volver al Vestíbulo / Tienda
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fullscreenContent, document.body);
  }
  return fullscreenContent;
}
