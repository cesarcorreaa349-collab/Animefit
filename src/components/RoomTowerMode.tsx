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
  Shield,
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
} from '../data/petsCatalog';
import {
  buildWaveObstacles,
  computeWaveEnemyStats,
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
import {
  drawAnimeArenaEnvironment,
  drawAnimeProjectile,
  drawAttackTelegraph,
  drawChibiFighter,
  drawFullViewportArenaBackdrop,
  drawMiniPet,
  preloadRoomTowerVisuals,
  preloadWaveSprites,
} from '../utils/chibiCanvasRenderer';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { CharacterAvatar } from './CharacterAvatar';
import { ChestRewardCard } from './ChestRewardCard';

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

interface PlayerRunState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  baseDmg: number;
  moveSpeed: number;
  attackRate: number;
  attackTimer: number;
  multiShot: number;
  pierce: number;
  bounce: number;
  critChance: number;
  vampiricHeal: number;
  shieldCharges: number;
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
}

type EnemyBehavior = 'chaser' | 'shooter' | 'dasher' | 'boss';

interface RoomEnemy {
  id: number;
  charId: string;
  name: string;
  stageName: string;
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
}

interface RoomProjectile {
  fromPlayer: boolean;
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

interface UpgradeChoice {
  id: string;
  icon: string;
  title: string;
  desc: string;
  accent: string;
  apply: (p: PlayerRunState) => void;
}

const UPGRADE_POOL: UpgradeChoice[] = [
  {
    id: 'upg_multishot',
    icon: '⚡',
    title: 'Ráfaga Doble (+1 Proyectil)',
    desc: 'Dispara 1 proyectil adicional en abanico cada ataque.',
    accent: '#38BDF8',
    apply: (p) => {
      p.multiShot = Math.min(5, p.multiShot + 1);
    },
  },
  {
    id: 'upg_atk_speed',
    icon: '🔥',
    title: 'Ritmo Relámpago (+24% Cadencia)',
    desc: 'Disparas más rápido al quedarte quieto.',
    accent: '#F59E0B',
    apply: (p) => {
      p.attackRate = Math.min(5.2, Number((p.attackRate * 1.24).toFixed(2)));
    },
  },
  {
    id: 'upg_dmg_boost',
    icon: '💥',
    title: 'Concentración de Energía (+25% Daño)',
    desc: 'Aumenta el daño de tu técnica equipada.',
    accent: '#EF4444',
    apply: (p) => {
      p.baseDmg = Math.round(p.baseDmg * 1.25);
    },
  },
  {
    id: 'upg_pierce',
    icon: '🗡️',
    title: 'Técnica Perforante (+1 Perforación)',
    desc: 'Tus ataques atraviesan enemigos adicionales.',
    accent: '#A855F7',
    apply: (p) => {
      p.pierce = Math.min(3, p.pierce + 1);
    },
  },
  {
    id: 'upg_bounce',
    icon: '🌀',
    title: 'Rebote Dimensional (+1 Rebote)',
    desc: 'Tus proyectiles rebotan en los muros de la sala.',
    accent: '#2DD4BF',
    apply: (p) => {
      p.bounce = Math.min(2, p.bounce + 1);
    },
  },
  {
    id: 'upg_vamp',
    icon: '🩸',
    title: 'Aura Vital (+HP al eliminar)',
    desc: 'Recuperas +6 HP por cada enemigo derrotado y +15% HP máx.',
    accent: '#22C55E',
    apply: (p) => {
      p.vampiricHeal += 6;
      const bonus = Math.round(p.maxHp * 0.15);
      p.maxHp += bonus;
      p.hp = Math.min(p.maxHp, p.hp + bonus);
    },
  },
  {
    id: 'upg_crit',
    icon: '🎯',
    title: 'Instinto Crítico (+18% Crítico)',
    desc: 'Aumenta la probabilidad de golpe crítico (×1.65 daño).',
    accent: '#FACC15',
    apply: (p) => {
      p.critChance = Math.min(0.75, Number((p.critChance + 0.18).toFixed(2)));
    },
  },
  {
    id: 'upg_speed_shield',
    icon: '🛡️',
    title: 'Paso Flash + Escudo (+15% Vel.)',
    desc: 'Te mueves más rápido y obtienes +1 escudo protector por sala.',
    accent: '#60A5FA',
    apply: (p) => {
      p.moveSpeed = Math.min(275, Math.round(p.moveSpeed * 1.15));
      p.shieldCharges += 1;
    },
  },
];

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
  const [upgradeChoices, setUpgradeChoices] = useState<UpgradeChoice[]>([]);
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

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const hudHeaderRef = useRef<HTMLElement | null>(null);
  const viewportTransformRef = useRef({
    vpW: ARENA_W,
    vpH: ARENA_H,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  const runChestAwardedRef = useRef(false);
  const screenRef = useRef<TowerScreenState>('LOBBY');
  screenRef.current = screen;

  const imgCacheRef = useRef<Map<string, HTMLImageElement | 'error'>>(new Map());
  const nextEnemyIdRef = useRef(1);

  const playerRef = useRef<PlayerRunState>({
    x: ARENA_W / 2,
    y: ARENA_H - 82,
    vx: 0,
    vy: 0,
    hp: 200,
    maxHp: 200,
    baseDmg: 28,
    moveSpeed: 180,
    attackRate: 2.2,
    attackTimer: 0,
    multiShot: 1,
    pierce: 0,
    bounce: 0,
    critChance: 0.14,
    vampiricHeal: 0,
    shieldCharges: 0,
    invulnTimer: 0,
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
    runSecondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
    portalOpen: false,
    roomHandledClear: false,
    obstacles: [] as ArenaObstacle[],
    enemies: [] as RoomEnemy[],
    projectiles: [] as RoomProjectile[],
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

  const ensureCharImage = useCallback(
    (charId: string, stageName?: string, level?: number): HTMLImageElement | null => {
      const key = `${charId}:${stageName || ''}`;
      const cached = imgCacheRef.current.get(key);
      if (cached === 'error') return null;
      if (cached) {
        return cached.complete && cached.naturalWidth > 0 ? cached : null;
      }

      const candidates = getCharacterImageCandidates(charId, stageName, level);
      if (candidates.length === 0) {
        imgCacheRef.current.set(key, 'error');
        return null;
      }

      const img = new Image();
      img.crossOrigin = 'anonymous';
      let candIdx = 0;
      img.onerror = () => {
        candIdx += 1;
        if (candIdx < candidates.length) {
          img.src = candidates[candIdx];
        } else {
          imgCacheRef.current.set(key, 'error');
        }
      };
      img.src = candidates[0];
      imgCacheRef.current.set(key, img);
      return null;
    },
    []
  );

  // Preload player's active phase image & arena/obstacle PNGs
  useEffect(() => {
    preloadRoomTowerVisuals();
    ensureCharImage(warrior.id, activeStage.stageName, activeStage.effectiveLevel);
  }, [warrior.id, activeStage.stageName, activeStage.effectiveLevel, ensureCharImage]);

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

  const finishExitToLobby = useCallback(() => {
    clearInputs();
    const rs = roomStateRef.current;
    rs.portalOpen = false;
    rs.roomHandledClear = false;
    rs.enemies = [];
    rs.projectiles = [];
    rs.particles = [];
    rs.floats = [];
    rs.obstacles = [];
    rs.bannerText = '';
    rs.bannerTimer = 0;
    rs.shakeTimer = 0;
    petStateRef.current.castFlashTimer = 0;
    petStateRef.current.shockwaveTimer = 0;
    setExitChestSummary(null);
    exitImmersiveFullscreen();
    setScreen('LOBBY');
  }, [clearInputs, exitImmersiveFullscreen]);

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
        setExitChestSummary(chest);
        return;
      }
    }
    finishExitToLobby();
  }, [clearInputs, finishExitToLobby, grantRunChestOnce]);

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

