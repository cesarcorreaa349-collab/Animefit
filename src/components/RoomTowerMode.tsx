import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Coins,
  Crown,
  Flame,
  HeartPulse,
  Lock,
  LogOut,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import {
  getEquippedAccessoriesList,
  SECONDARY_CURRENCY_COLOR,
  SECONDARY_CURRENCY_ICON,
  SECONDARY_CURRENCY_NAME,
} from '../data/accessoriesCatalog';
import { getCharacterImageCandidates } from '../data/characterImages';
import { CHARACTERS } from '../data/characters';
import { getCharacterPhaseMoveset } from '../data/movesets';
import {
  getEquippedPet,
  getOwnedPetIds,
  MINI_PETS_CATALOG,
  type MiniPetDef,
  type PetElementEffect,
  type PetFranchise,
  type PetRarity,
  type PetRole,
} from '../data/petsCatalog';
import {
  RUN_CAPS,
  rollRunUpgradeChoices,
  UPGRADE_CATEGORY_LABELS,
  UPGRADE_RARITY_LABELS,
  type PlayerRunUpgradeStats,
  type RunUpgradeDef,
} from '../data/roomUpgrades';
import {
  buildWaveObstacles,
  computeWaveEnemyStats,
  getCharacterSpriteCandidates,
  getChibiVisualProfile,
  getEnemySignatureAttack,
  getTowerBiomeTheme,
  resolvePlayerProjectileVisual,
  type ArenaObstacle,
  type ChibiVisualProfile,
  type EnemySignatureAttack,
  type EnemyTelegraphPattern,
  type ProjectileVisualStyle,
  type RoomSkillSlot,
} from '../data/roomVisualCatalog';
import {
  ANIME_SAGAS,
  getArenaAssetPath,
  getSagaById,
  SAGA_CHECKPOINTS,
  TOTAL_WAVES_PER_SAGA,
} from '../data/sagasCatalog';
import type {
  AnimeAccessoryDef,
  ChestRewardSummary,
  NewContentIndicators,
  UserProfile,
} from '../types/animefit';
import {
  getActiveCharacterStage,
  getLevelInfo,
  getNormalizedSagaProgress,
  playRoomTowerSound,
  unlockPvpAudio,
} from '../utils/animefit';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { CharacterAvatar } from './CharacterAvatar';
import { ChestRewardCard } from './ChestRewardCard';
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
}

interface RoomTowerModeProps {
  user: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRoomCleared: (clearedRoom: number, sagaId?: string) => RoomClearRewardResult;
  onAwardRunChest?: (
    clearedRooms: number,
    sagaId: string,
    reason: 'end' | 'exit'
  ) => ChestRewardSummary | null;
  onAcknowledgeNewContent?: (kind: keyof NewContentIndicators) => void;
  onBuyAccessory: (accessoryId: string) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
  onBuyPet?: (petId: string, currency: 'coins' | 'secondary') => void;
  onEquipPet?: (petId: string | null) => void;
}

type TowerScreenState =
  | 'LOBBY'
  | 'PLAYING'
  | 'PAUSED'
  | 'UPGRADE_PICK'
  | 'RESPITE'
  | 'SAGA_VICTORY'
  | 'GAME_OVER';

const ARENA_W = 420;
const ARENA_H = 660;
const WALL_PAD = 20;
const WALL_TOP = WALL_PAD + 22;
const PLAYER_RADIUS = 17;
const HARD_MIN_SHOT_COOLDOWN = 0.46;
const MAX_PROJECTILES_PER_BURST = 3;

interface PlayerRunState extends PlayerRunUpgradeStats {
  x: number;
  y: number;
  vx: number;
  vy: number;
  attackTimer: number;
  invulnTimer: number;
  lavaBurnTimer: number;
  dashCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  facingAngle: number;
  walkPhase: number;
  isMoving: boolean;
  attackAnimTimer: number;
  hitFlashTimer: number;
  stationaryTimer: number;
  tacticalBuffTimer: number;
  roomOpeningTimer: number;
  auraPulseTimer: number;
  hitCounter: number;
}

function createInitialPlayerRunState(startMaxHp: number, startDmg: number): PlayerRunState {
  return {
    x: ARENA_W / 2,
    y: ARENA_H - 82,
    vx: 0,
    vy: 0,
    hp: startMaxHp,
    maxHp: startMaxHp,
    baseDmg: startDmg,
    damageMult: 1,
    moveSpeed: 182,
    attackRate: 1.35,
    attackTimer: 0.28,
    multiShot: 1,
    sideShot: 0,
    rearShot: 0,
    pierce: 0,
    bounce: 0,
    projSpeedMult: 1,
    critChance: 0.1,
    critMult: 1.6,
    ambushCrit: false,
    dashCritReady: false,
    dashCritEnabled: false,
    dashCooldownMult: 1,
    dashDistanceMult: 1,
    dashSlashDmg: 0,
    damageReduction: 0,
    dodgeChance: 0,
    thornsPct: 0,
    emergencyBarrierReady: false,
    emergencyBarrierEnabled: false,
    shieldCharges: 0,
    shieldPerRoomCap: 0,
    vampiricHeal: 0,
    portalHealPct: 0,
    lavaResist: 0,
    waterMastery: false,
    respiteBonusPct: 0,
    burnLevel: 0,
    chillLevel: 0,
    chainLightningLevel: 0,
    poisonLevel: 0,
    killBlastLevel: 0,
    knockbackBonus: 0,
    petPowerBonus: 0,
    petCooldownMult: 1,
    petDashSync: false,
    auraPulseLevel: 0,
    roomOpeningBoost: 0,
    bossSlayerBonus: 0,
    upgradeCounts: {},
    invulnTimer: 0.8,
    lavaBurnTimer: 0,
    dashCooldown: 0,
    dashTimer: 0,
    dashDirX: 0,
    dashDirY: -1,
    facingAngle: -Math.PI / 2,
    walkPhase: 0,
    isMoving: false,
    attackAnimTimer: 0,
    hitFlashTimer: 0,
    stationaryTimer: 0,
    tacticalBuffTimer: 0,
    roomOpeningTimer: 0,
    auraPulseTimer: 2.0,
    hitCounter: 0,
  };
}

type EnemyBehavior = 'chaser' | 'shooter' | 'dasher' | 'boss';

interface RoomEnemy {
  id: number;
  charId: string;
  name: string;
  stageName: string;
  stageIndex: number;
  effectiveLevel: number;
  anime: string;
  levelDisplay: string;
  auraColor: string;
  profile: ChibiVisualProfile;
  signature: EnemySignatureAttack;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  atk: number;
  behavior: EnemyBehavior;
  actionTimer: number;
  telegraphKind: 'none' | EnemyTelegraphPattern;
  telegraphTimer: number;
  telegraphMax: number;
  targetX: number;
  targetY: number;
  aoePoints: Array<{ x: number; y: number; r: number }>;
  bossPhase2Triggered: boolean;
  walkPhase: number;
  attackAnimTimer: number;
  hitFlashTimer: number;
  facingAngle: number;
  burnTimer: number;
  burnDps: number;
  chillTimer: number;
  poisonStacks: number;
  poisonTimer: number;
  poisonDps: number;
}

interface RoomProjectile {
  fromPlayer: boolean;
  fromPet?: boolean;
  elementEffect?: PetElementEffect;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  style: ProjectileVisualStyle;
  color: string;
  coreColor: string;
  pierceLeft: number;
  bounceLeft: number;
  hitEnemyIds: Set<number>;
  isCrit?: boolean;
  life: number;
}

interface ArenaHazardTelegraph {
  id: number;
  x: number;
  y: number;
  r: number;
  timer: number;
  maxTimer: number;
  damage: number;
  color: string;
}

interface RoomParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  maxLife: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

interface PetRuntimeState {
  x: number;
  y: number;
  angle: number;
  cooldownTimer: number;
  castFlashTimer: number;
  shockwaveTimer: number;
  shockwaveX: number;
  shockwaveY: number;
}

const PET_RARITY_LABELS: Record<PetRarity, { label: string; color: string }> = {
  común: { label: 'Común', color: '#94A3B8' },
  raro: { label: 'Raro', color: '#38BDF8' },
  épico: { label: 'Épico', color: '#A855F7' },
  legendario: { label: 'Legendario', color: '#FACC15' },
  mítico: { label: 'Mítico', color: '#FB7185' },
};

const PET_ROLE_LABELS: Record<PetRole, string> = {
  ataque: 'Ataque',
  defensa: 'Defensa',
  apoyo: 'Apoyo',
  utilidad: 'Utilidad',
};

function circleRectResolve(
  cx: number,
  cy: number,
  r: number,
  rect: ArenaObstacle
): { x: number; y: number; hit: boolean } {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;
  if (distSq >= r * r) return { x: cx, y: cy, hit: false };
  const dist = Math.sqrt(distSq);
  if (dist < 0.001) {
    return { x: cx, y: cy - r, hit: true };
  }
  const push = r - dist;
  return {
    x: cx + (dx / dist) * push,
    y: cy + (dy / dist) * push,
    hit: true,
  };
}

function pointInRect(px: number, py: number, rect: ArenaObstacle): boolean {
  return (
    px >= rect.x &&
    px <= rect.x + rect.w &&
    py >= rect.y &&
    py <= rect.y + rect.h
  );
}

function circleIntersectsRect(
  cx: number,
  cy: number,
  r: number,
  rect: ArenaObstacle
): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy <= r * r;
}

const SKILL_SLOT_LABELS: Record<RoomSkillSlot, string> = {
  physical: 'Básica',
  special: 'Especial',
  ultimate: 'Definitiva',
};

function toEnemySnapshots(enemies: RoomEnemy[]): ArenaFighterSnapshot[] {
  return enemies.map((e) => ({
    id: e.id,
    charId: e.charId,
    name: e.name,
    stageName: e.stageName,
    stageIndex: e.stageIndex,
    effectiveLevel: e.effectiveLevel,
    profile: e.profile,
    radius: e.radius,
    levelDisplay: e.levelDisplay,
    hpPct: e.hp / Math.max(1, e.maxHp),
    x: e.x,
    y: e.y,
    isBoss: e.behavior === 'boss',
    bossPhase2: e.bossPhase2Triggered,
  }));
}

