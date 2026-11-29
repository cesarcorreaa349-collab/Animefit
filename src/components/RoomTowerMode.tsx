import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Flame,
  HeartPulse,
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
  ArenaObstacle,
  buildWaveObstacles,
  ChibiVisualProfile,
  computeWaveEnemyStats,
  EnemySignatureAttack,
  EnemyTelegraphPattern,
  getChibiVisualProfile,
  getEnemySignatureAttack,
  getTowerBiomeTheme,
  ProjectileVisualStyle,
  resolvePlayerProjectileVisual,
  RoomSkillSlot,
} from '../data/roomVisualCatalog';
import { AnimeAccessoryDef, UserProfile } from '../types/animefit';
import {
  getActiveCharacterStage,
  getLevelInfo,
  playRoomTowerSound,
  unlockPvpAudio,
} from '../utils/animefit';
import {
  drawAnimeArenaEnvironment,
  drawAnimeProjectile,
  drawAttackTelegraph,
  drawChibiFighter,
} from '../utils/chibiCanvasRenderer';
import { AccessoryShopPanel } from './AccessoryShopPanel';
import { CharacterAvatar } from './CharacterAvatar';

export interface RoomClearRewardResult {
  totalSecondaryEarned: number;
  baseSecondary: number;
  firstBossBonus: number;
  isBossRoom: boolean;
  isFirstBossMilestone: boolean;
  isNewBestFloor: boolean;
  nextBestFloor: number;
  nextBossMilestones: number[];
}

interface RoomTowerModeProps {
  user: UserProfile;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onRoomCleared: (clearedRoom: number) => RoomClearRewardResult;
  onBuyAccessory: (accessoryId: string) => void;
  onEquipAccessory: (
    accessoryId: string | null,
    slotOverride?: keyof NonNullable<UserProfile['equippedAccessories']>
  ) => void;
}

type TowerScreenState =
  | 'LOBBY'
  | 'PLAYING'
  | 'PAUSED'
  | 'UPGRADE_PICK'
  | 'RESPITE'
  | 'GAME_OVER';