      const pet = equippedPetRef.current;
      petStateRef.current.x = p.x - (pet?.orbitRadius || 34);
      petStateRef.current.y = p.y;
      petStateRef.current.cooldownTimer = pet ? Math.min(0.9, pet.cooldownSec * 0.5) : 1;
      petStateRef.current.castFlashTimer = 0;
      petStateRef.current.shockwaveTimer = 0;

      if (isRespiteRoom) {
        rs.bannerText = `Santuario · Sala ${roomNum}/${TOTAL_WAVES_PER_SAGA}`;
        rs.bannerTimer = 2.4;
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

        ensureCharImage(bossChar.id, stageObj.phase, stageObj.levelReq);

        rs.enemies.push({
          id: nextEnemyIdRef.current++,
          charId: bossChar.id,
          name: bossChar.name,
          stageName: stageObj.phase,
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

          ensureCharImage(picked.id, stageObj.phase, stageObj.levelReq);

          rs.enemies.push({
            id: nextEnemyIdRef.current++,
            charId: picked.id,
            name: picked.name,
            stageName: stageObj.phase,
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
          });
        }

        rs.bannerText = `Sala ${roomNum}/100 · ${theme.name}`;
        rs.bannerTimer = 2.0;
      }

      preloadWaveSprites([
        { profile: playerChibiRef.current, isBoss: false },
        ...rs.enemies.map((e) => ({
          profile: e.profile,
          isBoss: e.behavior === 'boss',
        })),
      ]);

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
    [ensureCharImage]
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
      preloadRoomTowerVisuals();
      clearInputs();
      enterImmersiveFullscreen(
        fullscreenRootRef.current ||
          (typeof document !== 'undefined' ? document.documentElement : null)
      );

      const u = userRef.current;
      const st = activeStageRef.current;
      const baseLv = getLevelInfo(u.xp).level;
      const startMaxHp = Math.round(180 + baseLv * 12 + (u.workoutsDone || 0) * 3);
      const startDmg = Math.round(25 + baseLv * 2.1 + st.stageIndex * 4);

      playerRef.current = {
        x: ARENA_W / 2,
        y: ARENA_H - 82,
        vx: 0,
        vy: 0,
        hp: startMaxHp,
        maxHp: startMaxHp,
        baseDmg: startDmg,
        moveSpeed: 180,
        attackRate: 2.2,
        attackTimer: 0.2,
        multiShot: 1,
        pierce: 0,
        bounce: 0,
        critChance: 0.14,
        vampiricHeal: 0,
        shieldCharges: 0,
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
      };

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
      runChestAwardedRef.current = false;
      setRunChest(null);
      setExitChestSummary(null);
      setSelectedSagaId(saga.id);
      setLastClearSummary(null);
      setLobbyDrawer('none');
      setScreen('PLAYING');
      spawnRoom(startWave, saga.id);
    },
    [clearInputs, enterImmersiveFullscreen, selectedSagaId, spawnRoom]
  );

  const handleRoomClearedTransition = useCallback(() => {
    const rs = roomStateRef.current;
    if (rs.roomHandledClear) return;
    rs.roomHandledClear = true;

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

    const shuffled = [...UPGRADE_POOL].sort(() => Math.random() - 0.5);
    setUpgradeChoices(shuffled.slice(0, 3));
    setScreen('UPGRADE_PICK');
  }, [clearInputs]);

  const handlePickUpgrade = useCallback(
    (choice: UpgradeChoice) => {
      unlockPvpAudio();
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      choice.apply(playerRef.current);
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
      if (mode === 'heal') {
        const healAmt = Math.round(p.maxHp * 0.35);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
      } else {
        const healAmt = Math.round(p.maxHp * 0.15);
        p.hp = Math.min(p.maxHp, p.hp + healAmt);
        p.baseDmg = Math.round(p.baseDmg * 1.18);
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
    p.dashTimer = 0.19;
    p.invulnTimer = Math.max(p.invulnTimer, 0.26);
    p.dashCooldown = 1.7;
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

    const damagePlayer = (rawDmg: number, bypassShield = false, labelOverride?: string) => {
      const p = playerRef.current;
      const rs = roomStateRef.current;
      if (p.invulnTimer > 0 || screenRef.current !== 'PLAYING') return;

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

      const dmg = Math.max(4, Math.round(rawDmg));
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
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.lavaBurnTimer > 0) p.lavaBurnTimer = Math.max(0, p.lavaBurnTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);
      if (p.attackAnimTimer > 0) p.attackAnimTimer = Math.max(0, p.attackAnimTimer - dt);
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);

      // Terrain checks under player (water slows, lava burns unless dashing)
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
        p.lavaBurnTimer = 0.95;
        damagePlayer(Math.max(8, Math.round(p.maxHp * 0.085)), true, '🔥 LAVA');
      }

      // 1. Player Movement
      let moveX = 0;
      let moveY = 0;
      if (p.dashTimer > 0) {
        p.dashTimer = Math.max(0, p.dashTimer - dt);
        p.vx = p.dashDirX * 440;
        p.vy = p.dashDirY * 440;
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
        const terrainSpeedMult = inWater ? 0.68 : 1.0;
        p.vx = moveX * p.moveSpeed * terrainSpeedMult;
        p.vy = moveY * p.moveSpeed * terrainSpeedMult;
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
        if (inWater && Math.random() < 0.25) {
          spawnParticles(p.x, p.y + 10, '#BAE6FD', 2, 35);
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
          p.attackTimer = projVis.cooldownMult / p.attackRate;
          p.attackAnimTimer = 0.18;
          const count = p.multiShot;
          const spread = 0.16;
          const baseAngle = p.facingAngle;
          const isCrit = Math.random() < p.critChance;
          const dmg = Math.round(
            p.baseDmg * projVis.damageMult * (isCrit ? 1.65 : 1)
          );
          const projSpeed = 415 * projVis.speedMult;

          for (let i = 0; i < count; i += 1) {
            const offset = (i - (count - 1) / 2) * spread;
            const ang = baseAngle + offset;
            rs.projectiles.push({
              fromPlayer: true,
              x: p.x + Math.cos(ang) * 16,
              y: p.y + Math.sin(ang) * 16,
              vx: Math.cos(ang) * projSpeed,
              vy: Math.sin(ang) * projSpeed,
              radius: (isCrit ? 6.5 : 5.2) + projVis.radiusBonus,
              damage: dmg,
              style: projVis.style,
              color: isCrit ? '#FACC15' : projVis.color,
              coreColor: projVis.coreColor,
              pierceLeft: p.pierce,
              bounceLeft: p.bounce,
              hitEnemyIds: new Set(),
              isCrit,
              life: 2.5,
            });
          }
          playRoomTowerSound('shot', actorMeta);
        }
      } else {
        p.attackTimer = Math.min(p.attackTimer, 0.11);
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
          petRt.cooldownTimer -= dt;
          if (petRt.cooldownTimer <= 0) {
            if (activePet.abilityKind === 'projectile' && nearestEnemy) {
              petRt.cooldownTimer = activePet.cooldownSec;
              petRt.castFlashTimer = 0.24;
              const baseAng = Math.atan2(nearestEnemy.y - petRt.y, nearestEnemy.x - petRt.x);
              const shotCount = activePet.id === 'pet_drago_orb' ? 2 : 1;
              const petDmg = Math.max(8, Math.round(p.baseDmg * activePet.powerFactor));
              const projStyle: ProjectileVisualStyle =
                activePet.id === 'pet_voltchu'
                  ? 'lightning_spear'
                  : activePet.id === 'pet_ignisaur' || activePet.id === 'pet_drago_orb'
                  ? 'flame_arc'
                  : 'meteor_orb';
              for (let s = 0; s < shotCount; s += 1) {
                const ang = baseAng + (s - (shotCount - 1) / 2) * 0.14;
                rs.projectiles.push({
                  fromPlayer: true,
                  x: petRt.x,
                  y: petRt.y,
                  vx: Math.cos(ang) * 390,
                  vy: Math.sin(ang) * 390,
                  radius: 5.2,
                  damage: petDmg,
                  style: projStyle,
                  color: activePet.accentColor,
                  coreColor: activePet.secondaryColor,
                  pierceLeft: activePet.id === 'pet_ignisaur' ? 1 : 0,
                  bounceLeft: 0,
                  hitEnemyIds: new Set(),
                  life: 2.0,
                });
              }
              spawnParticles(petRt.x, petRt.y, activePet.accentColor, 5, 85);
              playRoomTowerSound('pet');
            } else if (activePet.abilityKind === 'shockwave') {
              const closeEnemy = rs.enemies.some(
                (e) => Math.hypot(e.x - p.x, e.y - p.y) <= 160
              );
              if (closeEnemy || activePet.id === 'pet_hydra_orb') {
                petRt.cooldownTimer = activePet.cooldownSec;
                petRt.castFlashTimer = 0.3;
                petRt.shockwaveTimer = 0.4;
                petRt.shockwaveX = petRt.x;
                petRt.shockwaveY = petRt.y;

                const waveDmg = Math.max(12, Math.round(p.baseDmg * activePet.powerFactor));
                for (const e of rs.enemies) {
                  const dx = e.x - petRt.x;
                  const dy = e.y - petRt.y;
                  const d = Math.hypot(dx, dy);
                  if (d <= 125) {
                    e.hp = Math.max(0, e.hp - waveDmg);
                    e.hitFlashTimer = 0.14;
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
                if (activePet.id === 'pet_hydra_orb' && nearestEnemy) {
                  const ang = Math.atan2(nearestEnemy.y - petRt.y, nearestEnemy.x - petRt.x);
                  rs.projectiles.push({
                    fromPlayer: true,
                    x: petRt.x,
                    y: petRt.y,
                    vx: Math.cos(ang) * 370,
                    vy: Math.sin(ang) * 370,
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
              petRt.cooldownTimer = activePet.cooldownSec;
              petRt.castFlashTimer = 0.3;
              petRt.shockwaveTimer = 0.42;
              petRt.shockwaveX = p.x;
              petRt.shockwaveY = p.y;

              const healAmt = Math.max(8, Math.round(p.maxHp * activePet.powerFactor));
              p.hp = Math.min(p.maxHp, p.hp + healAmt);
              if (p.shieldCharges < 3) {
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
            }
          }
        }
      }

      // 3. Enemies & Bosses (10x harder Bosses + signature anime attacks)
      for (const e of rs.enemies) {
        if (e.hitFlashTimer > 0) e.hitFlashTimer = Math.max(0, e.hitFlashTimer - dt);
        if (e.attackAnimTimer > 0) e.attackAnimTimer = Math.max(0, e.attackAnimTimer - dt);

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
              const dashSpd = e.behavior === 'boss' ? 325 : 265;
              e.vx = Math.cos(ang) * dashSpd;
              e.vy = Math.sin(ang) * dashSpd;
              e.actionTimer =
                e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.95 : 1.25) : 1.5;
            } else if (e.telegraphKind === 'beam_line') {
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const burstCount = e.behavior === 'boss' ? (e.bossPhase2Triggered ? 5 : 3) : 1;
              const spd = (e.behavior === 'boss' ? 255 : 210) * theme.projSpeedMult;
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
                e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.95 : 1.3) : 1.75;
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
              const spd = (e.bossPhase2Triggered ? 220 : 188) * theme.projSpeedMult;
              for (let k = 0; k < count; k += 1) {
                const a = isFan
                  ? baseAng + (k - (count - 1) / 2) * 0.22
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
              e.actionTimer = e.bossPhase2Triggered ? 0.95 : 1.35;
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
              e.actionTimer = e.bossPhase2Triggered ? 1.0 : 1.35;
            }
            e.telegraphKind = 'none';
            e.aoePoints = [];
          } else {
            e.vx *= 0.84;
            e.vy *= 0.84;
          }
        } else {
          e.actionTimer -= dt;
          if (e.behavior === 'chaser') {
            const spd = (68 + Math.min(42, rs.room * 1.2)) * theme.enemySpeedMult;
            e.vx = dirX * spd;
            e.vy = dirY * spd;
          } else if (e.behavior === 'shooter') {
            const desiredDist = 185;
            const spd = 50 * theme.enemySpeedMult;
            if (distToPlayer < desiredDist - 25) {
              e.vx = -dirX * spd;
              e.vy = -dirY * spd;
            } else if (distToPlayer > desiredDist + 30) {
              e.vx = dirX * spd;
              e.vy = dirY * spd;
            } else {
              e.vx = -dirY * spd * 0.65;
              e.vy = dirX * spd * 0.65;
            }
            if (e.actionTimer <= 0) {
              e.actionTimer = Math.max(1.0, 1.9 - rs.room * 0.015);
              e.attackAnimTimer = 0.16;
              const spdProj = (172 + Math.min(55, rs.room * 1.3)) * theme.projSpeedMult;
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              const shots = rs.room >= 15 ? 2 : 1;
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
              e.telegraphMax = 0.62;
              e.telegraphTimer = 0.62;
              e.targetX = p.x;
              e.targetY = p.y;
            } else {
              e.vx = e.vx * 0.94 + dirX * 36 * dt * 10;
              e.vy = e.vy * 0.94 + dirY * 36 * dt * 10;
            }
          } else if (e.behavior === 'boss') {
            const spd = (e.bossPhase2Triggered ? 78 : 56) * theme.enemySpeedMult;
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
              const chosen = patterns[Math.floor(Math.random() * patterns.length)];
              e.telegraphKind = chosen;
              e.telegraphMax =
                chosen === 'dash_strike'
                  ? e.bossPhase2Triggered
                    ? 0.58
                    : 0.74
                  : e.bossPhase2Triggered
                  ? 0.72
                  : 0.88;
              e.telegraphTimer = e.telegraphMax;
              e.targetX = p.x;
              e.targetY = p.y;

              if (chosen === 'aoe_blast') {
                e.aoePoints = [
                  { x: p.x, y: p.y, r: 44 },
                  {
                    x: Math.max(
                      60,
                      Math.min(ARENA_W - 60, p.x + (Math.random() > 0.5 ? 78 : -78))
                    ),
                    y: Math.max(92, Math.min(ARENA_H - 76, p.y - 52)),
                    r: 38,
                  },
                  ...(e.bossPhase2Triggered
                    ? [
                        {
                          x: Math.max(60, Math.min(ARENA_W - 60, p.x)),
                          y: Math.max(92, Math.min(ARENA_H - 76, p.y + 62)),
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
              e.hp = Math.max(0, e.hp - proj.damage);
              e.hitFlashTimer = 0.12;
              rs.floats.push({
                x: e.x + (Math.random() * 14 - 7),
                y: e.y - e.radius - 8,
                text: proj.isCrit ? `CRIT ${proj.damage}!` : `${proj.damage}`,
                color: proj.isCrit ? '#FACC15' : '#F8FAFC',
                life: 0.55,
              });
              spawnParticles(proj.x, proj.y, proj.color, 6, 110);
              playRoomTowerSound('hit', actorMeta);

              if (proj.pierceLeft > 0) {
                proj.pierceLeft -= 1;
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
        } else {
          remainingEnemies.push(e);
        }
      }
      rs.enemies = remainingEnemies;

      if (rs.enemies.length === 0 && !rs.portalOpen) {
        rs.portalOpen = true;
        rs.projectiles = [];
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

    const renderArena = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const vpW = Math.max(
        320,
        Math.round(canvas.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : ARENA_W))
      );
      const vpH = Math.max(
        480,
        Math.round(canvas.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : ARENA_H))
      );
      const targetW = Math.round(vpW * dpr);
      const targetH = Math.round(vpH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const hudRect = hudHeaderRef.current?.getBoundingClientRect();
      const topInset = hudRect ? Math.min(136, Math.ceil(hudRect.height + 2)) : 92;
      const availH = Math.max(300, vpH - topInset - 8);
      const scale = Math.min(vpW / ARENA_W, availH / ARENA_H);
      const drawW = ARENA_W * scale;
      const drawH = ARENA_H * scale;
      const offsetX = (vpW - drawW) / 2;
      const offsetY = topInset + (availH - drawH) / 2;

      viewportTransformRef.current = { vpW, vpH, scale, offsetX, offsetY };

      ctx.save();
      ctx.scale(dpr, dpr);

      const rs = roomStateRef.current;
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(rs.room, rs.sagaId);

      // 0. True Edge-to-Edge Fullscreen Arena Backdrop (zero black framing borders)
      drawFullViewportArenaBackdrop(ctx, vpW, vpH, theme);

      const shakeX = rs.shakeTimer > 0 ? (Math.random() - 0.5) * 5 : 0;
      const shakeY = rs.shakeTimer > 0 ? (Math.random() - 0.5) * 5 : 0;
      ctx.translate(offsetX + shakeX, offsetY + shakeY);
      ctx.scale(scale, scale);

      // 1. Anime Arena Courtyard, Carved Walls, Real Shaded Obstacle PNGs & Exit Portal
      drawAnimeArenaEnvironment(
        ctx,
        ARENA_W,
        ARENA_H,
        WALL_PAD,
        theme,
        rs.obstacles,
        rs.animTime,
        rs.portalOpen,
        true
      );

      // 2. Telegraphs beneath entities
      for (const e of rs.enemies) {
        if (e.telegraphKind === 'none') continue;
        const progress =
          1 - Math.max(0, e.telegraphTimer / Math.max(0.1, e.telegraphMax));
        drawAttackTelegraph(
          ctx,
          e.x,
          e.y,
          e.targetX,
          e.targetY,
          e.telegraphKind,
          e.signature.primaryColor,
          progress,
          e.aoePoints,
          e.behavior === 'boss',
          e.bossPhase2Triggered
        );
      }

      // 3. Target Lock Reticle on nearest enemy
      let lockTarget: RoomEnemy | null = null;
      let minD = Infinity;
      for (const e of rs.enemies) {
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d < minD) {
          minD = d;
          lockTarget = e;
        }
      }
      if (lockTarget) {
        ctx.save();
        ctx.translate(lockTarget.x, lockTarget.y + 8);
        ctx.rotate(rs.animTime * 2.5);
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          lockTarget.radius + 7,
          (lockTarget.radius + 7) * 0.55,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        ctx.restore();
      }

      // 4. Depth-sort player, mini pet & enemies by Y
      const pSt = activeStageRef.current;
      const drawables: Array<{ sortY: number; draw: () => void }> = [];

      for (const e of rs.enemies) {
        drawables.push({
          sortY: e.y,
          draw: () =>
            drawChibiFighter(ctx, {
              x: e.x,
              y: e.y,
              radius: e.radius,
              facingAngle: e.facingAngle,
              profile: e.profile,
              levelLabel: e.levelDisplay,
              hpPct: e.hp / Math.max(1, e.maxHp),
              isPlayer: false,
              isBoss: e.behavior === 'boss',
              bossPhase2: e.bossPhase2Triggered,
              animTime: rs.animTime,
              walkPhase: e.walkPhase,
              isMoving: Math.hypot(e.vx, e.vy) > 10,
              attackAnimTimer: e.attackAnimTimer,
              hitFlashTimer: e.hitFlashTimer,
            }),
        });
      }

      drawables.push({
        sortY: p.y,
        draw: () =>
          drawChibiFighter(ctx, {
            x: p.x,
            y: p.y,
            radius: PLAYER_RADIUS,
            facingAngle: p.facingAngle,
            profile: playerChibiRef.current,
            levelLabel: `Lv ${pSt.effectiveLevel}`,
            hpPct: p.hp / Math.max(1, p.maxHp),
            isPlayer: true,
            isBoss: false,
            animTime: rs.animTime,
            walkPhase: p.walkPhase,
            isMoving: p.isMoving,
            attackAnimTimer: p.attackAnimTimer,
            hitFlashTimer: p.hitFlashTimer,
            equippedAccessories: equippedRef.current,
            invulnBlink:
              p.invulnTimer > 0 && Math.floor(rs.animTime * 20) % 2 === 0,
            shieldCharges: p.shieldCharges,
          }),
      });

      const activePet = equippedPetRef.current;
      if (activePet) {
        const petRt = petStateRef.current;
        const shockProgress =
          petRt.shockwaveTimer > 0 ? 1 - petRt.shockwaveTimer / 0.42 : 0;
        drawables.push({
          sortY: petRt.y,
          draw: () =>
            drawMiniPet(ctx, {
              pet: activePet,
              x: petRt.x,
              y: petRt.y,
              animTime: rs.animTime,
              castFlashTimer: petRt.castFlashTimer,
              shockwaveProgress: shockProgress,
              shockwaveColor: activePet.accentColor,
            }),
        });
      }

      drawables.sort((a, b) => a.sortY - b.sortY);
      for (const item of drawables) {
        item.draw();
      }

      // 5. Stylized Anime Projectiles
      for (const proj of rs.projectiles) {
        drawAnimeProjectile(
          ctx,
          proj.x,
          proj.y,
          proj.vx,
          proj.vy,
          proj.radius,
          proj.style,
          proj.color,
          proj.coreColor,
          rs.animTime
        );
      }

      // 6. Particles & Floating Combat Numbers
      for (const pt of rs.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.radius, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.fill();
        ctx.restore();
      }

      for (const fl of rs.floats) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, fl.life * 2);
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 3;
        ctx.font = '900 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeText(fl.text, fl.x, fl.y);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      // 7. Virtual Joystick Visual
      if (joyRef.current.active) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(joyRef.current.originX, joyRef.current.originY, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.48)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.72)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(
          joyRef.current.originX + joyRef.current.dx * 24,
          joyRef.current.originY + joyRef.current.dy * 24,
          14,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = 'rgba(45, 212, 191, 0.9)';
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (screenRef.current !== 'PLAYING') return;
      const dt = Math.min(0.04, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      stepSimulation(dt);
      renderArena();

      hudSyncAccum += dt;
      if (hudSyncAccum >= 0.09) {
        hudSyncAccum = 0;
        const rs = roomStateRef.current;
        const p = playerRef.current;
        const boss = rs.enemies.find((e) => e.behavior === 'boss');
        setHudState((prev) => ({
          ...prev,
          sagaId: rs.sagaId,
          room: rs.room,
          hp: Math.max(0, Math.round(p.hp)),
          maxHp: Math.round(p.maxHp),
          shield: p.shieldCharges,
          dashReadyPct:
            p.dashCooldown <= 0
              ? 100
              : Math.round(((1.7 - p.dashCooldown) / 1.7) * 100),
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

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [screen, clearInputs, ensureCharImage, grantRunChestOnce, handleRoomClearedTransition]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: ARENA_W / 2, y: ARENA_H / 2 };
    const rect = canvas.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const vt = viewportTransformRef.current;
    return {
      x: (localX - vt.offsetX) / Math.max(0.01, vt.scale),
      y: (localY - vt.offsetY) / Math.max(0.01, vt.scale),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (screenRef.current !== 'PLAYING') return;
    unlockPvpAudio();
    const pt = toCanvasCoords(e.clientX, e.clientY);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!joyRef.current.active || joyRef.current.pointerId !== e.pointerId) return;
    const pt = toCanvasCoords(e.clientX, e.clientY);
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

  const handlePointerEnd = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (joyRef.current.pointerId === e.pointerId) {
      joyRef.current.active = false;
      joyRef.current.pointerId = null;
      joyRef.current.dx = 0;
      joyRef.current.dy = 0;
    }
  };

  const activeTier = getTowerBiomeTheme(hudState.room, hudState.sagaId);
  const activeSagaObj = getSagaById(hudState.sagaId);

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
                  Mascotas Mini de Combate (Pokémon · Digimon · Bakugan)
                </h3>
                <p className="text-xs text-slate-400">
                  Orbitan a tu personaje en pantalla completa, atacan o generan escudos automáticamente.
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MINI_PETS_CATALOG.map((pet) => {
                const owned = ownedPetIds.includes(pet.id);
                const isEq = equippedPet?.id === pet.id;
                const canCoins = primaryCoinsBalance >= pet.priceCoins;
                const canSec = secondaryBalance >= pet.priceSecondary;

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
                        <div
                          className="text-[10px] font-black uppercase tracking-wider"
                          style={{ color: pet.accentColor }}
                        >
                          {pet.franchise} · {pet.title}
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
      {/* True Edge-to-Edge Fullscreen Arena Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="absolute inset-0 w-full h-full block touch-none select-none cursor-crosshair"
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
              {upgradeChoices.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => handlePickUpgrade(u)}
                  className="min-h-[54px] w-full text-left rounded-xl border bg-[#07080B] hover:bg-[#101622] px-3.5 py-2.5 flex items-center gap-3 transition active:scale-[0.98]"
                  style={{ borderColor: `${u.accent}66` }}
                >
                  <span className="text-xl shrink-0">{u.icon}</span>
                  <div className="min-w-0">
                    <div
                      className="text-xs font-black truncate"
                      style={{ color: u.accent }}
                    >
                      {u.title}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">
                      {u.desc}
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
                    Descanso Profundo (+35% HP)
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
                    Concentración (+18% Daño y +15% HP)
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