export function RoomTowerMode({
  user,
  soundEnabled,
  onToggleSound,
  onRoomCleared,
  onAwardRunChest,
  onAcknowledgeNewContent,
  onBuyAccessory,
  onEquipAccessory,
  onBuyPet,
  onEquipPet,
}: RoomTowerModeProps) {
  const [screen, setScreen] = useState<TowerScreenState>('LOBBY');
  const [lobbyDrawer, setLobbyDrawer] = useState<'none' | 'accessories' | 'pets'>('none');
  const [petFranchiseFilter, setPetFranchiseFilter] = useState<'Todas' | PetFranchise>('Todas');
  const [selectedSagaId, setSelectedSagaId] = useState<string>('saga_01_konoha');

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
  const activeStage = getActiveCharacterStage(user);
  const warrior = activeStage.char;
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
        warriorMoveset
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.effectiveLevel,
      selectedSkillSlot,
      warriorMoveset,
    ]
  );
  const playerChibiProfile = useMemo(
    () =>
      getChibiVisualProfile(
        warrior.id,
        activeStage.stageName,
        activeStage.effectiveLevel,
        warriorMoveset.accentColor || warrior.auraColor
      ),
    [
      warrior.id,
      activeStage.stageName,
      activeStage.effectiveLevel,
      warriorMoveset.accentColor,
      warrior.auraColor,
    ]
  );

  const equippedAccessories = useMemo(
    () => getEquippedAccessoriesList(user.equippedAccessories),
    [user.equippedAccessories]
  );
  const ownedPetIds = useMemo(() => getOwnedPetIds(user), [user]);
  const equippedPet = useMemo(() => getEquippedPet(user), [user]);

  const sagaProgressMap = useMemo(() => getNormalizedSagaProgress(user), [user]);
  const selectedSaga = useMemo(() => getSagaById(selectedSagaId), [selectedSagaId]);
  const selectedSagaEntry = sagaProgressMap[selectedSaga.id] || {
    unlocked: selectedSaga.order === 1,
    bestWave: 0,
    completed: false,
    checkpoints: [],
    bossMilestones: [],
  };

  const bestFloor = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const secondaryBalance = Math.max(
    0,
    Math.floor(Number(user.secondaryCoins || 0))
  );
  const primaryCoinsBalance = Math.max(0, Math.floor(Number(user.coins || 0)));

  const [hudState, setHudState] = useState({
    sagaId: 'saga_01_konoha',
    room: 1,
    hp: 200,
    maxHp: 200,
    shield: 0,
    dashReadyPct: 100,
    portalOpen: false,
    bossName: '' as string,
    bossStage: '' as string,
    bossMove: '' as string,
    bossHp: 0,
    bossMaxHp: 0,
    bossPhase2: false,
    enemiesLeft: 0,
    runSecondaryEarned: 0,
    pauseReason: 'manual' as 'manual' | 'blur',
    bannerText: '',
  });
  const [upgradeChoices, setUpgradeChoices] = useState<RunUpgradeDef[]>([]);
  const [lastClearSummary, setLastClearSummary] =
    useState<RoomClearRewardResult | null>(null);
  const [runReport, setRunReport] = useState({
    sagaId: 'saga_01_konoha',
    startWave: 1,
    reachedRoom: 1,
    clearedRooms: 0,
    secondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
  });
  const [runChest, setRunChest] = useState<ChestRewardSummary | null>(null);
  const [exitChestSummary, setExitChestSummary] =
    useState<ChestRewardSummary | null>(null);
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
  const hudHeaderRef = useRef<HTMLElement | null>(null);
  const domRegistryRef = useRef<ArenaDomRegistry>({
    stageRoot: null,
    playfield: null,
    telegraphLayer: null,
    reticle: null,
    projLayer: null,
    particleLayer: null,
    floatLayer: null,
    joystickWrap: null,
    joystickKnob: null,
    player: {
      container: null,
      body: null,
      shadow: null,
      flash: null,
      aura: null,
      hpFill: null,
      phase2Badge: null,
    },
    pet: {
      container: null,
      body: null,
      flash: null,
      shockwave: null,
    },
    enemies: new Map(),
  });
  const viewportTransformRef = useRef({
    vpW: ARENA_W,
    vpH: ARENA_H,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const runChestAwardedRef = useRef(false);
  const waveKeyCounterRef = useRef(0);
  const lastRenderedEnemyIdsRef = useRef('');
  const lastRenderedPortalOpenRef = useRef(false);
  const screenRef = useRef<TowerScreenState>('LOBBY');
  screenRef.current = screen;

  const preloadedUrlsRef = useRef<Set<string>>(new Set());
  const nextEnemyIdRef = useRef(1);

  const playerRef = useRef<PlayerRunState>(createInitialPlayerRunState(200, 28));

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
    runSecondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    portalOpen: false,
    roomHandledClear: false,
    obstacles: [] as ArenaObstacle[],
    enemies: [] as RoomEnemy[],
    projectiles: [] as RoomProjectile[],
    antiCampStrikes: [] as ArenaHazardTelegraph[],
    antiCampCooldown: 0,
    particles: [] as RoomParticle[],
    floats: [] as FloatingText[],
    bannerText: '',
    bannerTimer: 0,
    shakeTimer: 0,
    animTime: 0,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const joyRef = useRef<{
    active: boolean;
    pointerId: number | null;
    originX: number;
    originY: number;
    curX: number;
    curY: number;
    dx: number;
    dy: number;
  }>({
    active: false,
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

  const grantRunChestOnce = useCallback(
    (
      clearedRooms: number,
      sagaId: string,
      reason: 'end' | 'exit'
    ): ChestRewardSummary | null => {
      if (runChestAwardedRef.current || clearedRooms <= 0 || !onAwardRunChestRef.current) {
        return null;
      }
      runChestAwardedRef.current = true;
      const summary = onAwardRunChestRef.current(clearedRooms, sagaId, reason);
      if (summary) {
        setRunChest(summary);
      }
      return summary;
    },
    []
  );

  const preloadImageUrls = useCallback((urls: string[]) => {
    if (typeof Image === 'undefined') return;
    for (const src of urls) {
      if (!src || preloadedUrlsRef.current.has(src)) continue;
      preloadedUrlsRef.current.add(src);
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = src;
    }
  }, []);

  const preloadBaseAssets = useCallback(
    (sagaIdArg?: string, roomNum = 1) => {
      const theme = getTowerBiomeTheme(roomNum, sagaIdArg || selectedSagaId);
      const arenaAsset = getArenaAssetPath(theme.backdropKey || 'konoha');
      const playerCands = getCharacterSpriteCandidates(
        activeStageRef.current.char.id,
        playerChibiRef.current,
        false,
        activeStageRef.current.stageIndex,
        activeStageRef.current.stageName,
        activeStageRef.current.effectiveLevel
      );
      const portraitCands = getCharacterImageCandidates(
        activeStageRef.current.char.id,
        activeStageRef.current.stageName,
        activeStageRef.current.effectiveLevel
      );
      preloadImageUrls([
        '/assets/chibi/obstacles/stone.png',
        '/assets/chibi/obstacles/water.png',
        '/assets/chibi/obstacles/lava.png',
        arenaAsset.src,
        ...(equippedPetRef.current ? [equippedPetRef.current.spritePath] : []),
        ...playerCands.slice(0, 2),
        ...portraitCands.slice(0, 1),
      ]);
    },
    [preloadImageUrls, selectedSagaId]
  );

  // Preload active player chibi sprite, arena backdrop & 3D obstacle PNGs
  useEffect(() => {
    preloadBaseAssets(selectedSagaId, 1);
  }, [
    warrior.id,
    activeStage.stageName,
    activeStage.effectiveLevel,
    selectedSagaId,
    preloadBaseAssets,
  ]);

  const clearInputs = useCallback(() => {
    keysRef.current.clear();
    joyRef.current.active = false;
    joyRef.current.pointerId = null;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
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

  const resetPooledDomLayers = useCallback(() => {
    const reg = domRegistryRef.current;
    const hideChildren = (layer: HTMLDivElement | null) => {
      if (!layer) return;
      for (let i = 0; i < layer.children.length; i += 1) {
        (layer.children[i] as HTMLElement).style.display = 'none';
      }
    };
    hideChildren(reg.telegraphLayer);
    hideChildren(reg.projLayer);
    hideChildren(reg.particleLayer);
    hideChildren(reg.floatLayer);
    if (reg.reticle) reg.reticle.style.display = 'none';
    if (reg.joystickWrap) reg.joystickWrap.style.display = 'none';
    reg.enemies.clear();
  }, []);

  const finishExitToLobby = useCallback(() => {
    clearInputs();
    const rs = roomStateRef.current;
    rs.portalOpen = false;
    rs.roomHandledClear = false;
    rs.enemies = [];
    rs.projectiles = [];
    rs.antiCampStrikes = [];
    rs.antiCampCooldown = 0;
    rs.particles = [];
    rs.floats = [];
    rs.obstacles = [];
    rs.bannerText = '';
    rs.bannerTimer = 0;
    rs.shakeTimer = 0;
    petStateRef.current.castFlashTimer = 0;
    petStateRef.current.shockwaveTimer = 0;
    lastRenderedEnemyIdsRef.current = '';
    lastRenderedPortalOpenRef.current = false;
    resetPooledDomLayers();
    setActiveWaveMeta((prev) => ({
      ...prev,
      enemies: [],
      obstacles: [],
      portalOpen: false,
    }));
    setExitChestSummary(null);
    exitImmersiveFullscreen();
    setScreen('LOBBY');
  }, [clearInputs, exitImmersiveFullscreen, resetPooledDomLayers]);

  const exitTowerRun = useCallback(() => {
    clearInputs();
    const rs = roomStateRef.current;
    if (
      screenRef.current !== 'GAME_OVER' &&
      screenRef.current !== 'SAGA_VICTORY' &&
      !runChestAwardedRef.current &&
      rs.clearedRooms > 0
    ) {
      const chest = grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'exit');
      if (chest) {
        rs.enemies = [];
        rs.projectiles = [];
        rs.portalOpen = false;
        lastRenderedEnemyIdsRef.current = '';
        lastRenderedPortalOpenRef.current = false;
        resetPooledDomLayers();
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: [],
          portalOpen: false,
        }));
        setExitChestSummary(chest);
        return;
      }
    }
    finishExitToLobby();
  }, [clearInputs, finishExitToLobby, grantRunChestOnce, resetPooledDomLayers]);

  const spawnRoom = useCallback(
    (roomNum: number, sagaIdArg?: string) => {
      const rs = roomStateRef.current;
      const activeSagaId = sagaIdArg || rs.sagaId;
      const saga = getSagaById(activeSagaId);
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(roomNum, saga.id);
      const isBossRoom = roomNum % 10 === 0;
      const isRespiteRoom = roomNum % 5 === 0 && !isBossRoom;

      rs.sagaId = saga.id;
      rs.room = roomNum;
      rs.portalOpen = false;
      rs.roomHandledClear = false;
      rs.projectiles = [];
      rs.antiCampStrikes = [];
      rs.antiCampCooldown = 0;
      rs.particles = [];
      rs.floats = [];
      rs.enemies = [];
      rs.obstacles = buildWaveObstacles(
        roomNum,
        isBossRoom,
        isRespiteRoom,
        ARENA_W,
        ARENA_H,
        theme.hazardBias || 'balanced'
      );

      p.x = ARENA_W / 2;
      p.y = ARENA_H - 82;
      p.vx = 0;
      p.vy = 0;
      p.attackTimer = 0.22;
      p.invulnTimer = 0.75;
      p.lavaBurnTimer = 0;
      p.stationaryTimer = 0;
      p.roomOpeningTimer = p.roomOpeningBoost > 0 ? 3.5 : 0;
      p.auraPulseTimer = 1.6;
      p.emergencyBarrierReady = p.emergencyBarrierEnabled;
      if (p.shieldPerRoomCap > 0) {
        p.shieldCharges = Math.min(
          RUN_CAPS.maxShieldPerRoomCap + 1,
          Math.max(p.shieldCharges, p.shieldPerRoomCap)
        );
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
        rs.bannerText = `Santuario · Sala ${roomNum}/${TOTAL_WAVES_PER_SAGA}`;
        rs.bannerTimer = 2.4;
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
      const waveStats = computeWaveEnemyStats(roomNum, isBossRoom, saga.order);

      if (isBossRoom) {
        const bossSlotIdx = Math.max(
          0,
          Math.min(saga.bossRoster.length - 1, Math.floor(roomNum / 10) - 1)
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
          x: ARENA_W / 2,
          y: 132,
          vx: 0,
          vy: 0,
          radius: 29,
          hp: waveStats.hp,
          maxHp: waveStats.hp,
          atk: waveStats.atk,
          behavior: 'boss',
          actionTimer: 1.15,
          telegraphKind: 'none',
          telegraphTimer: 0,
          telegraphMax: 0.88,
          targetX: ARENA_W / 2,
          targetY: ARENA_H / 2,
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
        });

        rs.bannerText = `👑 JEFE ${roomNum}/100: ${bossChar.name.toUpperCase()} · ${signature.moveName}`;
        rs.bannerTimer = 3.2;
        playRoomTowerSound('boss_warn', {
          charId: bossChar.id,
          anime: bossChar.anime,
        });
      } else {
        const enemyCount = waveStats.enemyCount;
        const spawnSlots = [
          { x: 86, y: 126 },
          { x: ARENA_W - 86, y: 126 },
          { x: ARENA_W / 2, y: 112 },
          { x: 74, y: 214 },
          { x: ARENA_W - 74, y: 214 },
          { x: ARENA_W / 2 - 64, y: 176 },
          { x: ARENA_W / 2 + 64, y: 176 },
          { x: ARENA_W / 2, y: 244 },
          { x: 118, y: 274 },
          { x: ARENA_W - 118, y: 274 },
        ];
        const behaviors: EnemyBehavior[] = ['chaser', 'shooter', 'dasher'];

        for (let i = 0; i < enemyCount; i += 1) {
          const picked =
            pool[(roomNum * 3 + i * 7 + saga.order) % pool.length] || CHARACTERS[0];
          const stageIdx = Math.min(
            picked.stages.length - 1,
            Math.floor(roomNum / 18)
          );
          const stageObj = picked.stages[stageIdx] || picked.stages[0];
          const rawPos = spawnSlots[i % spawnSlots.length];
          let sx = rawPos.x;
          let sy = rawPos.y;
          for (const obs of rs.obstacles) {
            if (obs.kind === 'stone') {
              const res = circleRectResolve(sx, sy, 18, obs);
              sx = res.x;
              sy = res.y;
            }
          }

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

          rs.enemies.push({
            id: nextEnemyIdRef.current++,
            charId: picked.id,
            name: picked.name,
            stageName: stageObj.phase,
            stageIndex: stageIdx,
            effectiveLevel: stageObj.levelReq,
            anime: picked.anime,
            levelDisplay: `Lv ${10 + roomNum + (saga.order - 1) * 15}`,
            auraColor: picked.auraColor,
            profile,
            signature,
            x: sx,
            y: sy,
            vx: 0,
            vy: 0,
            radius: 16,
            hp: waveStats.hp,
            maxHp: waveStats.hp,
            atk: waveStats.atk,
            behavior,
            actionTimer: 0.8 + i * 0.22,
            telegraphKind: 'none',
            telegraphTimer: 0,
            telegraphMax: 0.65,
            targetX: sx,
            targetY: sy,
            aoePoints: [],
            bossPhase2Triggered: false,
            walkPhase: i * 1.1,
            attackAnimTimer: 0,
            hitFlashTimer: 0,
            facingAngle: Math.PI / 2,
            burnTimer: 0,
            burnDps: 0,
            chillTimer: 0,
            poisonStacks: 0,
            poisonTimer: 0,
            poisonDps: 0,
          });
        }

        rs.bannerText = `Sala ${roomNum}/100 · ${theme.name}`;
        rs.bannerTimer = 2.0;
      }

      preloadBaseAssets(saga.id, roomNum);
      preloadImageUrls(
        rs.enemies.flatMap((e) =>
          getCharacterSpriteCandidates(
            e.charId,
            e.profile,
            e.behavior === 'boss',
            e.stageIndex,
            e.stageName,
            e.effectiveLevel
          ).slice(0, 2)
        )
      );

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

      setHudState((prev) => ({
        ...prev,
        sagaId: saga.id,
        room: roomNum,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: p.shieldCharges,
        portalOpen: false,
        enemiesLeft: rs.enemies.length,
        bossName: isBossRoom ? rs.enemies[0]?.name || '' : '',
        bossStage: isBossRoom ? rs.enemies[0]?.stageName || '' : '',
        bossMove: isBossRoom ? rs.enemies[0]?.signature.moveName || '' : '',
        bossHp: isBossRoom ? rs.enemies[0]?.hp || 0 : 0,
        bossMaxHp: isBossRoom ? rs.enemies[0]?.maxHp || 0 : 0,
        bossPhase2: false,
        bannerText: rs.bannerText,
      }));
    },
    [preloadBaseAssets, preloadImageUrls, resetPooledDomLayers]
  );

  // IMPORTANT CHECKPOINT RULE:
  // Starting ANY new run (whether Wave 1 or from a saved checkpoint 25/50/75/100)
  // ALWAYS resets temporary run boosts strictly to character/phase base values.
  // Passing checkpoints mid-run keeps boosts naturally inside playerRef.current!
  const startNewTowerRun = useCallback(
    (sagaIdArg = selectedSagaId, startWaveArg = 1) => {
      const saga = getSagaById(sagaIdArg);
      const startWave = Math.max(1, Math.min(TOTAL_WAVES_PER_SAGA, Math.floor(startWaveArg)));

      unlockPvpAudio();
      preloadBaseAssets(saga.id, startWave);
      clearInputs();
      enterImmersiveFullscreen(
        fullscreenRootRef.current ||
          (typeof document !== 'undefined' ? document.documentElement : null)
      );

      const u = userRef.current;
      const st = activeStageRef.current;
      const baseLv = getLevelInfo(u.xp).level;
      const startMaxHp = Math.round(180 + baseLv * 12 + (u.workoutsDone || 0) * 3);
      const startDmg = Math.round(18 + baseLv * 1.4 + st.stageIndex * 2.5);

      playerRef.current = createInitialPlayerRunState(startMaxHp, startDmg);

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

      roomStateRef.current.sagaId = saga.id;
      roomStateRef.current.startWave = startWave;
      roomStateRef.current.runSecondaryEarned = 0;
      roomStateRef.current.clearedRooms = 0;
      roomStateRef.current.bossesDefeatedThisRun = [];
      roomStateRef.current.antiCampStrikes = [];
      roomStateRef.current.antiCampCooldown = 0;
      runChestAwardedRef.current = false;
      setRunChest(null);
      setExitChestSummary(null);
      setSelectedSagaId(saga.id);
      setLastClearSummary(null);
      setLobbyDrawer('none');
      setScreen('PLAYING');
      spawnRoom(startWave, saga.id);
    },
    [clearInputs, enterImmersiveFullscreen, preloadBaseAssets, selectedSagaId, spawnRoom]
  );

  const handleRoomClearedTransition = useCallback(() => {
    const rs = roomStateRef.current;
    if (rs.roomHandledClear) return;
    rs.roomHandledClear = true;

    const p = playerRef.current;
    if (p.portalHealPct > 0 && p.hp > 0) {
      const portalHeal = Math.max(4, Math.round(p.maxHp * p.portalHealPct));
      p.hp = Math.min(p.maxHp, p.hp + portalHeal);
    }

    const clearedRoom = rs.room;
    const reward = onRoomClearedRef.current(clearedRoom, rs.sagaId);
    rs.clearedRooms += 1;
    rs.runSecondaryEarned += reward.totalSecondaryEarned;
    if (reward.isBossRoom) {
      rs.bossesDefeatedThisRun = [...rs.bossesDefeatedThisRun, clearedRoom];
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
    clearInputs();

    if (clearedRoom >= TOTAL_WAVES_PER_SAGA) {
      grantRunChestOnce(rs.clearedRooms, rs.sagaId, 'end');
      setRunReport({
        sagaId: rs.sagaId,
        startWave: rs.startWave,
        reachedRoom: clearedRoom,
        clearedRooms: rs.clearedRooms,
        secondaryEarned: rs.runSecondaryEarned,
        bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
      });
      setScreen('SAGA_VICTORY');
      return;
    }

    setUpgradeChoices(rollRunUpgradeChoices(playerRef.current, 3));
    setScreen('UPGRADE_PICK');
  }, [clearInputs, grantRunChestOnce]);

  const handlePickUpgrade = useCallback(
    (choice: RunUpgradeDef) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const p = playerRef.current;
      p.upgradeCounts[choice.id] = (p.upgradeCounts[choice.id] || 0) + 1;
      choice.apply(p);
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, roomStateRef.current.room + 1);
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
      const reward = onRoomClearedRef.current(rs.room, rs.sagaId);
      rs.clearedRooms += 1;
      rs.runSecondaryEarned += reward.totalSecondaryEarned;
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const nextRoom = Math.min(TOTAL_WAVES_PER_SAGA, rs.room + 1);
      setScreen('PLAYING');
      spawnRoom(nextRoom, rs.sagaId);
    },
    [spawnRoom]
  );

  const triggerDash = useCallback(() => {
    if (screenRef.current !== 'PLAYING') return;
    const p = playerRef.current;
    const rs = roomStateRef.current;
    if (p.dashCooldown > 0 || p.dashTimer > 0) return;

    unlockPvpAudio();
    let dx = 0;
    let dy = 0;
    if (joyRef.current.active) {
      dx = joyRef.current.dx;
      dy = joyRef.current.dy;
    } else {
      const keys = keysRef.current;
      if (keys.has('w') || keys.has('arrowup')) dy -= 1;
      if (keys.has('s') || keys.has('arrowdown')) dy += 1;
      if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
      if (keys.has('d') || keys.has('arrowright')) dx += 1;
    }
    const len = Math.hypot(dx, dy);
    if (len > 0.05) {
      p.dashDirX = dx / len;
      p.dashDirY = dy / len;
    } else {
      p.dashDirX = Math.cos(p.facingAngle);
      p.dashDirY = Math.sin(p.facingAngle);
    }
    p.dashTimer = 0.19 * p.dashDistanceMult;
    p.invulnTimer = Math.max(p.invulnTimer, 0.28);
    p.dashCooldown = Number((1.7 * p.dashCooldownMult).toFixed(2));
    p.stationaryTimer = 0;

    if (p.dashCritEnabled) {
      p.dashCritReady = true;
    }
    if (p.petDashSync && equippedPetRef.current) {
      petStateRef.current.cooldownTimer = Math.max(
        0.04,
        petStateRef.current.cooldownTimer - 0.7
      );
    }
    if (p.dashSlashDmg > 0) {
      const slashDmg = Math.max(10, Math.round(p.dashSlashDmg * p.damageMult));
      for (const e of rs.enemies) {
        if (Math.hypot(e.x - p.x, e.y - p.y) <= PLAYER_RADIUS + e.radius + 42) {
          e.hp = Math.max(0, e.hp - slashDmg);
          e.hitFlashTimer = 0.14;
          rs.floats.push({
            x: e.x,
            y: e.y - e.radius - 6,
            text: `⚔️ ${slashDmg}`,
            color: '#F43F5E',
            life: 0.6,
          });
        }
      }
    }

    playRoomTowerSound('dash', {
      charId: activeStageRef.current.char.id,
      anime: activeStageRef.current.char.anime,
    });
  }, []);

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
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (
        ['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(
          key
        )
      ) {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
        }
        keysRef.current.add(key);
      } else if (key === ' ' || key === 'shift') {
        if (screenRef.current === 'PLAYING') {
          e.preventDefault();
          triggerDash();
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
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      clearInputs();
    };
  }, [clearInputs, triggerDash]);

  useEffect(() => {
    if (screen === 'LOBBY') return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [screen]);

  useEffect(() => {
    return () => {
      exitImmersiveFullscreen();
      clearInputs();
    };
  }, [clearInputs, exitImmersiveFullscreen]);

  useEffect(() => {
    if (screen !== 'PLAYING') return;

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
        rs.particles.push({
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
      if (rs.particles.length > 96) {
        rs.particles.splice(0, rs.particles.length - 96);
      }
    };

    const applyElementalToEnemy = (
      e: RoomEnemy,
      effect: PetElementEffect | undefined,
      fromPlayerShot: boolean,
      hitDmg: number
    ) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      const effDmgScale = p.baseDmg * p.damageMult;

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
      const triggerChain =
        (fromPlayerShot && p.chainLightningLevel > 0 && p.hitCounter % 3 === 0) ||
        (effect === 'shock' && Math.random() < 0.45);
      if (triggerChain) {
        let chainTarget: RoomEnemy | null = null;
        let minChainDist = 148;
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
            Math.round(hitDmg * (0.42 + p.chainLightningLevel * 0.12))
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

    const damagePlayer = (rawDmg: number, bypassShield = false, labelOverride?: string) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      if (p.invulnTimer > 0 || screenRef.current !== 'PLAYING') return;

      if (!bypassShield && p.dodgeChance > 0 && Math.random() < p.dodgeChance) {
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

      if (!bypassShield && p.shieldCharges > 0) {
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

      const dmg = Math.max(3, Math.round(rawDmg * (1 - p.damageReduction)));
      p.hp = Math.max(0, p.hp - dmg);
      p.invulnTimer = 0.68;
      p.hitFlashTimer = 0.16;
      rs.shakeTimer = 0.2;
      rs.floats.push({
        x: p.x,
        y: p.y - 24,
        text: labelOverride ? `${labelOverride} -${dmg}` : `-${dmg}`,
        color: '#EF4444',
        life: 0.75,
      });
      spawnParticles(p.x, p.y, '#EF4444', 10, 140);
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
        setRunReport({
          sagaId: rs.sagaId,
          startWave: rs.startWave,
          reachedRoom: rs.room,
          clearedRooms: rs.clearedRooms,
          secondaryEarned: rs.runSecondaryEarned,
          bossesDefeatedThisRun: [...rs.bossesDefeatedThisRun],
        });
        setScreen('GAME_OVER');
      }
    };

    const stepSimulation = (dt: number) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(rs.room, rs.sagaId);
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
      if (rs.antiCampCooldown > 0) {
        rs.antiCampCooldown = Math.max(0, rs.antiCampCooldown - dt);
      }
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.lavaBurnTimer > 0) p.lavaBurnTimer = Math.max(0, p.lavaBurnTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      if (p.tacticalBuffTimer > 0) {
        p.tacticalBuffTimer = Math.max(0, p.tacticalBuffTimer - dt);
      }
      if (p.roomOpeningTimer > 0) {
        p.roomOpeningTimer = Math.max(0, p.roomOpeningTimer - dt);
      }

      // Terrain checks under player (water slows unless mastered, lava burns unless dashing)
      let inWater = false;
      let inLava = false;
      for (const obs of rs.obstacles) {
        if (obs.kind === 'water' && circleIntersectsRect(p.x, p.y + 8, 8, obs)) {
          inWater = true;
        } else if (obs.kind === 'lava' && circleIntersectsRect(p.x, p.y + 8, 8, obs)) {
          inLava = true;
        }
      }

      if (inLava && p.dashTimer <= 0 && p.lavaBurnTimer <= 0) {
        p.lavaBurnTimer = 0.95 + p.lavaResist * 0.5;
        const lavaDmg = Math.max(
          5,
          Math.round(p.maxHp * 0.085 * (1 - p.lavaResist))
        );
        damagePlayer(lavaDmg, true, '🔥 LAVA');
      }

      // 1. Player Movement
      let moveX = 0;
      let moveY = 0;
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.vx = p.dashDirX * 445;
        p.vy = p.dashDirY * 445;
      } else {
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
        const terrainSpeedMult = inWater ? (p.waterMastery ? 1.08 : 0.68) : 1.0;
        const buffSpeedMult =
          (p.tacticalBuffTimer > 0 ? 1.16 : 1) *
          (p.roomOpeningTimer > 0 && p.roomOpeningBoost > 0
            ? 1 + 0.12 * p.roomOpeningBoost
            : 1);
        const effSpeed = Math.min(285, p.moveSpeed * buffSpeedMult);
        p.vx = moveX * effSpeed * terrainSpeedMult;
        p.vy = moveY * effSpeed * terrainSpeedMult;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      p.x = Math.max(
        WALL_PAD + PLAYER_RADIUS,
        Math.min(ARENA_W - WALL_PAD - PLAYER_RADIUS, p.x)
      );
      p.y = Math.max(
        WALL_TOP + PLAYER_RADIUS,
        Math.min(ARENA_H - WALL_PAD - PLAYER_RADIUS, p.y)
      );
      for (const obs of rs.obstacles) {
        if (obs.kind !== 'stone') continue;
        const res = circleRectResolve(p.x, p.y, PLAYER_RADIUS, obs);
        p.x = res.x;
        p.y = res.y;
      }

      const playerSpeed = Math.hypot(p.vx, p.vy);
      p.isMoving = playerSpeed > 10;
      if (p.isMoving) {
        p.facingAngle = Math.atan2(p.vy, p.vx);
        p.walkPhase += dt * (inWater ? 9 : 13);
        p.stationaryTimer = Math.max(0, p.stationaryTimer - dt * 0.85);
        if (inWater && Math.random() < 0.25) {
          spawnParticles(p.x, p.y + 10, '#BAE6FD', 2, 35);
        }
      } else if (rs.enemies.length > 0 && !rs.portalOpen && p.dashTimer <= 0) {
        p.stationaryTimer += dt;
      }

      // 1b. Anti-Camping Tactical Hazard Strikes (>1.5s stationary triggers direct strike)
      if (
        rs.enemies.length > 0 &&
        !rs.portalOpen &&
        p.stationaryTimer >= 1.5 &&
        rs.antiCampCooldown <= 0
      ) {
        const refAtk =
          rs.enemies[0]?.atk ||
          Math.round(17 + rs.room * 1.85 + Math.pow(rs.room, 1.08) * 0.48);
        const strikeDmg = Math.max(14, Math.round(refAtk * 1.25));
        rs.antiCampStrikes.push({
          id: nextEnemyIdRef.current++,
          x: p.x,
          y: p.y,
          r: 44,
          timer: 0.55,
          maxTimer: 0.55,
          damage: strikeDmg,
          color: '#F43F5E',
        });
        if (rs.room >= 10) {
          const flankX = Math.max(
            WALL_PAD + 36,
            Math.min(ARENA_W - WALL_PAD - 36, p.x + (Math.random() > 0.5 ? 52 : -52))
          );
          const flankY = Math.max(
            WALL_TOP + 40,
            Math.min(ARENA_H - WALL_PAD - 36, p.y - 24)
          );
          rs.antiCampStrikes.push({
            id: nextEnemyIdRef.current++,
            x: flankX,
            y: flankY,
            r: 36,
            timer: 0.6,
            maxTimer: 0.6,
            damage: Math.round(strikeDmg * 0.92),
            color: '#FB923C',
          });
        }
        p.stationaryTimer = 0.45;
        rs.antiCampCooldown = Math.max(0.75, 1.25 - rs.room * 0.01);
        spawnParticles(p.x, p.y, '#F43F5E', 6, 75);
      }

      if (rs.antiCampStrikes.length > 0) {
        const activeStrikes: ArenaHazardTelegraph[] = [];
        for (const st of rs.antiCampStrikes) {
          st.timer -= dt;
          if (st.timer <= 0) {
            spawnParticles(st.x, st.y, st.color, 12, 135);
            if (Math.hypot(p.x - st.x, p.y - st.y) <= st.r + PLAYER_RADIUS * 0.65) {
              damagePlayer(st.damage, false, '⚠️ ZONA');
            }
          } else {
            activeStrikes.push(st);
          }
        }
        rs.antiCampStrikes = activeStrikes;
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
              e.hitFlashTimer = 0.12;
              if (d > 1 && e.behavior !== 'boss') {
                e.x += (dx / d) * 18;
                e.y += (dy / d) * 18;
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

      // 2. Archero Auto-Attack using Player's Equipped Technique
      let nearestEnemy: RoomEnemy | null = null;
      let nearestDist = Infinity;
      for (const e of rs.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestEnemy = e;
        }
      }

      if (!p.isMoving && nearestEnemy) {
        p.facingAngle = Math.atan2(nearestEnemy.y - p.y, nearestEnemy.x - p.x);
        p.attackTimer -= dt;
        if (p.attackTimer <= 0) {
          const effAttackRate = Math.min(
            RUN_CAPS.maxAttackRate,
            p.attackRate *
              (p.tacticalBuffTimer > 0 ? 1.1 : 1) *
              (p.roomOpeningTimer > 0 && p.roomOpeningBoost > 0
                ? 1 + 0.08 * p.roomOpeningBoost
                : 1)
          );
          p.attackTimer = Math.max(
            HARD_MIN_SHOT_COOLDOWN,
            projVis.cooldownMult / Math.max(0.5, effAttackRate)
          );
          p.attackAnimTimer = 0.18;
          const count = Math.min(RUN_CAPS.maxMultiShot, p.multiShot);
          const spread = 0.16;
          const baseAngle = p.facingAngle;
          const forcedDashCrit = p.dashCritReady;
          p.dashCritReady = false;
          const isCrit = forcedDashCrit || Math.random() < p.critChance;
          const dmg = Math.round(
            p.baseDmg * p.damageMult * projVis.damageMult * (isCrit ? p.critMult : 1)
          );
          const projSpeed = 405 * projVis.speedMult * p.projSpeedMult;
          let spawnedInBurst = 0;

          for (let i = 0; i < count; i += 1) {
            if (spawnedInBurst >= MAX_PROJECTILES_PER_BURST) break;
            spawnedInBurst += 1;
            const offset = (i - (count - 1) / 2) * spread;
            const ang = baseAngle + offset;
            rs.projectiles.push({
              fromPlayer: true,
              fromPet: false,
              x: p.x + Math.cos(ang) * 16,
              y: p.y + Math.sin(ang) * 16,
              vx: Math.cos(ang) * projSpeed,
              vy: Math.sin(ang) * projSpeed,
              radius: (isCrit ? 6.5 : 5.2) + projVis.radiusBonus,
              damage: dmg,
              style: projVis.style,
              color: isCrit ? '#FACC15' : projVis.color,
              coreColor: projVis.coreColor,
              pierceLeft: Math.min(RUN_CAPS.maxPierce, p.pierce),
              bounceLeft: Math.min(RUN_CAPS.maxBounce, p.bounce),
              hitEnemyIds: new Set(),
              isCrit,
              life: 2.5,
            });
          }

          if (p.rearShot > 0 && spawnedInBurst < MAX_PROJECTILES_PER_BURST) {
            spawnedInBurst += 1;
            const ang = baseAngle + Math.PI;
            rs.projectiles.push({
              fromPlayer: true,
              fromPet: false,
              x: p.x + Math.cos(ang) * 14,
              y: p.y + Math.sin(ang) * 14,
              vx: Math.cos(ang) * projSpeed,
              vy: Math.sin(ang) * projSpeed,
              radius: 4.8 + projVis.radiusBonus * 0.6,
              damage: Math.max(5, Math.round(dmg * 0.6)),
              style: projVis.style,
              color: projVis.color,
              coreColor: projVis.coreColor,
              pierceLeft: 0,
              bounceLeft: 0,
              hitEnemyIds: new Set(),
              isCrit,
              life: 2.0,
            });
          }

          if (p.sideShot > 0 && spawnedInBurst < MAX_PROJECTILES_PER_BURST) {
            for (const delta of [-Math.PI / 2, Math.PI / 2]) {
              if (spawnedInBurst >= MAX_PROJECTILES_PER_BURST) break;
              spawnedInBurst += 1;
              const ang = baseAngle + delta;
              rs.projectiles.push({
                fromPlayer: true,
                fromPet: false,
                x: p.x + Math.cos(ang) * 14,
                y: p.y + Math.sin(ang) * 14,
                vx: Math.cos(ang) * projSpeed,
                vy: Math.sin(ang) * projSpeed,
                radius: 4.5 + projVis.radiusBonus * 0.6,
                damage: Math.max(5, Math.round(dmg * 0.45)),
                style: projVis.style,
                color: projVis.color,
                coreColor: projVis.coreColor,
                pierceLeft: 0,
                bounceLeft: 0,
                hitEnemyIds: new Set(),
                isCrit,
                life: 2.0,
              });
            }
          }

          playRoomTowerSound('shot', actorMeta);
        }
      } else {
        // Count down shot cooldown normally while moving without stutter-step exploit
        p.attackTimer = Math.max(0.12, p.attackTimer - dt);
      }

      // 2b. Equipped Mini Pet (Pokémon, Digimon, Bakugan) Orbital & Combat Ability
      const activePet = equippedPetRef.current;
      const petRt = petStateRef.current;
      if (petRt.castFlashTimer > 0) {
        petRt.castFlashTimer = Math.max(0, petRt.castFlashTimer - dt);
      }
      if (petRt.shockwaveTimer > 0) {
        petRt.shockwaveTimer = Math.max(0, petRt.shockwaveTimer - dt);
      }

      if (activePet) {
        petRt.angle += dt * activePet.orbitSpeed;
        const targetPetX = p.x + Math.cos(petRt.angle) * activePet.orbitRadius;
        const targetPetY = p.y + Math.sin(petRt.angle) * activePet.orbitRadius * 0.7;
        const followRate = Math.min(1, dt * 11);
        petRt.x += (targetPetX - petRt.x) * followRate;
        petRt.y += (targetPetY - petRt.y) * followRate;

        if (rs.enemies.length > 0) {
          const petPowerMult = 1 + p.petPowerBonus;
          const petCd = activePet.cooldownSec * p.petCooldownMult;
          petRt.cooldownTimer -= dt;
          if (petRt.cooldownTimer <= 0) {
            if (activePet.abilityKind === 'projectile' && nearestEnemy) {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.24;
              const baseAng = Math.atan2(nearestEnemy.y - petRt.y, nearestEnemy.x - petRt.x);
              const shotCount = activePet.shotCount || (activePet.id === 'pet_drago_orb' ? 2 : 1);
              const pierceCount = activePet.pierceCount ?? (activePet.id === 'pet_ignisaur' ? 1 : 0);
              const petDmg = Math.max(
                7,
                Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
              );
              const projStyle: ProjectileVisualStyle =
                activePet.elementEffect === 'shock'
                  ? 'lightning_spear'
                  : activePet.elementEffect === 'burn'
                  ? 'flame_arc'
                  : 'meteor_orb';
              for (let s = 0; s < shotCount; s += 1) {
                const ang = baseAng + (s - (shotCount - 1) / 2) * 0.14;
                rs.projectiles.push({
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 395,
                  vy: Math.sin(ang) * 395,
                  radius: 5.2,
                  damage: petDmg,
                  style: projStyle,
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: pierceCount,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 2.0,
                });
              }
              spawnParticles(petRt.x, petRt.y, activePet.accentColor, 5, 85);
              playRoomTowerSound('pet');
            } else if (activePet.abilityKind === 'shockwave') {
              const closeEnemy = rs.enemies.some(
                (e) => Math.hypot(e.x - p.x, e.y - p.y) <= 165
              );
              if (closeEnemy || activePet.id === 'pet_hydra_orb' || activePet.id === 'pet_mewpsy') {
                petRt.cooldownTimer = petCd;
                petRt.castFlashTimer = 0.3;
                petRt.shockwaveTimer = 0.4;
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
                  if (d <= 128) {
                    e.hp = Math.max(0, e.hp - waveDmg);
                    e.hitFlashTimer = 0.14;
                    applyElementalToEnemy(e, activePet.elementEffect, false, waveDmg);
                    if (d > 1 && e.behavior !== 'boss') {
                      e.x += (dx / d) * 14;
                      e.y += (dy / d) * 14;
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
                  nearestEnemy
                ) {
                  const ang = Math.atan2(nearestEnemy.y - petRt.y, nearestEnemy.x - petRt.x);
                  rs.projectiles.push({
                    fromPlayer: true,
                    fromPet: true,
                    elementEffect: activePet.elementEffect,
                    x: petRt.x,
                    y: petRt.y,
                    vx: Math.cos(ang) * 380,
                    vy: Math.sin(ang) * 380,
                    radius: 6,
                    damage: Math.round(waveDmg * 0.65),
                    style: 'meteor_orb',
                    color: activePet.accentColor,
                    coreColor: activePet.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    life: 2.0,
                  });
                }
                spawnParticles(petRt.x, petRt.y, activePet.accentColor, 10, 120);
                playRoomTowerSound('pet');
              } else {
                petRt.cooldownTimer = 0.3;
              }
            } else if (activePet.abilityKind === 'shield_pulse') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.3;
              petRt.shockwaveTimer = 0.42;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;

              const healAmt = Math.max(
                6,
                Math.round(p.maxHp * activePet.powerFactor * petPowerMult)
              );
              p.hp = Math.min(p.maxHp, p.hp + healAmt);
              const maxShields = Math.max(2, p.shieldPerRoomCap + 1);
              if (p.shieldCharges < maxShields) {
                p.shieldCharges += 1;
              }
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: `🐾 +${healAmt} HP 🛡️`,
                color: '#38BDF8',
                life: 0.85,
              });
              spawnParticles(p.x, p.y, '#38BDF8', 10, 110);
              playRoomTowerSound('pet');
            } else if (activePet.abilityKind === 'tactical_aura') {
              petRt.cooldownTimer = petCd;
              petRt.castFlashTimer = 0.28;
              petRt.shockwaveTimer = 0.38;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;
              p.tacticalBuffTimer = 2.6;
              p.dashCooldown = Math.max(0, p.dashCooldown - 0.55);

              if (nearestEnemy) {
                const ang = Math.atan2(nearestEnemy.y - petRt.y, nearestEnemy.x - petRt.x);
                const tacDmg = Math.max(
                  9,
                  Math.round(p.baseDmg * p.damageMult * activePet.powerFactor * petPowerMult)
                );
                rs.projectiles.push({
                  fromPlayer: true,
                  fromPet: true,
                  elementEffect: activePet.elementEffect,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 405,
                  vy: Math.sin(ang) * 405,
                  radius: 5.5,
                  damage: tacDmg,
                  style: 'ki_beam',
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 2.0,
                });
              }
              rs.floats.push({
                x: p.x,
                y: p.y - 26,
                text: '🐾 +VELOCIDAD',
                color: activePet.accentColor,
                life: 0.75,
              });
              spawnParticles(p.x, p.y, activePet.accentColor, 8, 105);
              playRoomTowerSound('pet');
            }
          }
        }
      }

      // 3. Enemies & Bosses (Wave 3+ Tactical Pressure + Predictive Shots + Status Effects)
      for (const e of rs.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);

        if (e.burnTimer > 0) {
          e.burnTimer = Math.max(0, e.burnTimer - dt);
          e.hp = Math.max(0, e.hp - e.burnDps * dt);
          if (Math.random() < 0.18) spawnParticles(e.x, e.y - 6, '#F97316', 1, 35);
        }
        if (e.chillTimer > 0) {
          e.chillTimer = Math.max(0, e.chillTimer - dt);
        }
        if (e.poisonTimer > 0) {
          e.poisonTimer = Math.max(0, e.poisonTimer - dt);
          e.hp = Math.max(0, e.hp - e.poisonDps * Math.max(1, e.poisonStacks) * dt);
          if (Math.random() < 0.16) spawnParticles(e.x, e.y - 6, '#A855F7', 1, 32);
          if (e.poisonTimer <= 0) e.poisonStacks = 0;
        }
        if (e.hp <= 0) continue;

        const chillMult = e.chillTimer > 0 ? (p.chillLevel >= 2 ? 0.65 : 0.76) : 1.0;

        const toPlayerX = p.x - e.x;
        const toPlayerY = p.y - e.y;
        const distToPlayer = Math.max(1, Math.hypot(toPlayerX, toPlayerY));
        const dirX = toPlayerX / distToPlayer;
        const dirY = toPlayerY / distToPlayer;
        e.facingAngle = Math.atan2(dirY, dirX);

        if (
          e.behavior === 'boss' &&
          !e.bossPhase2Triggered &&
          e.hp <= e.maxHp * 0.5
        ) {
          e.bossPhase2Triggered = true;
          rs.bannerText = `⚡ ${e.name.toUpperCase()} FASE 2: ¡${e.signature.moveName}!`;
          rs.bannerTimer = 2.6;
          rs.shakeTimer = 0.28;
          spawnParticles(e.x, e.y, '#EF4444', 20, 185);
          playRoomTowerSound('boss_phase2', { charId: e.charId, anime: e.anime });
        }

        if (e.telegraphKind !== 'none') {
          e.telegraphTimer -= dt;
          if (e.telegraphTimer <= 0) {
            e.attackAnimTimer = 0.22;
            const sig = e.signature;
            if (e.telegraphKind === 'dash_strike') {
              const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const dashSpd = (e.behavior === 'boss' ? 350 : 310) * chillMult;
              e.vx = Math.cos(ang) * dashSpd;
              e.vy = Math.sin(ang) * dashSpd;
              if (e.behavior === 'dasher' && rs.room >= 10) {
                for (const dAng of [-0.28, 0, 0.28]) {
                  const a = ang + dAng;
                  const spdSpark = 185 * theme.projSpeedMult;
                  rs.projectiles.push({
                    fromPlayer: false,
                    x: e.x,
                    y: e.y,
                    vx: Math.cos(a) * spdSpark,
                    vy: Math.sin(a) * spdSpark,
                    radius: 5,
                    damage: Math.round(e.atk * 0.85),
                    style: sig.style,
                    color: sig.primaryColor,
                    coreColor: sig.secondaryColor,
                    pierceLeft: 0,
                    bounceLeft: 0,
                    hitEnemyIds: new Set(),
                    life: 2.8,
                  });
                }
              }
              e.actionTimer =
                e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.78 : 1.05) : 1.25;
            } else if (e.telegraphKind === 'beam_line') {
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const burstCount = e.behavior === 'boss' ? (e.bossPhase2Triggered ? 5 : 3) : 1;
              const spd = (e.behavior === 'boss' ? 275 : 225) * theme.projSpeedMult;
              for (let b = 0; b < burstCount; b += 1) {
                const a = baseAng + (b - (burstCount - 1) / 2) * 0.14;
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: e.behavior === 'boss' ? 7.5 : 6,
                  damage: e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 3.6,
                });
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.actionTimer =
                e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.82 : 1.1) : 1.5;
            } else if (e.telegraphKind === 'radial_orbs' || e.telegraphKind === 'slash_fan') {
              const isFan = e.telegraphKind === 'slash_fan';
              const count = isFan
                ? e.bossPhase2Triggered
                  ? 7
                  : 5
                : e.bossPhase2Triggered
                ? 12
                : 8;
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const spd = (e.bossPhase2Triggered ? 235 : 200) * theme.projSpeedMult;
              for (let k = 0; k < count; k += 1) {
                const a = isFan
                  ? baseAng + (k - (count - 1) / 2) * 0.21
                  : baseAng + (Math.PI * 2 * k) / count;
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spd,
                  vy: Math.sin(a) * spd,
                  radius: e.behavior === 'boss' ? 7 : 5.5,
                  damage: e.atk,
                  style: sig.style,
                  color: sig.primaryColor,
                  coreColor: sig.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 3.6,
                });
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.actionTimer = e.bossPhase2Triggered ? 0.82 : 1.15;
            } else if (e.telegraphKind === 'aoe_blast') {
              for (const zone of e.aoePoints) {
                spawnParticles(zone.x, zone.y, sig.primaryColor, 14, 140);
                if (
                  Math.hypot(p.x - zone.x, p.y - zone.y) <=
                  zone.r + PLAYER_RADIUS * 0.7
                ) {
                  damagePlayer(e.atk * 1.25);
                }
              }
              playRoomTowerSound('hit', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.actionTimer = e.bossPhase2Triggered ? 0.88 : 1.15;
            }
            e.telegraphKind = 'none';
            e.aoePoints = [];
          } else {
            e.vx *= 0.84;
            e.vy *= 0.84;
          }
        } else {
          const campPressure = p.stationaryTimer >= 1.0 ? 1.35 : 1.0;
          e.actionTimer -= dt * campPressure;
          if (e.behavior === 'chaser') {
            const spd = (82 + Math.min(58, rs.room * 1.5)) * theme.enemySpeedMult * chillMult;
            const weave = Math.sin(rs.animTime * 3.2 + e.id) * 0.32;
            e.vx = (dirX - dirY * weave) * spd;
            e.vy = (dirY + dirX * weave) * spd;
            if (rs.room >= 3 && e.actionTimer <= 0 && distToPlayer < 245) {
              e.actionTimer = Math.max(1.35, 2.5 - rs.room * 0.02);
              e.attackAnimTimer = 0.14;
              const spdBolt = (182 + Math.min(55, rs.room * 1.2)) * theme.projSpeedMult;
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              rs.projectiles.push({
                fromPlayer: false,
                x: e.x,
                y: e.y,
                vx: Math.cos(ang) * spdBolt,
                vy: Math.sin(ang) * spdBolt,
                radius: 5,
                damage: Math.round(e.atk * 0.85),
                style: e.signature.style,
                color: e.signature.primaryColor,
                coreColor: e.signature.secondaryColor,
                pierceLeft: 0,
                bounceLeft: 0,
                hitEnemyIds: new Set(),
                life: 2.8,
              });
            }
          } else if (e.behavior === 'shooter') {
            const desiredDist = 185;
            const spd = 62 * theme.enemySpeedMult * chillMult;
            if (distToPlayer < desiredDist - 25) {
              e.vx = -dirX * spd;
              e.vy = -dirY * spd;
            } else if (distToPlayer > desiredDist + 30) {
              e.vx = dirX * spd;
              e.vy = dirY * spd;
            } else {
              e.vx = -dirY * spd * 0.72;
              e.vy = dirX * spd * 0.72;
            }
            if (e.actionTimer <= 0) {
              e.actionTimer = Math.max(0.85, 1.58 - rs.room * 0.015);
              e.attackAnimTimer = 0.16;
              const spdProj = (205 + Math.min(82, rs.room * 1.55)) * theme.projSpeedMult;
              const leadT = Math.min(0.45, (distToPlayer / Math.max(80, spdProj)) * 0.55);
              const aimX = p.x + p.vx * leadT;
              const aimY = p.y + p.vy * leadT;
              const ang = Math.atan2(aimY - e.y, aimX - e.x);
              const shots = rs.room >= 24 ? 3 : rs.room >= 8 ? 2 : 1;
              for (let s = 0; s < shots; s += 1) {
                const a = ang + (s - (shots - 1) / 2) * 0.18;
                rs.projectiles.push({
                  fromPlayer: false,
                  x: e.x,
                  y: e.y,
                  vx: Math.cos(a) * spdProj,
                  vy: Math.sin(a) * spdProj,
                  radius: 5.8,
                  damage: e.atk,
                  style: e.signature.style,
                  color: e.signature.primaryColor,
                  coreColor: e.signature.secondaryColor,
                  pierceLeft: 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 3.6,
                });
              }
            }
          } else if (e.behavior === 'dasher') {
            if (e.actionTimer <= 0) {
              e.telegraphKind = 'dash_strike';
              e.telegraphMax = 0.48;
              e.telegraphTimer = 0.48;
              e.targetX = p.x + p.vx * 0.2;
              e.targetY = p.y + p.vy * 0.2;
            } else {
              const chaseSpd = 46 * chillMult;
              e.vx = e.vx * 0.92 + dirX * chaseSpd * dt * 10;
              e.vy = e.vy * 0.92 + dirY * chaseSpd * dt * 10;
            }
          } else if (e.behavior === 'boss') {
            const spd = (e.bossPhase2Triggered ? 88 : 64) * theme.enemySpeedMult * chillMult;
            e.vx = e.vx * 0.9 + dirX * spd * 0.1;
            e.vy = e.vy * 0.9 + dirY * spd * 0.1;
            if (e.actionTimer <= 0) {
              const patterns: EnemyTelegraphPattern[] = [
                e.signature.telegraph,
                'radial_orbs',
                'aoe_blast',
                'dash_strike',
                'slash_fan',
              ];
              const chosen =
                p.stationaryTimer >= 1.0
                  ? Math.random() < 0.65
                    ? 'aoe_blast'
                    : 'dash_strike'
                  : patterns[Math.floor(Math.random() * patterns.length)];
              e.telegraphKind = chosen;
              e.telegraphMax =
                chosen === 'dash_strike'
                  ? e.bossPhase2Triggered
                    ? 0.52
                    : 0.66
                  : e.bossPhase2Triggered
                  ? 0.64
                  : 0.8;
              e.telegraphTimer = e.telegraphMax;
              e.targetX = p.x + p.vx * 0.22;
              e.targetY = p.y + p.vy * 0.22;

              if (chosen === 'aoe_blast') {
                e.aoePoints = [
                  { x: p.x, y: p.y, r: 44 },
                  {
                    x: Math.max(
                      60,
                      Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? 76 : -76))
                    ),
                    y: Math.max(92, Math.min(ARENA_H - 76, p.y - 50)),
                    r: 38,
                  },
                  ...(e.bossPhase2Triggered
                    ? [
                        {
                          x: Math.max(60, Math.min(ARENA_W - 60, p.x)),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 60)),
                          r: 36,
                        },
                      ]
                    : []),
                ];
              }
              playRoomTowerSound('boss_warn', { charId: e.charId, anime: e.anime });
            }
          }
        }

        let enemyInWater = false;
        for (const obs of rs.obstacles) {
          if (obs.kind === 'water' && circleIntersectsRect(e.x, e.y + 6, 8, obs)) {
            enemyInWater = true;
            break;
          }
        }
        const enemyMoveMult = enemyInWater ? 0.75 : 1;

        e.x += e.vx * enemyMoveMult * dt;
        e.y += e.vy * enemyMoveMult * dt;
        e.x = Math.max(
          WALL_PAD + e.radius,
          Math.min(ARENA_W - WALL_PAD - e.radius, e.x)
        );
        e.y = Math.max(
          WALL_TOP + e.radius,
          Math.min(ARENA_H - WALL_PAD - e.radius, e.y)
        );
        for (const obs of rs.obstacles) {
          if (obs.kind !== 'stone') continue;
          const res = circleRectResolve(e.x, e.y, e.radius, obs);
          e.x = res.x;
          e.y = res.y;
        }

        if (Math.hypot(e.vx, e.vy) > 10) {
          e.walkPhase += dt * 10;
        }

        if (Math.hypot(p.x - e.x, p.y - e.y) < PLAYER_RADIUS + e.radius - 2) {
          damagePlayer(e.atk);
        }
      }

      // 4. Projectiles update & collisions
      const survivingProj: RoomProjectile[] = [];
      for (const proj of rs.projectiles) {
        proj.x += proj.vx * dt;
        proj.y += proj.vy * dt;
        proj.life -= dt;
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

        if (
          rs.obstacles.some(
            (o) => o.kind === 'stone' && pointInRect(proj.x, proj.y, o)
          )
        ) {
          spawnParticles(proj.x, proj.y, proj.color, 4, 70);
          continue;
        }

        if (proj.fromPlayer) {
          let consumed = false;
          for (const e of rs.enemies) {
            if (proj.hitEnemyIds.has(e.id)) continue;
            if (Math.hypot(proj.x - e.x, proj.y - e.y) <= proj.radius + e.radius) {
              proj.hitEnemyIds.add(e.id);
              let hitDmg = proj.damage;
              let hitCrit = Boolean(proj.isCrit);

              if (!proj.fromPet && e.behavior === 'boss' && p.bossSlayerBonus > 0) {
                hitDmg = Math.round(hitDmg * (1 + p.bossSlayerBonus));
              }
              if (!proj.fromPet && !hitCrit && p.ambushCrit && e.hp > e.maxHp * 0.85) {
                hitCrit = true;
                hitDmg = Math.round(hitDmg * p.critMult);
              }
              if (e.poisonStacks > 0) {
                hitDmg = Math.round(hitDmg * (1 + e.poisonStacks * 0.08));
              }

              e.hp = Math.max(0, e.hp - hitDmg);
              e.hitFlashTimer = 0.12;
              applyElementalToEnemy(e, proj.elementEffect, !proj.fromPet, hitDmg);

              if (!proj.fromPet && p.knockbackBonus > 0 && e.behavior !== 'boss') {
                const spdMag = Math.max(1, Math.hypot(proj.vx, proj.vy));
                e.x += (proj.vx / spdMag) * p.knockbackBonus;
                e.y += (proj.vy / spdMag) * p.knockbackBonus;
              }

              rs.floats.push({
                x: e.x + (Math.random() * 14 - 7),
                y: e.y - e.radius - 8,
                text: hitCrit ? `CRIT ${hitDmg}!` : `${hitDmg}`,
                color: hitCrit ? '#FACC15' : '#F8FAFC',
                life: 0.55,
              });
              spawnParticles(proj.x, proj.y, proj.color, 6, 110);
              playRoomTowerSound('hit', actorMeta);

              if (proj.pierceLeft > 0) {
                proj.pierceLeft -= 1;
                proj.damage = Math.max(5, Math.round(proj.damage * 0.6));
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
      rs.projectiles = survivingProj;

      const remainingEnemies: RoomEnemy[] = [];
      for (const e of rs.enemies) {
        if (e.hp <= 0) {
          spawnParticles(
            e.x,
            e.y,
            e.auraColor || '#FACC15',
            e.behavior === 'boss' ? 24 : 11,
            165
          );
          if (p.vampiricHeal > 0) {
            p.hp = Math.min(p.maxHp, p.hp + p.vampiricHeal);
          }
          if (p.killBlastLevel > 0) {
            const blastDmg = Math.max(
              10,
              Math.round(p.baseDmg * p.damageMult * (0.34 + p.killBlastLevel * 0.2))
            );
            for (const other of rs.enemies) {
              if (other.id !== e.id && other.hp > 0) {
                if (Math.hypot(other.x - e.x, other.y - e.y) <= 92) {
                  other.hp = Math.max(0, other.hp - blastDmg);
                  other.hitFlashTimer = 0.14;
                  rs.floats.push({
                    x: other.x,
                    y: other.y - other.radius - 6,
                    text: `💣 ${blastDmg}`,
                    color: '#FB7185',
                    life: 0.55,
                  });
                }
              }
            }
            spawnParticles(e.x, e.y, '#FB7185', 10, 130);
          }
        } else {
          remainingEnemies.push(e);
        }
      }
      rs.enemies = remainingEnemies.filter((e) => e.hp > 0);

      if (rs.enemies.length === 0 && !rs.portalOpen) {
        rs.portalOpen = true;
        rs.projectiles = [];
        rs.antiCampStrikes = [];
        rs.bannerText = '¡Sala Limpia! Cruza el portal superior';
        rs.bannerTimer = 3.0;
        playRoomTowerSound('room_clear', actorMeta);
      }

      if (rs.portalOpen) {
        const portalDist = Math.hypot(p.x - ARENA_W / 2, p.y - (WALL_TOP + 10));
        if (portalDist <= 36) {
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
        fl.y -= 28 * dt;
        fl.life -= dt;
        return fl.life > 0;
      });
    };

    const renderArenaDom = () => {
      const reg = domRegistryRef.current;
      const root = reg.stageRoot;
      const playfield = reg.playfield;
      if (!root || !playfield) return;

      const vpW = Math.max(
        320,
        Math.round(
          root.clientWidth ||
            (typeof window !== 'undefined' ? window.innerWidth : ARENA_W)
        )
      );
      const vpH = Math.max(
        480,
        Math.round(
          root.clientHeight ||
            (typeof window !== 'undefined' ? window.innerHeight : ARENA_H)
        )
      );
      const hudRect = hudHeaderRef.current?.getBoundingClientRect();
      const topInset = hudRect ? Math.min(136, Math.ceil(hudRect.height + 2)) : 92;
      const availH = Math.max(300, vpH - topInset - 8);
      const scale = Math.min(vpW / ARENA_W, availH / ARENA_H);
      const drawW = ARENA_W * scale;
      const drawH = ARENA_H * scale;
      const offsetX = (vpW - drawW) / 2;
      const offsetY = topInset + (availH - drawH) / 2;
      viewportTransformRef.current = { vpW, vpH, scale, offsetX, offsetY };

      const rs = roomStateRef.current;
      const p = playerRef.current;
      const shakeX = rs.shakeTimer > 0 ? (Math.random() - 0.5) * 5 : 0;
      const shakeY = rs.shakeTimer > 0 ? (Math.random() - 0.5) * 5 : 0;

      playfield.style.transform = `translate3d(${(offsetX + shakeX).toFixed(2)}px, ${(
        offsetY + shakeY
      ).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

      // 1. Player Chibi Figurine (60fps Imperative CSS Transforms)
      const pNodes = reg.player;
      if (pNodes.container) {
        pNodes.container.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
        pNodes.container.style.zIndex = String(Math.round(p.y) + 100);
        pNodes.container.style.opacity =
          p.invulnTimer > 0 && Math.floor(rs.animTime * 20) % 2 === 0 ? '0.45' : '1';
      }
      if (pNodes.body) {
        const facingLeft = Math.cos(p.facingAngle) < -0.15;
        const bob = p.isMoving
          ? Math.abs(Math.sin(p.walkPhase)) * 3.5
          : Math.abs(Math.sin(rs.animTime * 3.4)) * 1.4;
        const lunge = p.attackAnimTimer > 0 ? 1.12 : 1;
        const dashStretch = p.dashTimer > 0 ? 1.16 : 1;
        pNodes.body.style.transform = `translate3d(0, ${(-bob).toFixed(1)}px, 0) scaleX(${
          facingLeft ? -lunge : lunge
        }) scaleY(${(lunge * dashStretch).toFixed(3)})`;
      }
      if (pNodes.flash) {
        pNodes.flash.style.opacity = p.hitFlashTimer > 0 ? '0.88' : '0';
      }
      if (pNodes.hpFill) {
        pNodes.hpFill.style.width = `${Math.max(
          0,
          Math.min(100, (p.hp / Math.max(1, p.maxHp)) * 100)
        ).toFixed(1)}%`;
      }

      // 2. Enemies & Bosses Chibi Figurines + Nearest Target Reticle
      let lockTarget: RoomEnemy | null = null;
      let minD = Infinity;
      for (const e of rs.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          lockTarget = e;
        }

        const eNodes = reg.enemies.get(e.id);
        if (!eNodes) continue;
        const moving = Math.hypot(e.vx, e.vy) > 10;
        const facingLeft = Math.cos(e.facingAngle) < -0.15;
        const bob = moving
          ? Math.abs(Math.sin(e.walkPhase)) * 3.2
          : Math.abs(Math.sin(rs.animTime * 3.1 + e.id)) * 1.4;
        const lunge = e.attackAnimTimer > 0 ? 1.14 : 1;

        if (eNodes.container) {
          eNodes.container.style.transform = `translate3d(${e.x.toFixed(1)}px, ${e.y.toFixed(1)}px, 0)`;
          eNodes.container.style.zIndex = String(
            Math.round(e.y) + (e.behavior === 'boss' ? 105 : 100)
          );
        }
        if (eNodes.body) {
          eNodes.body.style.transform = `translate3d(0, ${(-bob).toFixed(1)}px, 0) scaleX(${
            facingLeft ? -lunge : lunge
          }) scaleY(${lunge})`;
        }
        if (eNodes.flash) {
          eNodes.flash.style.opacity = e.hitFlashTimer > 0 ? '0.9' : '0';
        }
        if (eNodes.hpFill) {
          eNodes.hpFill.style.width = `${Math.max(
            0,
            Math.min(100, (e.hp / Math.max(1, e.maxHp)) * 100)
          ).toFixed(1)}%`;
        }
        if (eNodes.phase2Badge) {
          eNodes.phase2Badge.style.display = e.bossPhase2Triggered ? 'inline' : 'none';
        }
        if (eNodes.aura && e.bossPhase2Triggered) {
          eNodes.aura.style.background =
            'radial-gradient(ellipse at center, rgba(239,68,68,0.58) 0%, rgba(239,68,68,0.18) 55%, transparent 75%)';
          eNodes.aura.style.boxShadow = '0 0 24px rgba(239,68,68,0.72)';
        }
      }

      if (reg.reticle) {
        if (lockTarget) {
          const rw = (lockTarget.radius + 7) * 2;
          const rh = Math.round((lockTarget.radius + 7) * 1.1);
          reg.reticle.style.display = 'block';
          reg.reticle.style.left = `${lockTarget.x.toFixed(1)}px`;
          reg.reticle.style.top = `${(lockTarget.y + 8).toFixed(1)}px`;
          reg.reticle.style.width = `${rw}px`;
          reg.reticle.style.height = `${rh}px`;
        } else {
          reg.reticle.style.display = 'none';
        }
      }

      // 3. Mini Pet Figurine
      const activePet = equippedPetRef.current;
      if (activePet) {
        const petRt = petStateRef.current;
        if (reg.pet.container) {
          reg.pet.container.style.transform = `translate3d(${petRt.x.toFixed(
            1
          )}px, ${petRt.y.toFixed(1)}px, 0)`;
          reg.pet.container.style.zIndex = String(Math.round(petRt.y) + 102);
        }
        if (reg.pet.body) {
          const petFlip = Math.sin(petRt.angle) < 0 ? -1 : 1;
          const petScale = petRt.castFlashTimer > 0 ? 1.2 : 1;
          reg.pet.body.style.transform = `scaleX(${petFlip * petScale}) scaleY(${petScale})`;
        }
        if (reg.pet.flash) {
          reg.pet.flash.style.opacity = petRt.castFlashTimer > 0 ? '0.88' : '0';
        }
        if (reg.pet.shockwave) {
          if (petRt.shockwaveTimer > 0) {
            const prog = 1 - petRt.shockwaveTimer / 0.42;
            reg.pet.shockwave.style.opacity = String(Math.max(0, 1 - prog).toFixed(2));
            reg.pet.shockwave.style.transform = `translate3d(${(
              petRt.shockwaveX - petRt.x
            ).toFixed(1)}px, ${(petRt.shockwaveY - petRt.y).toFixed(1)}px, 0) scale(${(
              0.35 +
              prog * 1.2
            ).toFixed(2)})`;
          } else {
            reg.pet.shockwave.style.opacity = '0';
          }
        }
      }

      // 4. Pooled Enemy & Anti-Camping Telegraphs
      if (reg.telegraphLayer) {
        const children = reg.telegraphLayer.children;
        let slot = 0;
        for (const e of rs.enemies) {
          if (e.telegraphKind === 'none' || slot >= children.length) continue;
          const progress =
            1 - Math.max(0, e.telegraphTimer / Math.max(0.1, e.telegraphMax));
          const color = e.bossPhase2Triggered ? '#EF4444' : e.signature.primaryColor;

          if (e.telegraphKind === 'aoe_blast') {
            for (const zone of e.aoePoints) {
              if (slot >= children.length) break;
              const el = children[slot++] as HTMLElement;
              const diam = zone.r * 2;
              el.style.display = 'block';
              el.style.width = `${diam}px`;
              el.style.height = `${diam}px`;
              el.style.borderRadius = '9999px';
              el.style.border = `2px solid ${color}`;
              el.style.background = `radial-gradient(circle, ${color}44 0%, ${color}18 70%, transparent 100%)`;
              el.style.boxShadow = `0 0 14px ${color}66`;
              el.style.opacity = String((0.45 + progress * 0.5).toFixed(2));
              el.style.transform = `translate3d(${(zone.x - zone.r).toFixed(1)}px, ${(
                zone.y - zone.r
              ).toFixed(1)}px, 0) scale(${(0.4 + progress * 0.6).toFixed(2)})`;
              el.style.transformOrigin = 'center center';
            }
          } else if (
            e.telegraphKind === 'beam_line' ||
            e.telegraphKind === 'dash_strike'
          ) {
            const el = children[slot++] as HTMLElement;
            const ang = Math.atan2(e.targetY - e.y, e.targetX - e.x);
            const len = e.telegraphKind === 'dash_strike' ? 210 : 320;
            const thick = e.behavior === 'boss' ? 16 : 10;
            el.style.display = 'block';
            el.style.width = `${len}px`;
            el.style.height = `${thick}px`;
            el.style.borderRadius = '9999px';
            el.style.border = `1px dashed ${color}`;
            el.style.background = `linear-gradient(90deg, ${color}77 0%, ${color}22 85%, transparent 100%)`;
            el.style.boxShadow = `0 0 10px ${color}55`;
            el.style.opacity = String((0.4 + progress * 0.55).toFixed(2));
            el.style.transformOrigin = '0% 50%';
            el.style.transform = `translate3d(${e.x.toFixed(1)}px, ${(
              e.y -
              thick / 2
            ).toFixed(1)}px, 0) rotate(${((ang * 180) / Math.PI).toFixed(1)}deg)`;
          } else {
            const el = children[slot++] as HTMLElement;
            const r = (e.behavior === 'boss' ? 54 : 38) * (0.65 + progress * 0.45);
            el.style.display = 'block';
            el.style.width = `${(r * 2).toFixed(1)}px`;
            el.style.height = `${(r * 2).toFixed(1)}px`;
            el.style.borderRadius = '9999px';
            el.style.border = `2px dashed ${color}`;
            el.style.background = `radial-gradient(circle, ${color}33 0%, transparent 72%)`;
            el.style.boxShadow = `0 0 12px ${color}66`;
            el.style.opacity = String((0.45 + progress * 0.45).toFixed(2));
            el.style.transformOrigin = 'center center';
            el.style.transform = `translate3d(${(e.x - r).toFixed(1)}px, ${(
              e.y - r
            ).toFixed(1)}px, 0)`;
          }
        }
        for (const st of rs.antiCampStrikes) {
          if (slot >= children.length) break;
          const el = children[slot++] as HTMLElement;
          const progress = 1 - Math.max(0, st.timer / Math.max(0.1, st.maxTimer));
          const diam = st.r * 2;
          el.style.display = 'block';
          el.style.width = `${diam}px`;
          el.style.height = `${diam}px`;
          el.style.borderRadius = '9999px';
          el.style.border = `2px solid ${st.color}`;
          el.style.background = `radial-gradient(circle, ${st.color}48 0%, ${st.color}14 70%, transparent 100%)`;
          el.style.boxShadow = `0 0 14px ${st.color}77`;
          el.style.opacity = String((0.5 + progress * 0.5).toFixed(2));
          el.style.transformOrigin = 'center center';
          el.style.transform = `translate3d(${(st.x - st.r).toFixed(1)}px, ${(
            st.y - st.r
          ).toFixed(1)}px, 0) scale(${(0.35 + progress * 0.65).toFixed(2)})`;
        }
        for (let i = slot; i < children.length; i += 1) {
          (children[i] as HTMLElement).style.display = 'none';
        }
      }

      // 5. Pooled Stylized 3D Projectiles
      if (reg.projLayer) {
        const children = reg.projLayer.children;
        const count = Math.min(rs.projectiles.length, children.length);
        for (let i = 0; i < count; i += 1) {
          const proj = rs.projectiles[i];
          const el = children[i] as HTMLElement;
          const deg = ((Math.atan2(proj.vy, proj.vx) * 180) / Math.PI).toFixed(1);
          const diam = proj.radius * 2;
          el.style.display = 'block';

          if (proj.style === 'sword_crescent' || proj.style === 'flame_arc') {
            const w = Math.round(diam * 1.45);
            const h = Math.round(diam * 2.1);
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            el.style.borderRadius = '9999px';
            el.style.border = 'none';
            el.style.borderRight = `4px solid ${proj.coreColor}`;
            el.style.background = `radial-gradient(ellipse at right, ${proj.color}aa 0%, transparent 72%)`;
            el.style.boxShadow = `3px 0 12px ${proj.color}`;
            el.style.transform = `translate3d(${(proj.x - w / 2).toFixed(1)}px, ${(
              proj.y -
              h / 2
            ).toFixed(1)}px, 0) rotate(${deg}deg)`;
          } else if (proj.style === 'ki_beam' || proj.style === 'lightning_spear') {
            const w = Math.round(diam * 2.2);
            const h = Math.round(diam * 1.05);
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            el.style.borderRadius = '9999px';
            el.style.border = 'none';
            el.style.background = `linear-gradient(90deg, ${proj.color}33 0%, ${proj.color} 45%, ${proj.coreColor} 100%)`;
            el.style.boxShadow = `0 0 12px ${proj.color}, inset 0 1px 2px #FFFFFF`;
            el.style.transform = `translate3d(${(proj.x - w / 2).toFixed(1)}px, ${(
              proj.y -
              h / 2
            ).toFixed(1)}px, 0) rotate(${deg}deg)`;
          } else if (proj.style === 'shadow_dagger') {
            const w = Math.round(diam * 1.9);
            const h = Math.round(diam * 0.9);
            el.style.width = `${w}px`;
            el.style.height = `${h}px`;
            el.style.borderRadius = '3px 9999px 9999px 3px';
            el.style.border = `1px solid ${proj.coreColor}`;
            el.style.background = `linear-gradient(90deg, #090D16 0%, ${proj.color} 70%, ${proj.coreColor} 100%)`;
            el.style.boxShadow = `0 0 10px ${proj.color}`;
            el.style.transform = `translate3d(${(proj.x - w / 2).toFixed(1)}px, ${(
              proj.y -
              h / 2
            ).toFixed(1)}px, 0) rotate(${deg}deg)`;
          } else {
            const d = Math.round(diam * 1.35);
            el.style.width = `${d}px`;
            el.style.height = `${d}px`;
            el.style.borderRadius = '9999px';
            el.style.border = `1.5px solid ${proj.coreColor}`;
            el.style.background = `radial-gradient(circle at 32% 30%, #FFFFFF 0%, ${proj.coreColor} 38%, ${proj.color} 86%)`;
            el.style.boxShadow = `0 0 12px ${proj.color}, 0 2px 5px rgba(0,0,0,0.6)`;
            el.style.transform = `translate3d(${(proj.x - d / 2).toFixed(1)}px, ${(
              proj.y -
              d / 2
            ).toFixed(1)}px, 0)`;
          }
        }
        for (let i = count; i < children.length; i += 1) {
          (children[i] as HTMLElement).style.display = 'none';
        }
      }

      // 6. Pooled Particles
      if (reg.particleLayer) {
        const children = reg.particleLayer.children;
        const count = Math.min(rs.particles.length, children.length);
        for (let i = 0; i < count; i += 1) {
          const pt = rs.particles[i];
          const el = children[i] as HTMLElement;
          const d = Math.max(3, pt.radius * 2);
          el.style.display = 'block';
          el.style.width = `${d.toFixed(1)}px`;
          el.style.height = `${d.toFixed(1)}px`;
          el.style.backgroundColor = pt.color;
          el.style.boxShadow = `0 0 6px ${pt.color}`;
          el.style.opacity = String(Math.max(0, pt.life / pt.maxLife).toFixed(2));
          el.style.transform = `translate3d(${(pt.x - d / 2).toFixed(1)}px, ${(
            pt.y -
            d / 2
          ).toFixed(1)}px, 0)`;
        }
        for (let i = count; i < children.length; i += 1) {
          (children[i] as HTMLElement).style.display = 'none';
        }
      }

      // 7. Pooled Floating Combat Numbers
      if (reg.floatLayer) {
        const children = reg.floatLayer.children;
        const count = Math.min(rs.floats.length, children.length);
        for (let i = 0; i < count; i += 1) {
          const fl = rs.floats[i];
          const el = children[i] as HTMLElement;
          el.style.display = 'block';
          if (el.textContent !== fl.text) el.textContent = fl.text;
          el.style.color = fl.color;
          el.style.opacity = String(Math.min(1, fl.life * 2).toFixed(2));
          el.style.transform = `translate3d(${fl.x.toFixed(1)}px, ${fl.y.toFixed(1)}px, 0)`;
        }
        for (let i = count; i < children.length; i += 1) {
          (children[i] as HTMLElement).style.display = 'none';
        }
      }

      // 8. Virtual Joystick Indicator
      if (reg.joystickWrap && reg.joystickKnob) {
        if (joyRef.current.active) {
          reg.joystickWrap.style.display = 'block';
          reg.joystickWrap.style.left = `${joyRef.current.originX.toFixed(1)}px`;
          reg.joystickWrap.style.top = `${joyRef.current.originY.toFixed(1)}px`;
          reg.joystickKnob.style.transform = `translate(calc(-50% + ${(
            joyRef.current.dx * 24
          ).toFixed(1)}px), calc(-50% + ${(joyRef.current.dy * 24).toFixed(1)}px))`;
        } else {
          reg.joystickWrap.style.display = 'none';
        }
      }
    };

    const tick = (now: number) => {
      if (screenRef.current !== 'PLAYING') return;
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      stepSimulation(dt);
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
        for (const id of Array.from(domRegistryRef.current.enemies.keys())) {
          if (!aliveSet.has(id)) {
            domRegistryRef.current.enemies.delete(id);
          }
        }
        setActiveWaveMeta((prev) => ({
          ...prev,
          enemies: toEnemySnapshots(rs.enemies),
          portalOpen: rs.portalOpen,
        }));
      }

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.09) {
        hudSyncAccum = 0;
        const p = playerRef.current;
        const boss = rs.enemies.find((e) => e.behavior === 'boss');
        setHudState((prev) => ({
          ...prev,
          sagaId: rs.sagaId,
          room: rs.room,
          hp: Math.max(0, Math.round(p.hp)),
          maxHp: Math.round(p.maxHp),
          shield: p.shieldCharges,
          dashReadyPct: (() => {
            const totalCd = Math.max(0.4, 1.7 * p.dashCooldownMult);
            return p.dashCooldown <= 0
              ? 100
              : Math.min(99, Math.round(((totalCd - p.dashCooldown) / totalCd) * 100));
          })(),
          portalOpen: rs.portalOpen,
          enemiesLeft: rs.enemies.length,
          bossName: boss ? boss.name : '',
          bossStage: boss ? boss.stageName : '',
          bossMove: boss ? boss.signature.moveName : '',
          bossHp: boss ? Math.max(0, Math.round(boss.hp)) : 0,
          bossMaxHp: boss ? Math.round(boss.maxHp) : 0,
          bossPhase2: Boolean(boss?.bossPhase2Triggered),
          runSecondaryEarned: rs.runSecondaryEarned,
          bannerText: rs.bannerTimer > 0 ? rs.bannerText : '',
        }));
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
  }, [screen, clearInputs, grantRunChestOnce, handleRoomClearedTransition]);

  const toStageCoords = (clientX: number, clientY: number) => {
    const stageEl = domRegistryRef.current.stageRoot;
    if (!stageEl) return { x: ARENA_W / 2, y: ARENA_H / 2 };
    const rect = stageEl.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const vt = viewportTransformRef.current;
    return {
      x: (localX - vt.offsetX) / Math.max(0.01, vt.scale),
      y: (localY - vt.offsetY) / Math.max(0.01, vt.scale),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenRef.current !== 'PLAYING') return;
    unlockPvpAudio();
    const pt = toStageCoords(e.clientX, e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
    joyRef.current = {
      active: true,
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
    if (!joyRef.current.active || joyRef.current.pointerId !== e.pointerId) return;
    const pt = toStageCoords(e.clientX, e.clientY);
    const rx = pt.x - joyRef.current.originX;
    const ry = pt.y - joyRef.current.originY;
    const dist = Math.hypot(rx, ry);
    const maxR = 32;
    const clamped = Math.min(1, dist / maxR);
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
    if (joyRef.current.pointerId === e.pointerId) {
      joyRef.current.active = false;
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
      levelLabel: `Lv ${activeStage.effectiveLevel}`,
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

    return (
      <div className="flex flex-col gap-4">
        {/* Hero & Currency Header */}
        <section
          className="rounded-2xl border p-4 sm:p-5 bg-[radial-gradient(circle_at_15%_15%,rgba(45,212,191,0.09),#0A0B0F_75%)]"
          style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}55` }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <CharacterAvatar
                charId={warrior.id}
                stageName={activeStage.stageName}
                level={activeStage.effectiveLevel}
                size="md"
              />
              <div className="min-w-0">
                <div
                  className="text-[11px] font-black uppercase tracking-wider"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  Modo Salas Archero · 12 Sagas × 100 Oleadas
                </div>
                <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
                  {warrior.name} · {activeStage.stageName}
                </h2>
                <p className="text-xs text-[#8A92A2] mt-0.5 tabular-nums">
                  Nv.{lv.level} · Sagas abiertas: {unlockedCount}/12 · Jefes ×10 cada 10 salas
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Silenciar efectos' : 'Activar efectos'}
                className="min-h-[44px] px-3 rounded-xl bg-[#07080B] border border-[#1B1E26] text-xs font-bold text-[#F1F5F9] inline-flex items-center gap-1.5"
              >
                {soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[#8A92A2]" />
                )}
              </button>
              <div className="rounded-xl border border-[#FACC15]/40 bg-[#07080B] px-3 py-1.5 text-right tabular-nums">
                <div className="text-[9px] font-bold uppercase text-[#FACC15]">Monedas</div>
                <div className="text-sm font-black text-[#FACC15]">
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
                  className="text-sm font-black"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_ICON} {secondaryBalance.toLocaleString('es-ES')}
                </div>
              </div>
            </div>
          </div>

          {/* 12-Saga Selector Carousel */}
          <div className="mt-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-black text-white uppercase tracking-wider">
                Selecciona una Saga (100 Oleadas c/u)
              </span>
              <span className="text-[11px] text-slate-400">
                Desbloqueo secuencial al superar Sala 100
              </span>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2 snap-x">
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
                    className={`snap-start shrink-0 w-[162px] rounded-xl border p-2.5 text-left transition ${
                      isSelected
                        ? 'bg-[#101827] ring-1 ring-teal-400/60'
                        : isUnlocked
                        ? 'bg-[#07080B] border-[#1B1E26] hover:border-slate-600'
                        : 'bg-[#050609] border-[#141720] opacity-70'
                    }`}
                    style={
                      isSelected ? { borderColor: saga.accentColor } : undefined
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
                    <div className="text-xs font-black text-white truncate mt-1">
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

          {/* Selected Saga Details + Checkpoints */}
          <div
            className="mt-2 rounded-xl border bg-[#07080B] p-3.5"
            style={{ borderColor: `${selectedSaga.accentColor}44` }}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{selectedSaga.badgeIcon}</span>
                  <h3 className="text-sm sm:text-base font-black text-white truncate">
                    {selectedSaga.title}
                  </h3>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{selectedSaga.subtitle}</p>
              </div>
              <div className="text-xs font-black tabular-nums shrink-0 flex items-center gap-2">
                <span className="text-teal-300">
                  Mejor oleada: {selectedSagaEntry.bestWave}/100
                </span>
              </div>
            </div>

            {!selectedSagaEntry.unlocked ? (
              <div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-950/20 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                <Lock className="w-4 h-4 text-rose-400 shrink-0" />
                <span>
                  Saga bloqueada. Completa la <strong>Sala 100</strong> de{' '}
                  <strong>{getSagaById(selectedSaga.unlocksAfterSagaId).shortTitle}</strong> para desbloquearla.
                </span>
              </div>
            ) : (
              <>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startNewTowerRun(selectedSaga.id, 1)}
                    className="min-h-[46px] flex-1 min-w-[180px] px-4 rounded-xl text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition hover:brightness-110 active:scale-[0.98]"
                    style={{ backgroundColor: selectedSaga.accentColor }}
                  >
                    <Swords className="w-4 h-4" />
                    <span>Iniciar {selectedSaga.shortTitle} (Sala 1)</span>
                  </button>
                </div>

                {/* Checkpoints 25 / 50 / 75 / 100 */}
                <div className="mt-3 pt-3 border-t border-[#171B24]">
                  <div className="flex flex-wrap items-center justify-between gap-1 mb-2">
                    <span className="text-[11px] font-black text-slate-300">
                      Checkpoints de Saga (Reanudar nueva incursión sin boosts previos):
                    </span>
                    <span className="text-[10px] text-slate-400">
                      En partida continua conservas todos tus boosts al cruzarlos
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {SAGA_CHECKPOINTS.map((cp) => {
                      const unlockedCp = selectedSagaEntry.checkpoints.includes(cp);
                      return (
                        <button
                          key={cp}
                          type="button"
                          disabled={!unlockedCp}
                          onClick={() => startNewTowerRun(selectedSaga.id, cp)}
                          className={`min-h-[42px] rounded-xl border px-2 py-1.5 text-xs font-black flex flex-col items-center justify-center transition ${
                            unlockedCp
                              ? 'bg-[#0E1726] border-[#2DD4BF]/55 text-teal-200 hover:bg-[#15243A] active:scale-95'
                              : 'bg-[#050609] border-[#161922] text-slate-600 cursor-not-allowed'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1">
                            {!unlockedCp && <Lock className="w-3 h-3" />}
                            Sala {cp}
                          </span>
                          <span className="text-[9px] font-semibold opacity-75">
                            {unlockedCp ? 'Sin boosts' : 'Bloqueado'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Equipped Technique Selector */}
          <div className="mt-3.5 rounded-xl border border-[#1B1E26] bg-[#07080B] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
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
            <div className="grid grid-cols-3 gap-2">
              {(['physical', 'special', 'ultimate'] as RoomSkillSlot[]).map((slot) => {
                const skill = warriorMoveset[slot];
                const isSelected = selectedSkillSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => handleChangeSkillSlot(slot)}
                    className={`min-h-[44px] text-left rounded-xl border px-2.5 py-1.5 transition ${
                      isSelected
                        ? 'bg-[#101827] border-[#2DD4BF] text-white'
                        : 'bg-[#0A0B0F] border-[#1B1E26] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                      {SKILL_SLOT_LABELS[slot]}
                    </div>
                    <div className="text-xs font-black truncate">{skill.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Pet + Accessories Summary & Drawers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3.5">
            <button
              type="button"
              onClick={() => {
                setLobbyDrawer((d) => (d === 'pets' ? 'none' : 'pets'));
                if ((user.newContentIndicators?.pets?.length || 0) > 0) {
                  onAcknowledgeNewContent?.('pets');
                }
              }}
              className={`min-h-[54px] rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition ${
                lobbyDrawer === 'pets'
                  ? 'bg-[#12192A] border-[#FACC15]'
                  : 'bg-[#07080B] border-[#1B1E26] hover:border-amber-400/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {equippedPet ? (
                  <img
                    src={equippedPet.spritePath}
                    alt={equippedPet.name}
                    className="w-9 h-9 object-contain shrink-0"
                  />
                ) : (
                  <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <span>Mascota Mini ({ownedPetIds.length}/{MINI_PETS_CATALOG.length})</span>
                    {(user.newContentIndicators?.pets?.length || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-black text-emerald-300 normal-case">
                        ¡Nuevo!
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-black text-white truncate">
                    {equippedPet
                      ? `${equippedPet.name} (${equippedPet.franchise})`
                      : 'Tienda Pokémon · Digimon · Bakugan'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-black text-amber-300 shrink-0">
                {lobbyDrawer === 'pets' ? 'Cerrar' : 'Ver / Comprar'}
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
              className={`min-h-[54px] rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition ${
                lobbyDrawer === 'accessories'
                  ? 'bg-[#101C24] border-[#2DD4BF]'
                  : 'bg-[#07080B] border-[#1B1E26] hover:border-teal-400/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <ShoppingBag className="w-5 h-5 text-[#2DD4BF] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-[#2DD4BF] flex items-center gap-1.5">
                    <span>Accesorios ({equippedAccessories.length}/4 equipados)</span>
                    {(user.newContentIndicators?.accessories?.length || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[9px] font-black text-emerald-300 normal-case">
                        ¡Nuevo!
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-black text-white truncate">
                    {equippedAccessories.length > 0
                      ? equippedAccessories.map((a) => `${a.icon} ${a.name}`).join(' · ')
                      : 'Mini-Tienda Diaria (10 por día)'}
                  </div>
                </div>
              </div>
              <span className="text-[11px] font-black text-[#2DD4BF] shrink-0">
                {lobbyDrawer === 'accessories' ? 'Cerrar' : 'Abrir'}
              </span>
            </button>
          </div>
        </section>

        {/* Mini Pets Shop & Equip Panel */}
        {lobbyDrawer === 'pets' && (
          <section className="rounded-2xl border border-amber-400/35 bg-[#0A0B0F] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-white flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-amber-300" />
                  Mascotas Mini de Combate ({MINI_PETS_CATALOG.length} disponibles)
                </h3>
                <p className="text-xs text-slate-400">
                  Pokémon, Digimon y Bakugan con habilidades elementales, escudos y auras tácticas.
                </p>
              </div>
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
                    className={`min-h-[36px] px-3 rounded-xl border text-xs font-black transition ${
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[520px] overflow-y-auto pr-1">
              {MINI_PETS_CATALOG.filter(
                (pet) =>
                  petFranchiseFilter === 'Todas' || pet.franchise === petFranchiseFilter
              ).map((pet) => {
                const owned = ownedPetIds.includes(pet.id);
                const isEq = equippedPet?.id === pet.id;
                const canCoins = primaryCoinsBalance >= pet.priceCoins;
                const canSec = secondaryBalance >= pet.priceSecondary;
                const rarityMeta = PET_RARITY_LABELS[pet.rarity];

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
                        className="w-14 h-14 rounded-xl border bg-[#04060A] flex items-center justify-center shrink-0 p-1.5"
                        style={{ borderColor: `${pet.accentColor}55` }}
                      >
                        <img
                          src={pet.spritePath}
                          alt={pet.name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-black uppercase tracking-wider flex flex-wrap items-center gap-1.5">
                          <span style={{ color: pet.accentColor }}>{pet.franchise}</span>
                          <span className="text-slate-600">·</span>
                          <span style={{ color: rarityMeta.color }}>{rarityMeta.label}</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400">{PET_ROLE_LABELS[pet.role]}</span>
                        </div>
                        <div className="text-sm font-black text-white truncate">
                          {pet.name}
                        </div>
                        <div className="text-[11px] font-bold text-teal-300 mt-0.5">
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
          </section>
        )}

        {lobbyDrawer === 'accessories' && (
          <AccessoryShopPanel
            user={user}
            onBuyAccessory={onBuyAccessory}
            onEquipAccessory={onEquipAccessory}
            compact
          />
        )}
      </div>
    );
  }

  // ================= ACTIVE PLAY / PAUSED / UPGRADE / RESPITE / SAGA_VICTORY / GAME_OVER (TRUE FULLSCREEN) =================
  const fullscreenContent = (
    <div
      ref={fullscreenRootRef}
      className="fixed inset-0 z-[120] h-[100dvh] w-screen bg-[#04060A] overflow-hidden select-none"
    >
      {/* Pure DOM/CSS/SVG/IMG Fullscreen 3D Chibi Arena (Zero <canvas>) */}
      <ChibiArenaStage
        key={activeWaveMeta.waveKey}
        arenaW={ARENA_W}
        arenaH={ARENA_H}
        wallPad={WALL_PAD}
        wallTop={WALL_TOP}
        theme={activeTier}
        obstacles={activeWaveMeta.obstacles}
        portalOpen={activeWaveMeta.portalOpen}
        playerMeta={activePlayerSnapshot}
        enemies={activeWaveMeta.enemies}
        equippedPet={equippedPet}
        domRegistryRef={domRegistryRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      />

      {/* Slim Floating Top HUD Overlay (Pause Top-Left + Status + Sound Top-Right) */}
      <header
        ref={hudHeaderRef}
        className="pointer-events-none fixed top-0 left-0 right-0 z-20 max-w-[560px] mx-auto px-2.5 pt-[max(6px,env(safe-area-inset-top))] pb-1 flex flex-col gap-1"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (screen === 'PLAYING') {
                  clearInputs();
                  setHudState((prev) => ({ ...prev, pauseReason: 'manual' }));
                  setScreen('PAUSED');
                } else if (screen === 'PAUSED') {
                  setScreen('PLAYING');
                }
              }}
              aria-label={screen === 'PAUSED' ? 'Reanudar juego' : 'Pausar juego'}
              className="pointer-events-auto min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-[#0A0E17]/90 backdrop-blur-sm border border-[#2C3548] hover:border-[#2DD4BF] text-white flex items-center justify-center shadow-lg active:scale-95 transition shrink-0"
            >
              {screen === 'PAUSED' ? (
                <Play className="w-5 h-5 text-[#2DD4BF]" />
              ) : (
                <Pause className="w-5 h-5 text-white" />
              )}
            </button>

            <CharacterAvatar
              charId={warrior.id}
              stageName={activeStage.stageName}
              level={activeStage.effectiveLevel}
              size="sm"
            />

            <div className="min-w-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[11px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#0A0E17]/90 border tabular-nums shrink-0"
                  style={{
                    borderColor: `${activeTier.accentColor}66`,
                    color: activeTier.accentColor,
                  }}
                >
                  Sala {hudState.room}/100
                </span>
                <span className="text-xs font-extrabold text-white truncate">
                  {activeSagaObj.shortTitle} · {activeTier.name}
                </span>
              </div>
              <div className="text-[10px] text-slate-300 truncate">
                {playerProjVisual.skillName} · {activeTier.modifierLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
            <span
              className="min-h-[40px] px-2 rounded-xl border bg-[#0A0E17]/90 backdrop-blur-sm text-xs font-black inline-flex items-center gap-1"
              style={{
                borderColor: `${SECONDARY_CURRENCY_COLOR}55`,
                color: SECONDARY_CURRENCY_COLOR,
              }}
            >
              {SECONDARY_CURRENCY_ICON} +{hudState.runSecondaryEarned}
            </span>
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar audio' : 'Activar audio'}
              className="pointer-events-auto min-h-[44px] min-w-[44px] rounded-xl bg-[#0A0E17]/90 backdrop-blur-sm border border-[#2C3548] flex items-center justify-center text-slate-200 active:scale-95 transition"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#1B2130]/90 bg-[#0A0D14]/85 backdrop-blur-sm px-2.5 py-1 flex flex-col gap-1 tabular-nums">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="text-emerald-300">
              HP {hudState.hp}/{hudState.maxHp}
              {hudState.shield > 0 ? ` · 🛡️×${hudState.shield}` : ''}
            </span>
            <span className="text-slate-300">
              {hudState.portalOpen
                ? '✅ Portal abierto'
                : `Enemigos: ${hudState.enemiesLeft}`}
            </span>
          </div>
          <div className="h-2 rounded-full bg-[#030406] border border-[#1B1E26] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#10B981] to-[#2DD4BF] transition-all duration-100"
              style={{
                width: `${Math.max(
                  0,
                  Math.min(100, (hudState.hp / Math.max(1, hudState.maxHp)) * 100)
                )}%`,
              }}
            />
          </div>

          {hudState.bossName && hudState.bossMaxHp > 0 && (
            <div className="pt-0.5 border-t border-[#1B2130]">
              <div className="flex items-center justify-between text-[10px] font-black">
                <span className="text-rose-400 truncate">
                  👑 {hudState.bossName.toUpperCase()} ({hudState.bossStage})
                  {hudState.bossMove ? ` · ${hudState.bossMove}` : ''}
                </span>
                <span className="text-rose-300 shrink-0 ml-2">
                  {hudState.bossPhase2 ? '⚡ FASE 2 · ' : ''}
                  {hudState.bossHp}/{hudState.bossMaxHp}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#030406] border border-rose-900/60 overflow-hidden mt-0.5">
                <div
                  className="h-full bg-gradient-to-r from-[#DC2626] to-[#F97316] transition-all duration-100"
                  style={{
                    width: `${Math.max(
                      0,
                      Math.min(100, (hudState.bossHp / hudState.bossMaxHp) * 100)
                    )}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </header>

      {hudState.bannerText && screen === 'PLAYING' && (
        <div className="pointer-events-none fixed top-[96px] left-1/2 -translate-x-1/2 z-20 max-w-[92%] truncate px-3 py-1 rounded-lg bg-[#030406]/85 border border-[#2DD4BF]/50 text-[11px] font-black text-[#F1F5F9]">
          {hudState.bannerText}
        </div>
      )}

      {screen === 'PLAYING' && (
        <div className="fixed bottom-[max(14px,env(safe-area-inset-bottom))] right-3 z-20 flex items-center gap-2">
          {hudState.portalOpen && (
            <button
              type="button"
              onClick={handleRoomClearedTransition}
              className="min-h-[44px] px-3 rounded-xl bg-teal-400 text-slate-950 font-black text-xs shadow-lg active:scale-95 transition"
            >
              Portal ▲
            </button>
          )}
          <button
            type="button"
            onClick={triggerDash}
            disabled={hudState.dashReadyPct < 100}
            className={`min-h-[44px] min-w-[78px] px-3 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition ${
              hudState.dashReadyPct >= 100
                ? 'bg-[#0A0B0F]/90 border-[#2DD4BF] text-[#2DD4BF] active:scale-95'
                : 'bg-[#07080B]/80 border-[#1B1E26] text-slate-500'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>
              {hudState.dashReadyPct >= 100 ? 'Dash' : `${hudState.dashReadyPct}%`}
            </span>
          </button>
        </div>
      )}

      {(equippedAccessories.length > 0 || equippedPet) && screen === 'PLAYING' && (
        <div className="pointer-events-none fixed bottom-[max(14px,env(safe-area-inset-bottom))] left-3 z-20 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#030406]/75 border border-[#1B1E26] text-[11px]">
          {equippedPet && (
            <img
              src={equippedPet.spritePath}
              alt={equippedPet.name}
              className="w-4 h-4 object-contain"
            />
          )}
          {equippedAccessories.map((a) => (
            <span key={a.id} title={a.name}>
              {a.icon}
            </span>
          ))}
        </div>
      )}

      {/* PAUSED OVERLAY */}
      {screen === 'PAUSED' && !exitChestSummary && (
        <div className="fixed inset-0 z-30 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0D14] p-5 text-center space-y-3.5 shadow-2xl">
            <div className="text-sm font-black text-[#2DD4BF] uppercase tracking-wider">
              Combate en Pausa
            </div>
            <p className="text-xs text-slate-300">
              {hudState.pauseReason === 'blur'
                ? 'Se pausó automáticamente al cambiar de ventana o pestaña.'
                : `${activeSagaObj.shortTitle} · Sala ${hudState.room}/100`}
            </p>
            <div className="rounded-xl border border-[#1B2130] bg-[#06080D] px-3 py-2 text-[11px] text-slate-400 flex items-center justify-between tabular-nums">
              <span>{warrior.name} ({activeStage.stageName})</span>
              <strong className="text-emerald-300">
                {hudState.hp}/{hudState.maxHp} HP
              </strong>
            </div>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setScreen('PLAYING')}
                className="min-h-[46px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <Play className="w-4 h-4" />
                Reanudar Combate
              </button>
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
      {exitChestSummary && (
        <div className="fixed inset-0 z-40 bg-[#030406]/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/55 bg-[#0A0B0F] p-4 space-y-3 shadow-2xl">
            <ChestRewardCard chest={exitChestSummary} />
            <button
              type="button"
              onClick={finishExitToLobby}
              className="min-h-[46px] w-full rounded-xl bg-amber-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-1.5 active:scale-95 transition"
            >
              <LogOut className="w-4 h-4" />
              Guardar y Volver al Vestíbulo
            </button>
          </div>
        </div>
      )}

      {/* UPGRADE PICK OVERLAY */}
      {screen === 'UPGRADE_PICK' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3">
            <div className="text-center">
              <div className="text-xs font-black uppercase tracking-wider text-teal-300">
                Sala {hudState.room}/100 Completada
              </div>
              {lastClearSummary && (
                <div className="text-xs font-bold text-slate-200 mt-0.5 tabular-nums">
                  {SECONDARY_CURRENCY_ICON} +{lastClearSummary.totalSecondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                  {lastClearSummary.newlyUnlockedCheckpoint && (
                    <span className="text-emerald-300 ml-1">
                      · ¡Checkpoint S.{lastClearSummary.newlyUnlockedCheckpoint}!
                    </span>
                  )}
                  {lastClearSummary.isFirstBossMilestone && (
                    <span className="text-amber-300 ml-1">
                      (¡Bono Jefe!)
                    </span>
                  )}
                </div>
              )}
              <h4 className="text-sm font-black text-white mt-2">
                Elige 1 mejora temporal (se conserva toda la incursión):
              </h4>
            </div>

            <div className="flex flex-col gap-2">
              {upgradeChoices.map((u) => {
                const curStacks = playerRef.current.upgradeCounts[u.id] || 0;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handlePickUpgrade(u)}
                    className="min-h-[58px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-center gap-3 transition active:scale-[0.98]"
                    style={{ borderColor: `${u.accent}66` }}
                  >
                    <span className="text-xl shrink-0">{u.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-black uppercase tracking-wider text-slate-400">
                        <span>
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
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* RESPITE SANCTUARY OVERLAY */}
      {screen === 'RESPITE' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl border border-emerald-400/50 bg-[#0A0B0F] p-5 text-center space-y-3.5">
            <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
              Santuario · Sala {hudState.room}/100
            </div>
            <h4 className="text-base font-black text-white">
              Respiro antes del siguiente tramo
            </h4>
            <p className="text-xs text-slate-400">
              Prepárate para enfrentar al Jefe de la Sala{' '}
              {Math.ceil(hudState.room / 10) * 10}.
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
                className="min-h-[52px] w-full rounded-xl border border-sky-400/60 bg-sky-500/15 hover:bg-sky-500/25 px-4 py-2.5 text-left flex items-center gap-3 transition"
              >
                <Flame className="w-5 h-5 text-sky-300 shrink-0" />
                <div>
                  <div className="text-xs font-black text-sky-200">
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
        <div className="fixed inset-0 z-30 bg-[#030406]/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl border border-amber-400/60 bg-[#0A0B0F] p-5 text-center space-y-3.5 shadow-2xl my-auto">
            <div className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center justify-center gap-1.5">
              <Trophy className="w-4 h-4" />
              ¡SAGA 100/100 COMPLETADA!
            </div>
            <h4 className="text-lg font-black text-white">
              {activeSagaObj.badgeIcon} {activeSagaObj.shortTitle}
            </h4>

            {lastClearSummary?.unlockedNextSagaTitle && (
              <div className="rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-2.5 text-xs font-black text-emerald-200">
                🔓 Nueva Saga Desbloqueada: {lastClearSummary.unlockedNextSagaTitle}
              </div>
            )}

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Salas superadas:</span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total ganado:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
            </div>

            {runChest && <ChestRewardCard chest={runChest} compact />}

            <div className="flex flex-col gap-2">
              {lastClearSummary?.unlockedNextSagaId && (
                <button
                  type="button"
                  onClick={() =>
                    startNewTowerRun(lastClearSummary.unlockedNextSagaId!, 1)
                  }
                  className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5 bg-amber-400"
                >
                  <Swords className="w-4 h-4" />
                  Ir a {lastClearSummary.unlockedNextSagaTitle} (Sala 1)
                </button>
              )}
              <button
                type="button"
                onClick={finishExitToLobby}
                className="min-h-[44px] rounded-xl bg-[#101218] border border-[#1B1E26] text-xs font-bold text-slate-300 inline-flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-4 h-4" />
                Volver al Vestíbulo de Sagas
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {screen === 'GAME_OVER' && (
        <div className="fixed inset-0 z-30 bg-[#030406]/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-2xl border border-rose-500/45 bg-[#0A0B0F] p-5 text-center space-y-3.5 my-auto">
            <div className="text-xs font-black uppercase tracking-wider text-rose-400">
              Fin de Incursión
            </div>
            <h4 className="text-lg font-black text-white">
              Caíste en la Sala {runReport.reachedRoom}/100
            </h4>

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Saga:</span>
                <strong className="text-white">{getSagaById(runReport.sagaId).shortTitle}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Salas superadas:</span>
                <strong className="text-white">{runReport.clearedRooms}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Récord global:</span>
                <strong className="text-teal-300">Sala {bestFloor}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Ganado en esta incursión:</span>
                <strong style={{ color: SECONDARY_CURRENCY_COLOR }}>
                  {SECONDARY_CURRENCY_ICON} +{runReport.secondaryEarned}{' '}
                  {SECONDARY_CURRENCY_NAME}
                </strong>
              </div>
            </div>

            {runChest && <ChestRewardCard chest={runChest} compact />}

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => startNewTowerRun(runReport.sagaId, runReport.startWave)}
                className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
              >
                <RotateCcw className="w-4 h-4" />
                Reintentar desde Sala {runReport.startWave}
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