const ARENA_W = 420;
const ARENA_H = 560;
const WALL_PAD = 22;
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
  onBuyAccessory,
  onEquipAccessory,
}: RoomTowerModeProps) {
  const [screen, setScreen] = useState<TowerScreenState>('LOBBY');
  const [showAccessoryShop, setShowAccessoryShop] = useState(false);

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

  const bestFloor = Math.max(0, Math.floor(Number(user.roomBestFloor || 0)));
  const bossMilestones = useMemo(
    () =>
      Array.isArray(user.roomBossMilestonesDefeated)
        ? [...user.roomBossMilestonesDefeated].sort((a, b) => a - b)
        : [],
    [user.roomBossMilestonesDefeated]
  );
  const secondaryBalance = Math.max(
    0,
    Math.floor(Number(user.secondaryCoins || 0))
  );

  const [hudState, setHudState] = useState({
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
    reachedRoom: 1,
    clearedRooms: 0,
    secondaryEarned: 0,
    bossesDefeatedThisRun: [] as number[],
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const stageSlotRef = useRef<HTMLDivElement | null>(null);
  const [arenaFrameSize, setArenaFrameSize] = useState<{ w: number; h: number }>(
    { w: ARENA_W, h: ARENA_H }
  );
  const screenRef = useRef<TowerScreenState>('LOBBY');
  screenRef.current = screen;

  const imgCacheRef = useRef<Map<string, HTMLImageElement | 'error'>>(new Map());
  const nextEnemyIdRef = useRef(1);

  const playerRef = useRef<PlayerRunState>({
    x: ARENA_W / 2,
    y: ARENA_H - 76,
    vx: 0,
    vy: 0,
    hp: 200,
    maxHp: 200,
    baseDmg: 28,
    moveSpeed: 178,
    attackRate: 2.15,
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

  const roomStateRef = useRef({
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

  // Preload player's active phase image cleanly when switching character or evolving phase
  useEffect(() => {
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
          // Safe fallback: CSS fullscreen portal remains active even if native fullscreen is blocked (e.g. WebView/iOS)
        });
      }
    } catch {
      // Safe fallback to CSS portal fullscreen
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

  const exitTowerRun = useCallback(() => {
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
    exitImmersiveFullscreen();
    setScreen('LOBBY');
  }, [clearInputs, exitImmersiveFullscreen]);

  const spawnRoom = useCallback(
    (roomNum: number) => {
      const rs = roomStateRef.current;
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(roomNum);
      const isBossRoom = roomNum % 10 === 0;
      const isRespiteRoom = roomNum % 5 === 0 && !isBossRoom;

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
        ARENA_H
      );

      p.x = ARENA_W / 2;
      p.y = ARENA_H - 76;
      p.vx = 0;
      p.vy = 0;
      p.attackTimer = 0.22;
      p.invulnTimer = 0.75;
      p.lavaBurnTimer = 0;

      if (isRespiteRoom) {
        rs.bannerText = `Santuario · Sala ${roomNum}`;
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
          theme.animePool.includes(c.anime)
      );
      const fallbackCandidates = CHARACTERS.filter(
        (c) => c.id !== activeStageRef.current.char.id
      );
      const pool = tierCandidates.length > 0 ? tierCandidates : fallbackCandidates;
      const waveStats = computeWaveEnemyStats(roomNum, isBossRoom);

      if (isBossRoom) {
        // Prioritize iconic anime villains/bosses for Boss rooms
        const bossPriorityIds = [
          'cell',
          'madara',
          'freezer',
          'sukuna',
          'buu',
          'broly',
          'itachi',
          'aizen',
          'garou',
          'shanks',
        ];
        const bossPool = pool.filter((c) => bossPriorityIds.includes(c.id));
        const pickedPool = bossPool.length > 0 ? bossPool : pool;
        const bossChar =
          pickedPool[Math.floor(roomNum / 10 - 1) % pickedPool.length] ||
          CHARACTERS[0];
        const stageIdx = Math.min(
          bossChar.stages.length - 1,
          Math.floor(roomNum / 12)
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
          y: 126,
          vx: 0,
          vy: 0,
          radius: 29,
          hp: waveStats.hp,
          maxHp: waveStats.hp,
          atk: waveStats.atk,
          behavior: 'boss',
          actionTimer: 1.2,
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

        rs.bannerText = `👑 JEFE SALA ${roomNum}: ${bossChar.name.toUpperCase()} · ${signature.moveName}`;
        rs.bannerTimer = 3.2;
        playRoomTowerSound('boss_warn', {
          charId: bossChar.id,
          anime: bossChar.anime,
        });
      } else {
        const enemyCount = waveStats.enemyCount;
        const spawnSlots = [
          { x: 86, y: 122 },
          { x: ARENA_W - 86, y: 122 },
          { x: ARENA_W / 2, y: 108 },
          { x: 74, y: 205 },
          { x: ARENA_W - 74, y: 205 },
          { x: ARENA_W / 2 - 64, y: 168 },
          { x: ARENA_W / 2 + 64, y: 168 },
        ];
        const behaviors: EnemyBehavior[] = ['chaser', 'shooter', 'dasher'];

        for (let i = 0; i < enemyCount; i++) {
          const picked = pool[(roomNum * 3 + i * 7) % pool.length] || CHARACTERS[0];
          const stageIdx = Math.min(
            picked.stages.length - 1,
            Math.floor(roomNum / 12)
          );
          const stageObj = picked.stages[stageIdx] || picked.stages[0];
          const rawPos = spawnSlots[i % spawnSlots.length];
          let sx = rawPos.x;
          let sy = rawPos.y;
          // Ensure enemy never spawns inside a stone obstacle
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
            levelDisplay: `Lv ${10 + roomNum}`,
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
            actionTimer: 0.8 + i * 0.24,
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

        rs.bannerText = `Sala ${roomNum} · ${theme.name}`;
        rs.bannerTimer = 2.0;
      }

      setHudState((prev) => ({
        ...prev,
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

  const startNewTowerRun = useCallback(() => {
    unlockPvpAudio();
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
      y: ARENA_H - 76,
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

    roomStateRef.current.runSecondaryEarned = 0;
    roomStateRef.current.clearedRooms = 0;
    roomStateRef.current.bossesDefeatedThisRun = [];
    setLastClearSummary(null);
    setShowAccessoryShop(false);
    setScreen('PLAYING');
    spawnRoom(1);
  }, [clearInputs, enterImmersiveFullscreen, spawnRoom]);

  const handleRoomClearedTransition = useCallback(() => {
    const rs = roomStateRef.current;
    if (rs.roomHandledClear) return;
    rs.roomHandledClear = true;

    const clearedRoom = rs.room;
    const reward = onRoomClearedRef.current(clearedRoom);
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
      const nextRoom = roomStateRef.current.room + 1;
      setScreen('PLAYING');
      spawnRoom(nextRoom);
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
      const reward = onRoomClearedRef.current(rs.room);
      rs.clearedRooms += 1;
      rs.runSecondaryEarned += reward.totalSecondaryEarned;
      playRoomTowerSound('upgrade', {
        charId: activeStageRef.current.char.id,
        anime: activeStageRef.current.char.anime,
      });
      const nextRoom = rs.room + 1;
      setScreen('PLAYING');
      spawnRoom(nextRoom);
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

  // Lock page scroll during fullscreen tower run & ensure clean fullscreen exit on unmount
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

  // Fit 3:4 canvas frame cleanly inside the fullscreen stage container without distortion or clipping
  useEffect(() => {
    if (screen === 'LOBBY') return;
    const slotEl = stageSlotRef.current;
    if (!slotEl) return;

    const computeFit = () => {
      const rect = slotEl.getBoundingClientRect();
      const availW = Math.max(200, rect.width - 8);
      const availH = Math.max(260, rect.height - 8);
      const ratio = ARENA_W / ARENA_H;
      let w = availW;
      let h = w / ratio;
      if (h > availH) {
        h = availH;
        w = h * ratio;
      }
      setArenaFrameSize({
        w: Math.max(200, Math.floor(w)),
        h: Math.max(266, Math.floor(h)),
      });
    };

    computeFit();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(computeFit);
      ro.observe(slotEl);
    }
    window.addEventListener('resize', computeFit);
    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', computeFit);
    };
  }, [screen, hudState.bossName]);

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
      for (let i = 0; i < count; i++) {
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
        setRunReport({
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
      const theme = getTowerBiomeTheme(rs.room);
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
        p.vx = p.dashDirX * 435;
        p.vy = p.dashDirY * 435;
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

      // Arena walls & solid stone obstacle collisions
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

      // 2. Archero Auto-Attack using Player's Equipped Technique!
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
          const projSpeed = 400 * projVis.speedMult;

          for (let i = 0; i < count; i++) {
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
              life: 2.3,
            });
          }
          playRoomTowerSound('shot', actorMeta);
        }
      } else {
        p.attackTimer = Math.min(p.attackTimer, 0.11);
      }

      // 3. Enemies & Bosses (10x harder Bosses + signature anime attacks!)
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
              e.actionTimer = e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.95 : 1.25) : 1.5;
            } else if (e.telegraphKind === 'beam_line') {
              const baseAng = Math.atan2(e.targetY - e.y, e.targetX - e.x);
              const burstCount = e.behavior === 'boss' ? (e.bossPhase2Triggered ? 5 : 3) : 1;
              const spd = (e.behavior === 'boss' ? 255 : 210) * theme.projSpeedMult;
              for (let b = 0; b < burstCount; b++) {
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
                  life: 3.4,
                });
              }
              playRoomTowerSound('shot', {
                charId: e.charId,
                anime: e.anime,
                skillName: sig.moveName,
              });
              e.actionTimer = e.behavior === 'boss' ? (e.bossPhase2Triggered ? 0.95 : 1.3) : 1.75;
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
              for (let k = 0; k < count; k++) {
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
                  life: 3.5,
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
            const spd = (68 + Math.min(42, rs.room * 1.5)) * theme.enemySpeedMult;
            e.vx = dirX * spd;
            e.vy = dirY * spd;
          } else if (e.behavior === 'shooter') {
            const desiredDist = 175;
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
              e.actionTimer = Math.max(1.05, 1.95 - rs.room * 0.025);
              e.attackAnimTimer = 0.16;
              const spdProj = (170 + Math.min(55, rs.room * 1.6)) * theme.projSpeedMult;
              const ang = Math.atan2(p.y - e.y, p.x - e.x);
              const shots = rs.room >= 12 ? 2 : 1;
              for (let s = 0; s < shots; s++) {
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
                  life: 3.5,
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
              // Boss rotates between its signature pattern and auxiliary boss patterns!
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

        // Enemies move slightly slower when wading through water too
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

        // Only SOLID `stone` obstacles block projectiles (water & lava let projectiles fly over!)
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
        if (portalDist <= 34) {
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
      const targetW = Math.round(ARENA_W * dpr);
      const targetH = Math.round(ARENA_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const rs = roomStateRef.current;
      const p = playerRef.current;
      const theme = getTowerBiomeTheme(rs.room);

      if (rs.shakeTimer > 0) {
        ctx.translate(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5
        );
      }

      // 1. Anime 2.5D Arena Backdrop, Carved Walls, Tiled Floor, Exit Portal & Rotating Obstacles
      drawAnimeArenaEnvironment(
        ctx,
        ARENA_W,
        ARENA_H,
        WALL_PAD,
        theme,
        rs.obstacles,
        rs.animTime,
        rs.portalOpen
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

      // 4. Depth-sort player + enemies by Y for authentic 2.5D overlap!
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
  }, [screen, clearInputs, ensureCharImage, handleRoomClearedTransition]);

  const toCanvasCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: ARENA_W / 2, y: ARENA_H / 2 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * ARENA_W,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * ARENA_H,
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

  const activeTier = getTowerBiomeTheme(hudState.room);

  // ================= LOBBY VIEW =================
  if (screen === 'LOBBY') {
    return (
      <div className="flex flex-col gap-5">
        <section
          className="rounded-2xl border p-5 bg-[radial-gradient(circle_at_15%_15%,rgba(45,212,191,0.09),#0A0B0F_75%)]"
          style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}55` }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <CharacterAvatar
                charId={warrior.id}
                stageName={activeStage.stageName}
                level={activeStage.effectiveLevel}
                size="md"
              />
              <div className="min-w-0">
                <div
                  className="text-xs font-black uppercase tracking-wider"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  Torre Anime por Salas · Estilo Archero
                </div>
                <h2 className="text-lg sm:text-xl font-black text-[#F1F5F9] truncate">
                  {warrior.name} · {activeStage.stageName}
                </h2>
                <p className="text-xs text-[#8A92A2] mt-0.5 tabular-nums">
                  Nv.{lv.level} · Energía: {warriorMoveset.energy.name} · Jefes ×10 cada 10 salas
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
              <div
                className="rounded-xl border bg-[#07080B] px-3.5 py-2 text-right tabular-nums"
                style={{ borderColor: `${SECONDARY_CURRENCY_COLOR}55` }}
              >
                <div
                  className="text-[10px] font-bold uppercase"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_NAME}
                </div>
                <div
                  className="text-base font-black"
                  style={{ color: SECONDARY_CURRENCY_COLOR }}
                >
                  {SECONDARY_CURRENCY_ICON} {secondaryBalance.toLocaleString('es-ES')}
                </div>
              </div>
            </div>
          </div>

          {/* Equipped Technique Selector (automatically updates per character & phase) */}
          <div className="mt-4 rounded-xl border border-[#1B1E26] bg-[#07080B] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-black text-white">
                Técnica Equipada para Auto-Ataque ({activeStage.stageName})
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
                    className={`min-h-[46px] text-left rounded-xl border px-3 py-2 transition ${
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

          {/* Records & Accessories Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-3.5">
            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Sala Máxima Alcanzada
              </div>
              <div className="text-base font-black text-white tabular-nums mt-0.5 flex items-center gap-1.5">
                <Trophy className="w-4 h-4 text-teal-300" />
                {bestFloor > 0 ? `Sala ${bestFloor}` : 'Sin récord aún'}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Hitos de Jefes (x10)
              </div>
              <div className="text-base font-black text-amber-300 tabular-nums mt-0.5">
                {bossMilestones.length > 0
                  ? bossMilestones.map((m) => `S.${m}`).join(' · ')
                  : 'Sala 10 pendiente'}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#1B1E26] bg-[#07080B] px-3.5 py-2.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Accesorios Equipados
              </div>
              <div className="text-xs font-bold text-slate-200 mt-1 truncate">
                {equippedAccessories.length > 0
                  ? equippedAccessories.map((a) => `${a.icon} ${a.name}`).join(' · ')
                  : 'Ninguno equipado'}
              </div>
            </div>
          </div>

          {/* Arena Rules Summary */}
          <div className="mt-3.5 rounded-xl border border-[#1B1E26] bg-[#07080B] p-3.5 text-xs text-[#8A92A2] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <strong className="text-[#F1F5F9]">1. Escenarios cada 10 salas:</strong> Konoha, Namek/Torneo, Grand Line, Glicinias y Palacio Monarca.
            </div>
            <div>
              <strong className="text-[#2DD4BF]">2. Obstáculos dinámicos:</strong> Piedras cubren disparos, el agua frena y la lava quema si no haces Dash.
            </div>
            <div>
              <strong className="text-[#F59E0B]">3. Jefes ×10 y Técnicas:</strong> Cada enemigo usa su ataque anime y tu técnica cambia cada disparo.
            </div>
          </div>

          {/* Primary Actions */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={startNewTowerRun}
              className="min-h-[48px] px-4 rounded-xl text-slate-950 font-black text-sm inline-flex items-center justify-center gap-2 transition hover:brightness-110 active:scale-[0.98]"
              style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
            >
              <Swords className="w-4 h-4" />
              <span>Entrar a la Torre (Sala 1)</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAccessoryShop((v) => !v)}
              className="min-h-[48px] px-4 rounded-xl bg-[#07080B] border border-[#2DD4BF]/50 text-[#2DD4BF] font-black text-sm inline-flex items-center justify-center gap-2 hover:bg-[#2DD4BF]/10 transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {showAccessoryShop
                  ? 'Ocultar Tienda de Accesorios'
                  : 'Mini-Tienda de Accesorios (10 diarios)'}
              </span>
            </button>
          </div>
        </section>

        {showAccessoryShop && (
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

  // ================= ACTIVE PLAY / PAUSED / UPGRADE / RESPITE / GAME_OVER (IMMERSIVE FULLSCREEN) =================
  const fullscreenContent = (
    <div
      ref={fullscreenRootRef}
      className="fixed inset-0 z-[120] h-[100dvh] w-screen bg-[#04060A] flex flex-col overflow-hidden select-none"
    >
      {/* Top Fullscreen Bar: Prominent Top-Left Pause Button + Stage Info + Currency & Mute */}
      <header className="shrink-0 w-full max-w-[540px] mx-auto px-3 pt-[max(10px,env(safe-area-inset-top))] pb-2 flex flex-col gap-1.5">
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
              className="min-h-[44px] min-w-[44px] px-2.5 rounded-xl bg-[#111622] border border-[#2C3548] hover:border-[#2DD4BF] text-white flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition shrink-0"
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

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span
                  className="text-[11px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#0A0E17] border tabular-nums shrink-0"
                  style={{
                    borderColor: `${activeTier.accentColor}66`,
                    color: activeTier.accentColor,
                  }}
                >
                  Sala {hudState.room}
                </span>
                <span className="text-xs font-extrabold text-white truncate">
                  {activeTier.name}
                </span>
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {playerProjVisual.skillName} · {activeTier.modifierLabel}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 tabular-nums">
            <span
              className="min-h-[40px] px-2.5 rounded-xl border bg-[#0A0E17] text-xs font-black inline-flex items-center gap-1"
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
              className="min-h-[44px] min-w-[44px] rounded-xl bg-[#111622] border border-[#2C3548] flex items-center justify-center text-slate-200 active:scale-95 transition"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#2DD4BF]" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>
          </div>
        </div>

        {/* Compact Player HP & Boss HP Bars */}
        <div className="rounded-xl border border-[#1B2130] bg-[#0A0D14]/95 px-2.5 py-1.5 flex flex-col gap-1 tabular-nums">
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
            <div className="pt-1 border-t border-[#1B2130]">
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

      {/* Main Fitted 3:4 Canvas Stage */}
      <main
        ref={stageSlotRef}
        className="flex-1 min-h-0 w-full flex items-center justify-center px-2 pb-[max(8px,env(safe-area-inset-bottom))]"
      >
        <div
          className="relative rounded-2xl overflow-hidden border border-[#1F2738] bg-[#04060A] shadow-[0_18px_50px_rgba(0,0,0,0.85)]"
          style={{
            width: `${arenaFrameSize.w}px`,
            height: `${arenaFrameSize.h}px`,
          }}
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            className="w-full h-full block touch-none select-none cursor-crosshair"
          />

          {hudState.bannerText && screen === 'PLAYING' && (
            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 max-w-[92%] truncate px-3 py-1 rounded-lg bg-[#030406]/85 border border-[#2DD4BF]/50 text-[11px] font-black text-[#F1F5F9]">
              {hudState.bannerText}
            </div>
          )}

          {screen === 'PLAYING' && (
            <div className="absolute bottom-3 right-3 flex items-center gap-2">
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
                className={`min-h-[44px] min-w-[80px] px-3 rounded-xl border text-xs font-black inline-flex items-center justify-center gap-1.5 transition ${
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

          {equippedAccessories.length > 0 && screen === 'PLAYING' && (
            <div className="pointer-events-none absolute bottom-3 left-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-[#030406]/75 border border-[#1B1E26] text-[11px]">
              {equippedAccessories.map((a) => (
                <span key={a.id} title={a.name}>
                  {a.icon}
                </span>
              ))}
            </div>
          )}

          {/* PAUSED OVERLAY */}
          {screen === 'PAUSED' && (
            <div className="absolute inset-0 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4">
              <div className="w-full max-w-xs rounded-2xl border border-[#2DD4BF]/45 bg-[#0A0D14] p-5 text-center space-y-3.5 shadow-2xl">
                <div className="text-sm font-black text-[#2DD4BF] uppercase tracking-wider">
                  Combate en Pausa
                </div>
                <p className="text-xs text-slate-300">
                  {hudState.pauseReason === 'blur'
                    ? 'Se pausó automáticamente al cambiar de ventana o pestaña.'
                    : `Sala ${hudState.room} · ${activeTier.name}`}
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

          {/* UPGRADE PICK OVERLAY */}
          {screen === 'UPGRADE_PICK' && (
            <div className="absolute inset-0 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full rounded-2xl border border-[#2DD4BF]/50 bg-[#0A0B0F] p-4 space-y-3">
                <div className="text-center">
                  <div className="text-xs font-black uppercase tracking-wider text-teal-300">
                    Sala {hudState.room} Completada
                  </div>
                  {lastClearSummary && (
                    <div className="text-xs font-bold text-slate-200 mt-0.5 tabular-nums">
                      {SECONDARY_CURRENCY_ICON} +{lastClearSummary.totalSecondaryEarned}{' '}
                      {SECONDARY_CURRENCY_NAME}
                      {lastClearSummary.isFirstBossMilestone && (
                        <span className="text-amber-300 ml-1">
                          (¡Incluye bono 1.ª derrota de Jefe!)
                        </span>
                      )}
                    </div>
                  )}
                  <h4 className="text-sm font-black text-white mt-2">
                    Elige 1 mejora temporal para esta incursión:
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

          {/* RESPITE SANCTUARY OVERLAY (Sala 5, 15, 25...) */}
          {screen === 'RESPITE' && (
            <div className="absolute inset-0 bg-[#030406]/90 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full rounded-2xl border border-emerald-400/50 bg-[#0A0B0F] p-5 text-center space-y-3.5">
                <div className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  Santuario de Descanso · Sala {hudState.room}
                </div>
                <h4 className="text-base font-black text-white">
                  Respiro antes del siguiente tramo exigente
                </h4>
                <p className="text-xs text-slate-400">
                  Recupera fuerzas antes de enfrentar el resto del piso y al Jefe de Sala{' '}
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
                        Cura gran parte de tu vida y continúa a Sala {hudState.room + 1}.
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
                        Concentración de Batalla (+18% Daño y +15% HP)
                      </div>
                      <div className="text-[11px] text-slate-300">
                        Potencia tu técnica para el Jefe y recupera un poco de vida.
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GAME OVER OVERLAY */}
          {screen === 'GAME_OVER' && (
            <div className="absolute inset-0 bg-[#030406]/92 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
              <div className="w-full max-w-xs rounded-2xl border border-rose-500/45 bg-[#0A0B0F] p-5 text-center space-y-3.5">
                <div className="text-xs font-black uppercase tracking-wider text-rose-400">
                  Fin de Incursión
                </div>
                <h4 className="text-lg font-black text-white">
                  Caíste en la Sala {runReport.reachedRoom}
                </h4>

                <div className="rounded-xl border border-[#1B1E26] bg-[#07080B] p-3 text-xs space-y-1.5 tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Salas superadas:</span>
                    <strong className="text-white">{runReport.clearedRooms}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Tu récord histórico:</span>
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

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={startNewTowerRun}
                    className="min-h-[44px] rounded-xl font-black text-xs text-slate-950 inline-flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: SECONDARY_CURRENCY_COLOR }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    Jugar de Nuevo (Sala 1)
                  </button>
                  <button
                    type="button"
                    onClick={exitTowerRun}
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
      </main>

      {/* Subtle Bottom Hint Bar in Fullscreen */}
      <footer className="shrink-0 pb-[max(6px,env(safe-area-inset-bottom))] px-3 text-[10px] text-center text-slate-400 flex flex-wrap items-center justify-center gap-3">
        <span>
          <Sparkles className="w-3 h-3 inline mr-1 text-teal-300" />
          Detente para lanzar {playerProjVisual.skillName} · Arrastra para moverte
        </span>
        <span>
          <Shield className="w-3 h-3 inline mr-1 text-sky-300" />
          Dash / Espacio esquiva ataques y lava
        </span>
      </footer>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(fullscreenContent, document.body);
  }
  return fullscreenContent;
}
